import { createPrivateKey } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';

export const databaseFile = 'api.sqlite';
export const keyFile = 'private.pem';

function hasDataPair(directory: string) {
  const hasDatabase = existsSync(join(directory, databaseFile));
  const hasKey = existsSync(join(directory, keyFile));
  if (hasDatabase !== hasKey) {
    throw new Error(
      `Incomplete consumer data in ${directory}. Both ${databaseFile} and ${keyFile} are required.`,
    );
  }
  return hasDatabase;
}

export async function copyLegacyData(source: string, destination: string) {
  if (hasDataPair(destination)) return;
  if (existsSync(destination)) {
    throw new Error(
      `Data directory ${destination} already exists without the legacy data pair. Set API_DATA_DIR to use a separate store.`,
    );
  }
  if (!hasDataPair(source)) {
    throw new Error(
      `Legacy consumer data missing in ${source}. Restore the SQLite database and RSA key or set API_DATA_DIR to use a separate store.`,
    );
  }

  const key = readFileSync(join(source, keyFile));
  createPrivateKey(key);
  mkdirSync(dirname(destination), { recursive: true });
  const staged = mkdtempSync(join(dirname(destination), '.data-copy-'));
  try {
    const db = new DatabaseSync(join(source, databaseFile), { readOnly: true });
    try {
      await backup(db, join(staged, databaseFile));
    } finally {
      db.close();
    }
    writeFileSync(join(staged, keyFile), key, { mode: 0o600 });
    try {
      renameSync(staged, destination);
    } catch (error) {
      if (!hasDataPair(destination)) throw error;
    }
  } finally {
    rmSync(staged, { recursive: true, force: true });
  }
}

export function prepareDataDirectory(root: string, override = process.env['API_DATA_DIR']) {
  if (override) return Promise.resolve(override);
  const destination = join(root, 'data');
  return copyLegacyData(join(root, '..', 'api-consumer-old', 'data'), destination).then(
    () => destination,
  );
}
