import { BadRequestError, UnauthorizedError } from '../../errors.ts';
import { randomBytes, sign, verify } from 'node:crypto';
import { BaseService } from '../../core/base.service.ts';
import type { Claims, Model } from '../../core/models.ts';
import { hash, now, uid } from '../../core/store.ts';
import { page, requireRole, sorted, type Query } from '../../core/http.ts';

const issuer = 'http://localhost:8080';
const audience = 'ecommerce-api';
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
type Credentials = { user_id: string; password: string };
type Session = {
  hash: string;
  user_id: string;
  org_id: string | null;
  expires: number;
  revoked: number;
};

export class IdentityService extends BaseService {
  readonly name = 'identity';

  registerUser({ body: b }: { body: Model<'RegisterRequest'> }) {
    return this.container.database.atomic(() => {
      if (
        this.container.database.db
          .prepare('SELECT 1 FROM credentials WHERE email=?')
          .get(b.email.toLowerCase())
      )
        throw new BadRequestError('Email already registered');
      return this.issue(
        this.container.database.createUser(b.email, b.password, b.full_name, 'customer', b.phone),
      );
    });
  }

  loginUser({ body: b }: { body: Model<'LoginRequest'> }) {
    const row = this.container.database.db
      .prepare('SELECT * FROM credentials WHERE email=?')
      .get(b.email.toLowerCase()) as Credentials | undefined;
    if (
      !row ||
      !this.container.database.passwordMatches(b.password, row.password) ||
      !this.container.database.get('user', row.user_id)?.is_active
    )
      throw new UnauthorizedError('Invalid credentials');
    const user = this.container.database.need('user', row.user_id);
    if (
      b.org_id &&
      (!this.container.database.get('organization', b.org_id) ||
        (user.role !== 'admin' &&
          this.container.database.ownerOf('organization', b.org_id) !== row.user_id))
    )
      throw new UnauthorizedError('Invalid organization');
    return this.issue(user, b.org_id);
  }

  refreshAccessToken({ body: b }: { body: Model<'RefreshTokenRequest'> }) {
    return this.container.database.atomic(() => {
      const row = this.container.database.db
        .prepare('SELECT * FROM sessions WHERE hash=?')
        .get(hash(b.refresh_token)) as Session | undefined;
      if (!row || row.revoked || row.expires <= Date.now() / 1000)
        throw new UnauthorizedError('Invalid refresh token');
      this.container.database.db
        .prepare('UPDATE sessions SET revoked=1 WHERE hash=?')
        .run(row.hash);
      return this.issue(this.container.database.need('user', row.user_id), row.org_id);
    });
  }

  logoutUser({ claims: c }: { claims: Claims }) {
    this.container.database.atomic(() => {
      this.container.database.db
        .prepare('INSERT OR IGNORE INTO revoked VALUES(?,?)')
        .run(c.jti, c.exp);
      this.container.database.db
        .prepare('UPDATE sessions SET revoked=1 WHERE access_jti=?')
        .run(c.jti);
    });
    return { success: true, message: 'Session revoked', timestamp: now() };
  }

  introspectJwtToken({ body: b }: { body: Model<'JwtIntrospectionRequest'> }) {
    const claims = this.inspect(b.token);
    return claims ? { active: true, claims } : { active: false };
  }

  getJwksPublicKeys() {
    return {
      keys: [
        {
          ...this.container.database.publicKey.export({ format: 'jwk' }),
          use: 'sig',
          alg: 'RS256',
          kid: this.container.database.kid,
        },
      ],
    };
  }

  getCurrentUser({ claims: c }: { claims: Claims }) {
    return this.container.database.need('user', c.sub);
  }

  updateCurrentUser({ body: b, claims: c }: { body: Model<'UpdateUserRequest'>; claims: Claims }) {
    const user = this.container.database.need('user', c.sub);
    return this.container.database.put('user', {
      ...user,
      ...(b.full_name === undefined ? {} : { full_name: b.full_name }),
      ...(b.phone === undefined ? {} : { phone: b.phone }),
      updated_at: now(),
    });
  }

