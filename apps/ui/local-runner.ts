import {
  METHODS,
  request as httpRequest,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import { request as httpsRequest } from 'node:https';
import type { Plugin, PreviewServer, ViteDevServer } from 'vite';
import * as pkg from '../porterman/package.json' with { type: 'json' };

const defaults = [3000, 3001, 8000, 8080, 9000].flatMap((port) =>
  ['localhost', '127.0.0.1', '[::1]'].map((host) => 'http://' + host + ':' + port),
);
const blockedHeaders =
  /^(connection|content-length|expect|host|keep-alive|proxy-.*|te|trailer|transfer-encoding|upgrade)$/i;
const maximumEnvelope = 32 * 1024 * 1024;

interface Envelope {
  url?: string;
  method?: string;
  headers?: [string, string][];
  body?: string;
}

function fail(res: ServerResponse, status: number, message: string) {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(message);
}

function allowedOrigins(): Set<string> {
  const configured = process.env.PORTERMAN_TEST_ORIGINS?.split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return new Set(
    (configured?.length ? configured : defaults).map((value) => new URL(value).origin),
  );
}

async function send(req: IncomingMessage, res: ServerResponse, allowed: Set<string>) {
  const address = req.socket.remoteAddress ?? '';
  if (address !== '::1' && !/^(::ffff:)?127\./.test(address)) {
    fail(res, 403, 'Local Runner accepts loopback connections only.');
    return;
  }
  if (
    req.method !== 'POST' ||
    !req.headers['content-type']?.startsWith('application/json') ||
    req.headers['x-porterman-client'] !== '1' ||
    req.headers['sec-fetch-site'] === 'cross-site'
  ) {
    fail(res, 403, 'Use the test client on this origin.');
    return;
  }
  if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) {
    fail(res, 403, 'Local Runner only accepts requests from its own origin.');
    return;
  }
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > maximumEnvelope) {
      fail(res, 413, 'Request exceeds the runner size limit.');
      return;
    }
    chunks.push(chunk);
  }
  let draft: Envelope;
  let url: URL;
  try {
    draft = JSON.parse(Buffer.concat(chunks).toString());
    url = new URL(draft.url ?? '');
  } catch {
    fail(res, 400, 'Invalid request envelope or URL.');
    return;
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !allowed.has(url.origin) ||
    url.username ||
    url.password ||
    url.pathname.endsWith('/__porterman/test')
  ) {
    fail(res, 403, 'Destination is outside the Local Runner targets (PORTERMAN_TEST_ORIGINS).');
    return;
  }
  if (
    !draft.method ||
    !/^[!#$%&'*+.^_|~0-9A-Za-z-]+$/.test(draft.method) ||
    draft.method.toUpperCase() === 'CONNECT'
  ) {
    fail(res, 400, 'Enter a supported HTTP request method.');
    return;
  }
  if (
    !Array.isArray(draft.headers) ||
    draft.headers.some(
      (item) =>
        !Array.isArray(item) ||
        item.length !== 2 ||
        item.some((value) => typeof value !== 'string'),
    )
  ) {
    fail(res, 400, 'Invalid request headers.');
    return;
  }
  const headers = draft.headers.filter(([name]) => !blockedHeaders.test(name));
  headers.push(['Host', url.host]);
  headers.push(['User-Agent', `Porterman/${pkg.default.version}`]);
  const body = typeof draft.body === 'string' ? Buffer.from(draft.body, 'base64') : undefined;
  if (body) headers.push(['Content-Length', String(body.length)]);
  // Node validates HTTP framing and header values before sending the request.
  const upstream = (url.protocol === 'https:' ? httpsRequest : httpRequest)(
    url,
    {
      method: METHODS.includes(draft.method.toUpperCase())
        ? draft.method.toUpperCase()
        : draft.method,
      headers: headers.flat(),
    },
    (response) => {
      const actual = {
        status: response.statusCode,
        statusText: response.statusMessage,
        headers: Array.from({ length: response.rawHeaders.length / 2 }, (_, index) =>
          response.rawHeaders.slice(index * 2, index * 2 + 2),
        ),
      };
      const metadata = Buffer.from(JSON.stringify(actual)).toString('base64');
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'X-Mina-Response': metadata,
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders();
      response.on('error', (error) => res.destroy(error));
      response.pipe(res);
      res.once('close', () => response.destroy());
    },
  );
  upstream.setTimeout(45_000, () => upstream.destroy(new Error('The backend timed out.')));
  upstream.on('error', (error) => fail(res, 502, error.message));
  res.once('close', () => upstream.destroy());
  upstream.end(body);
}

export function localRunner(): Plugin {
  const allowed = allowedOrigins();
  const install = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use((req, res, next) => {
      if (!req.url?.split('?')[0].endsWith('/__porterman/test')) return next();
      void send(req, res, allowed).catch(() =>
        fail(res, 502, 'The Local Runner could not complete this request.'),
      );
    });
  };
  return {
    name: 'porterman-docs-local-runner',
    configureServer: install,
    configurePreviewServer: install,
  };
}
