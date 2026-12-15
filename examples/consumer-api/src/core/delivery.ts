import type { DatabaseSync } from 'node:sqlite';

type Delivery = { id: number; url: string; payload: string; attempts: number };

export function createDeliveryQueue(db: DatabaseSync) {
  const allowed = new Set(
    (process.env['API_DELIVERY_TARGETS'] ?? '')
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const url = new URL(entry);
        const loopback = url.hostname === '127.0.0.1' || url.hostname === '[::1]';
        if (
          url.username ||
          url.password ||
          url.hash ||
          (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
        ) {
          throw new Error('Invalid API_DELIVERY_TARGETS URL');
        }
        return url.href;
      }),
  );

  db.exec(`CREATE TABLE IF NOT EXISTS deliveries (
    id INTEGER PRIMARY KEY, url TEXT NOT NULL, payload TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0, next_attempt INTEGER NOT NULL
  )`);
  const insert = db.prepare('INSERT INTO deliveries(url,payload,next_attempt) VALUES(?,?,?)');
  const targets = [...allowed];
  const due = targets.length
    ? db.prepare(
        'SELECT * FROM deliveries WHERE attempts < 3 AND next_attempt <= ? AND url IN (' +
          targets.map(() => '?').join(',') +
          ') ORDER BY id LIMIT 1',
      )
    : undefined;
  const retry = db.prepare('UPDATE deliveries SET attempts=attempts+1, next_attempt=? WHERE id=?');
  const done = db.prepare('DELETE FROM deliveries WHERE id=?');
  let active: Promise<void> | undefined;

  async function deliver(row: Delivery) {
    try {
      const response = await fetch(row.url, {
        method: 'POST',
        body: row.payload,
        headers: { 'Content-Type': 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(3000),
      });
      await response.body?.cancel();
      if (!response.ok) throw new Error('Receiver rejected delivery');
      done.run(row.id);
    } catch {
      retry.run(Date.now() + 1000 * 2 ** row.attempts, row.id);
    }
  }

  const timer = setInterval(() => {
    if (active) return;
    const row = due?.get(Date.now(), ...targets) as Delivery | undefined;
    if (!row) return;
    active = deliver(row)
      .catch((error: unknown) => console.error('Failed to update delivery queue', error))
      .finally(() => {
        active = undefined;
      });
  }, 200);
  timer.unref();

  return {
    allows(url: string) {
      const canonical = URL.parse(url)?.href;
      return canonical !== undefined && allowed.has(canonical);
    },
    enqueue(url: string, payload: unknown) {
      const canonical = URL.parse(url)?.href;
      if (canonical !== undefined && allowed.has(canonical)) {
        insert.run(canonical, JSON.stringify(payload), Date.now());
      }
    },
    async stop() {
      clearInterval(timer);
      await active;
    },
  };
}
