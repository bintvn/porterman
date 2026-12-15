import {
  request as httpRequest,
  validateHeaderName,
  validateHeaderValue,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIPv4 } from 'node:net';
import { finished } from 'node:stream/promises';
import { TLSSocket } from 'node:tls';

export interface LocalRunnerOptions {
  origin: string;
}

type RunnerOrigins = LocalRunnerOptions | { allowedOrigins: readonly string[] };

const runnerSuffix = '/__porterman/runner';
const maximumEnvelope = 32 * 1024 * 1024;
const upstreamTimeout = 45_000;
const httpToken = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const blockedHeaders =
  /^(connection|content-length|expect|host|keep-alive|proxy-.*|te|trailer|transfer-encoding|upgrade|x-porterman-client)$/i;

interface Envelope {
  url: URL;
  method: string;
  headers: [string, string][];
  body: Buffer | undefined;
}

function getLoopbackHost(address: string | undefined) {
  if (address === '::1' || address === '[::1]') return '[::1]';
  const ipv4 = address?.replace(/^::ffff:/, '');
  return ipv4 && isIPv4(ipv4) && ipv4.startsWith('127.') ? ipv4 : undefined;
}

function isHttpUrl(url: URL) {
  return url.protocol === 'http:' || url.protocol === 'https:';
}

function parseLoopbackOrigin(value: string) {
  if (!URL.canParse(value)) return undefined;

  const url = new URL(value);

  if (
    !isHttpUrl(url) ||
    (url.hostname !== 'localhost' && !getLoopbackHost(url.hostname)) ||
    url.href !== `${url.origin}/`
  )
    return undefined;

  return url;
}

function getRunnerOrigins(options: RunnerOrigins) {
  if ('origin' in options) {
    const docsOrigin = parseLoopbackOrigin(options.origin);

    if (!docsOrigin) throw new TypeError('Local Runner origin must be an HTTP(S) loopback origin.');

    return { docsOrigin, targets: new Set([docsOrigin.origin]) };
  }

  const targets = options.allowedOrigins.map((value) => {
    const url = new URL(value);

    if (!isHttpUrl(url)) throw new TypeError('Local Runner targets must use HTTP(S).');

    return url.origin;
  });

  return { docsOrigin: undefined, targets: new Set(targets) };
}

function getOriginPort(origin: URL) {
  return Number(origin.port || (origin.protocol === 'https:' ? 443 : 80));
}

function getRequestOrigin(request: IncomingMessage, docsOrigin: URL | undefined) {
  const authority = request.headers.host ?? request.headers[':authority'];

  if (typeof authority !== 'string') return undefined;

  const protocol = request.socket instanceof TLSSocket ? 'https:' : 'http:';
  const origin = parseLoopbackOrigin(`${protocol}//${authority}`);

  if (!origin || origin.host !== authority.toLowerCase()) return undefined;
  if (!docsOrigin && getOriginPort(origin) !== request.socket.localPort) return undefined;

  return origin;
}

function getLoopbackAlias(origin: URL, localHost: string, localPort: number | undefined) {
  if (
    getOriginPort(origin) !== localPort ||
    (origin.hostname !== 'localhost' && origin.hostname !== localHost)
  )
    return undefined;

  const alias = new URL(origin);
  alias.hostname = origin.hostname === 'localhost' ? localHost : 'localhost';

  return alias.origin;
}

function sendError(response: ServerResponse, status: number, message: string) {
  if (response.destroyed || response.writableEnded) return;
  if (response.headersSent) {
    response.destroy();

    return;
  }
  if (status === 413 && response.req.httpVersionMajor === 1) {
    response.setHeader('Connection', 'close');
  }

  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(message);
}

function isHeaderPair(value: unknown): value is [string, string] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === 'string' &&
    typeof value[1] === 'string'
  );
}

function parseEnvelope(chunks: Buffer[]): Envelope {
  const envelope: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));

  if (
    !envelope ||
    typeof envelope !== 'object' ||
    !('url' in envelope) ||
    typeof envelope.url !== 'string' ||
    !('method' in envelope) ||
    typeof envelope.method !== 'string' ||
    !httpToken.test(envelope.method) ||
    envelope.method.toUpperCase() === 'CONNECT' ||
    !('headers' in envelope) ||
    !Array.isArray(envelope.headers) ||
    !envelope.headers.every(isHeaderPair)
  )
    throw new TypeError('Invalid request envelope.');

  const url = new URL(envelope.url);
  const headers = envelope.headers.filter(([name]) => !blockedHeaders.test(name));

  for (const [name, value] of headers) {
    validateHeaderName(name);
    validateHeaderValue(name, value);
  }

  let body: Buffer | undefined;

  if ('body' in envelope) {
    if (typeof envelope.body !== 'string') throw new TypeError('Invalid request body.');

    body = Buffer.from(envelope.body, 'base64');

    if (body.toString('base64') !== envelope.body) throw new TypeError('Invalid request body.');
  }

  return { url, method: envelope.method, headers, body };
}

