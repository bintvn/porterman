import { ForbiddenError, NotFoundError } from '../errors.ts';
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { databaseFile, keyFile } from './data-directory.ts';
import { createDeliveryQueue } from './delivery.ts';
import type { Claims, Entities, Role } from './models.ts';

export const now = () => new Date().toISOString();
export const uid = () => randomUUID();
export const hash = (value: string) => createHash('sha256').update(value).digest('hex');

function loadKey(directory: string) {
  const path = join(directory, keyFile);
  if (!existsSync(path)) {
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    try {
      writeFileSync(path, privateKey, { flag: 'wx', mode: 0o600 });
    } catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'EEXIST'))
        throw error;
    }
  }
  return createPrivateKey(readFileSync(path));
}

function passwordHash(value: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(value, salt, 64).toString('hex')}`;
}

type StoredEntity = { data: string; owner: string | null };

export class Store {
  readonly db;
  readonly deliveries;
  readonly privateKey;
  readonly publicKey;
  readonly kid;
  private closing?: Promise<void>;

  constructor(directory: string) {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    this.privateKey = loadKey(directory);
    this.publicKey = createPublicKey(this.privateKey);
    this.kid = createHash('sha256')
      .update(this.publicKey.export({ type: 'spki', format: 'der' }))
      .digest('base64url')
      .slice(0, 16);

    this.db = new DatabaseSync(join(directory, databaseFile));
    try {
      this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
        CREATE TABLE IF NOT EXISTS entities (kind TEXT NOT NULL, id TEXT NOT NULL, owner TEXT, data TEXT NOT NULL, PRIMARY KEY(kind,id));
        CREATE TABLE IF NOT EXISTS credentials (user_id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, access_jti TEXT NOT NULL, org_id TEXT, expires INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS revoked (jti TEXT PRIMARY KEY, expires INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS entities_kind_owner ON entities(kind,owner);`);
      this.atomic(() => this.seed());
      this.deliveries = createDeliveryQueue(this.db);
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  close() {
    this.closing ??= this.deliveries.stop().finally(() => this.db.close());
    return this.closing;
  }

  atomic<Result>(work: () => Result): Result {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  put<Kind extends keyof Entities, Entity extends Entities[Kind]>(
    kind: Kind,
    value: Entity,
    owner: string | null = null,
  ): Entity {
    this.db
      .prepare(
        'INSERT INTO entities(kind,id,owner,data) VALUES(?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET owner=excluded.owner,data=excluded.data',
      )
      .run(kind, value.id, owner, JSON.stringify(value));
    return value;
  }

  get<Kind extends keyof Entities>(kind: Kind, id: string): Entities[Kind] | null {
    const row = this.db.prepare('SELECT data FROM entities WHERE kind=? AND id=?').get(kind, id) as
      StoredEntity | undefined;
    return row ? (JSON.parse(row.data) as Entities[Kind]) : null;
  }

  need<Kind extends keyof Entities>(kind: Kind, id: string): Entities[Kind] {
    const value = this.get(kind, id);
    if (!value) throw new NotFoundError(`${kind} not found`);
    return value;
  }

  own<Kind extends keyof Entities>(kind: Kind, id: string, claims: Claims): Entities[Kind] {
    const value = this.need(kind, id);
    if (
      claims.role !== 'admin' &&
      (kind === 'organization' || claims.role !== 'merchant') &&
      this.ownerOf(kind, id) !== claims.sub
    ) {
      throw new ForbiddenError('Resource belongs to another user');
    }
    return value;
  }

  ownerOf(kind: keyof Entities, id: string): string | null {
    const row = this.db
      .prepare('SELECT owner FROM entities WHERE kind=? AND id=?')
      .get(kind, id) as StoredEntity | undefined;
    return row?.owner ?? null;
  }

  entries<Kind extends keyof Entities>(kind: Kind, owner?: string) {
    const rows = (
      owner === undefined
        ? this.db.prepare('SELECT owner,data FROM entities WHERE kind=?').all(kind)
        : this.db
            .prepare('SELECT owner,data FROM entities WHERE kind=? AND owner=?')
            .all(kind, owner)
    ) as StoredEntity[];
    return rows.map((row) => ({ owner: row.owner, value: JSON.parse(row.data) as Entities[Kind] }));
  }

  list<Kind extends keyof Entities>(kind: Kind, owner?: string): Entities[Kind][] {
    return this.entries(kind, owner).map(({ value }) => value);
  }

  createUser(
    email: string,
    password: string,
    fullName: string,
    role: Role,
    phone: string | null = null,
  ) {
    const user = this.put('user', {
      id: uid(),
      email: email.toLowerCase(),
      full_name: fullName,
      phone,
      role,
      is_active: true,
      created_at: now(),
      updated_at: now(),
    });
    this.db
      .prepare('INSERT INTO credentials VALUES(?,?,?)')
      .run(user.id, user.email, passwordHash(password));
    return user;
  }

  passwordMatches(value: string, encoded: string) {
    const [salt, digest] = encoded.split(':');
    if (!salt || !digest) return false;
    const actual = scryptSync(value, salt, 64);
    const expected = Buffer.from(digest, 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  private seed() {
    if (this.db.prepare('SELECT 1 FROM credentials LIMIT 1').get()) return;
    this.createUser('admin@example.com', 'Admin123!', 'Demo Admin', 'admin');
    this.createUser('merchant@example.com', 'Merchant123!', 'Demo Merchant', 'merchant');
    this.createUser('customer@example.com', 'Customer123!', 'Demo Customer', 'customer');
    const category = this.put('category', {
      id: uid(),
      name: 'Electronics',
      slug: 'electronics',
      parent_id: null,
      description: 'Demo products',
    });
    const product = this.put('product', {
      id: uid(),
      sku: 'DEMO-001',
      name: 'Demo Headphones',
      description: 'Example product',
      category_id: category.id,
      price: 250000,
      currency: 'IDR',
      status: 'active',
      tags: ['demo'],
      images: [],
      created_at: now(),
    });
    const warehouse = this.put('warehouse', {
      id: uid(),
      code: 'WH-DEMO',
      name: 'Demo Warehouse',
      city: 'Jakarta',
      is_active: true,
    });
    this.put('inventory', {
      id: `${product.id}:${warehouse.id}`,
      product_id: product.id,
      warehouse_id: warehouse.id,
      quantity: 100,
      reserved: 0,
    });
  }
}