  listUsers({ query: q, claims: c }: { query: Query; claims: Claims }) {
    requireRole(c, 'admin');
    return page(
      sorted(this.container.database.list('user'), q, [
        'created_at',
        'updated_at',
        'email',
        'full_name',
        'role',
      ]),
      q,
    );
  }

  getUserById({ params: p, claims: c }: { params: Record<'userId', string>; claims: Claims }) {
    requireRole(c, 'admin');
    return this.container.database.need('user', p.userId);
  }

  listOrganizations({ query: q, claims: c }: { query: Query; claims: Claims }) {
    return page(
      c.role === 'admin'
        ? this.container.database.list('organization')
        : this.container.database.list('organization', c.sub),
      q,
    );
  }

  createOrganization({ body: b, claims: c }: { body: Model<'OrganizationInput'>; claims: Claims }) {
    if (this.container.database.list('organization').some((x) => x.slug === b.slug))
      throw new BadRequestError('Slug already exists');
    return this.container.database.put(
      'organization',
      { id: uid(), ...b, plan: b.plan || 'starter', created_at: now() },
      c.sub,
    );
  }

  getOrganizationById({
    params: p,
    claims: c,
  }: {
    params: Record<'orgId', string>;
    claims: Claims;
  }) {
    return this.container.database.own('organization', p.orgId, c);
  }

  inviteOrganizationMember({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'orgId', string>;
    body: Model<'OrgMemberInvite'>;
    claims: Claims;
  }) {
    this.container.database.own('organization', p.orgId, c);
    this.container.database.put(
      'invite',
      { id: uid(), organization_id: p.orgId, ...b, created_at: now() },
      c.sub,
    );
    return { success: true, message: 'Invitation recorded', timestamp: now() };
  }

  private issue(user: Model<'User'>, orgId: string | null = null) {
    const time = Math.floor(Date.now() / 1000);
    const claims: Claims = {
      iss: issuer,
      sub: user.id,
      aud: audience,
      exp: time + 3600,
      iat: time,
      jti: uid(),
      role: user.role,
      org_id: orgId,
      permissions:
        user.role === 'admin'
          ? ['*']
          : user.role === 'merchant'
            ? ['products:write', 'orders:read', 'orders:write']
            : ['orders:read'],
    };
    const payload = `${b64({ alg: 'RS256', typ: 'JWT', kid: this.container.database.kid })}.${b64(claims)}`;
    const access_token = `${payload}.${sign('RSA-SHA256', Buffer.from(payload), this.container.database.privateKey).toString('base64url')}`;
    const refresh_token = randomBytes(48).toString('base64url');
    this.container.database.db
      .prepare('INSERT INTO sessions(hash,user_id,access_jti,org_id,expires) VALUES(?,?,?,?,?)')
      .run(hash(refresh_token), user.id, claims.jti, orgId, time + 30 * 86400);
    return { access_token, refresh_token, token_type: 'Bearer', expires_in: 3600, claims, user };
  }
  inspect(token: string): Claims | null {
    try {
      const parts = token.split('.');
      const [encodedHeader, encodedClaims, signature] = parts;
      if (parts.length !== 3 || !encodedHeader || !encodedClaims || !signature) return null;
      const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString()) as {
        alg?: string;
        kid?: string;
      };
      const claims = JSON.parse(Buffer.from(encodedClaims, 'base64url').toString()) as Claims;
      if (
        header.alg !== 'RS256' ||
        header.kid !== this.container.database.kid ||
        !verify(
          'RSA-SHA256',
          Buffer.from(`${encodedHeader}.${encodedClaims}`),
          this.container.database.publicKey,
          Buffer.from(signature, 'base64url'),
        ) ||
        claims.exp <= Date.now() / 1000 ||
        claims.iss !== issuer ||
        claims.aud !== audience ||
        this.container.database.db.prepare('SELECT 1 FROM revoked WHERE jti=?').get(claims.jti) ||
        !this.container.database.get('user', claims.sub)?.is_active
      )
        return null;
      return claims;
    } catch {
      return null;
    }
  }
}