async function forward(
  response: ServerResponse,
  { url, method, headers, body }: Envelope,
  localhostAddress: string | undefined,
  version: string,
) {
  headers.push(['Host', url.host]);

  if (!headers.some(([name]) => name.toLowerCase() === 'user-agent'))
    headers.push(['User-Agent', `Porterman/${version}`]);

  if (body) headers.push(['Content-Length', String(body.length)]);

  const request = url.protocol === 'https:' ? httpsRequest : httpRequest;
  const upstream = request(
    url,
    {
      method,
      headers: headers.flat(),
      ...(localhostAddress && { hostname: localhostAddress, servername: 'localhost' }),
    },
    (result) => {
      const headers: [string, string][] = [];

      for (let index = 0; index < result.rawHeaders.length; index += 2) {
        headers.push([result.rawHeaders[index]!, result.rawHeaders[index + 1]!]);
      }

      const metadata = Buffer.from(
        JSON.stringify({ status: result.statusCode, statusText: result.statusMessage, headers }),
      ).toString('base64');

      result.on('error', () => response.destroy());
      response.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'X-Mina-Response': metadata,
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no',
      });
      response.flushHeaders();
      result.pipe(response);
    },
  );
  upstream.setTimeout(upstreamTimeout, () => upstream.destroy(new Error('The backend timed out.')));
  upstream.on('error', () => sendError(response, 502, 'The Local Runner could not reach the API.'));
  upstream.end(body);

  try {
    await finished(response, { cleanup: true });
  } finally {
    if (!response.writableFinished) upstream.destroy();
  }
}

export function createLocalRunner(path: string, options: RunnerOrigins) {
  const { docsOrigin, targets } = getRunnerOrigins(options);
  const endpoint = `${path.replace(/\/$/, '')}${runnerSuffix}`;

  async function handle(request: IncomingMessage, response: ServerResponse, version: string) {
    const { localAddress, localPort, remoteAddress } = request.socket;
    const localHost = getLoopbackHost(localAddress);
    const origin = getRequestOrigin(request, docsOrigin);
    const requestOrigin = request.headers.origin;

    if (
      !localHost ||
      !getLoopbackHost(remoteAddress) ||
      !origin ||
      ((docsOrigin || requestOrigin !== undefined) && requestOrigin !== origin.origin) ||
      (request.headers['sec-fetch-site'] && request.headers['sec-fetch-site'] !== 'same-origin') ||
      request.headers['x-porterman-client'] !== '1'
    ) {
      sendError(response, 403, 'Use the Local Runner from its configured loopback origin.');

      return;
    }

    const alias = docsOrigin && getLoopbackAlias(docsOrigin, localHost, localPort);

    if (docsOrigin && origin.origin !== docsOrigin.origin && origin.origin !== alias) {
      sendError(
        response,
        403,
        `Open the reference at ${docsOrigin.origin} to use the Local Runner.`,
      );

      return;
    }

    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      sendError(response, 405, 'The Local Runner accepts POST requests only.');

      return;
    }

    const contentType = request.headers['content-type']?.split(';')[0]?.trim().toLowerCase();

    if (contentType !== 'application/json') {
      sendError(response, 415, 'Send the Local Runner envelope as application/json.');

      return;
    }

    const chunks: Buffer[] = [];
    let length = 0;

    if (Number(request.headers['content-length']) > maximumEnvelope) {
      sendError(response, 413, 'Request exceeds the Local Runner size limit.');

      return;
    }

    for await (const chunk of request.iterator({
      destroyOnReturn: false,
    }) as AsyncIterable<Buffer>) {
      length += chunk.length;
      if (length > maximumEnvelope) {
        sendError(response, 413, 'Request exceeds the Local Runner size limit.');
        return;
      }
      chunks.push(chunk);
    }

    let envelope: Envelope;

    try {
      envelope = parseEnvelope(chunks);
    } catch {
      sendError(response, 400, 'Invalid Local Runner request envelope.');

      return;
    }

    if (
      !isHttpUrl(envelope.url) ||
      (!targets.has(envelope.url.origin) && envelope.url.origin !== alias) ||
      envelope.url.username ||
      envelope.url.password ||
      envelope.url.pathname.endsWith(runnerSuffix)
    ) {
      sendError(response, 403, 'The destination is outside the configured Local Runner targets.');

      return;
    }

    if (docsOrigin && envelope.url.origin === alias) envelope.url.hostname = docsOrigin.hostname;

    const localhostAddress =
      envelope.url.hostname === 'localhost' && envelope.url.origin === (docsOrigin ?? origin).origin
        ? localAddress
        : undefined;
    await forward(response, envelope, localhostAddress, version);
  }

  return {
    endpoint,
    async handle(request: IncomingMessage, response: ServerResponse, version: string) {
      try {
        await handle(request, response, version);
      } catch {
        sendError(response, 502, 'The Local Runner could not complete this request.');
      }
    },
  };
}
