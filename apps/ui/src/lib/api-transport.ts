import type { BuiltRequest } from '@/lib/api-request';

export type TransportMode = 'browser' | 'runner';

export interface LiveResponse {
  status: number;
  statusText: string;
  headers: [string, string][];
  text: string;
  size: number;
  duration: number;
  blob?: Blob;
  truncated?: boolean;
}

const previewLimit = 16 * 1024 * 1024;
const forbidden =
  /^(accept-charset|accept-encoding|access-control-request-.*|connection|content-length|cookie2?|date|dnt|expect|host|keep-alive|origin|referer|proxy-.*|sec-.*|set-cookie|te|trailer|transfer-encoding|upgrade|via)$/i;

function encodeBytes(buffer: ArrayBuffer): string {
  const array = new Uint8Array(buffer);
  let binary = '';
  for (let offset = 0; offset < array.length; offset += 8192) {
    binary += String.fromCharCode(...array.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export function getLocalRunnerUrl(): URL | undefined {
  const configured = document.querySelector('meta[name="porterman-runner-url"]');
  if (!configured) {
    return new URL('__porterman/runner', new URL(import.meta.env.BASE_URL, location.href));
  }
  const path = configured.getAttribute('content');
  if (!path || !URL.canParse(path, location.href)) return undefined;
  const url = new URL(path, location.href);
  return url.origin === location.origin ? url : undefined;
}

async function relay(request: BuiltRequest, signal: AbortSignal): Promise<Response> {
  const endpoint = getLocalRunnerUrl();
  if (!endpoint) throw new Error('Local Runner is disabled for this reference.');

  let headers = [...request.headers];
  let body: string | undefined;
  if (request.body !== undefined) {
    const payload = new Response(request.body);
    if (
      request.body instanceof FormData ||
      !headers.some(([name]) => name.toLowerCase() === 'content-type')
    ) {
      const type = payload.headers.get('Content-Type');
      if (type)
        headers = [
          ...headers.filter(([name]) => name.toLowerCase() !== 'content-type'),
          ['Content-Type', type],
        ];
    }
    body = encodeBytes(await payload.arrayBuffer());
  }
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Porterman-Client': '1' },
    body: JSON.stringify({ url: request.url, method: request.method, headers, body }),
    credentials: 'omit',
    signal,
  });
  if (!response.ok || !response.headers.has('X-Mina-Response')) {
    throw new Error(
      response.headers.get('Content-Type')?.startsWith('text/plain')
        ? await response.text()
        : 'Local Runner is unavailable on this reference.',
    );
  }
  return response;
}

export async function executeRequest(
  request: BuiltRequest,
  mode: TransportMode,
  includeCookies: boolean,
  signal: AbortSignal,
  onProgress: (response: LiveResponse) => void,
): Promise<LiveResponse> {
  const started = performance.now();
  const runnerHint = getLocalRunnerUrl() ? ' Select Local Runner to send this request.' : '';
  if (mode === 'browser') {
    if (
      /^(CONNECT|TRACE|TRACK)$/i.test(request.method) ||
      (request.body !== undefined && /^(GET|HEAD)$/i.test(request.method))
    ) {
      throw new Error('This browser cannot send this method or body.' + runnerHint);
    }
    const restricted = request.headers.find(([name]) => forbidden.test(name));
    if (restricted) throw new Error('The browser manages ' + restricted[0] + '.' + runnerHint);
  }
  const timeLimit = new AbortController();
  const timer = window.setTimeout(
    () =>
      timeLimit.abort(
        new DOMException('The backend did not send response headers.', 'TimeoutError'),
      ),
    45_000,
  );
  const startSignal = AbortSignal.any([signal, timeLimit.signal]);
  let response: Response;
  try {
    response =
      mode === 'runner'
        ? await relay(request, startSignal)
        : await fetch(request.url, {
            method: request.method,
            headers: request.headers,
            body: request.body,
            credentials: includeCookies ? 'include' : 'omit',
            redirect: 'manual',
            signal: startSignal,
          });
  } finally {
    window.clearTimeout(timer);
  }
  if (response.type === 'opaqueredirect')
    throw new Error('The browser hid the redirect response.' + runnerHint);
  const meta = response.headers.get('X-Mina-Response');
  const raw =
    mode === 'runner' && meta
      ? (JSON.parse(
          new TextDecoder().decode(Uint8Array.from(atob(meta), (char) => char.charCodeAt(0))),
        ) as Pick<LiveResponse, 'headers' | 'status' | 'statusText'>)
      : {
          status: response.status,
          statusText: response.statusText,
          headers: [...response.headers],
        };
  const type = raw.headers.find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? '';
  const report: LiveResponse = { ...raw, text: '', size: 0, duration: performance.now() - started };
  onProgress({ ...report });
  const reader = response.body?.getReader();
  const chunks: BlobPart[] = [];
  let paint = started;
  const decoder = new TextDecoder();
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        const remaining = previewLimit - report.size;
        const preview = value.slice(0, remaining);
        report.size += value.byteLength;
        chunks.push(preview);
        report.text += decoder.decode(preview, { stream: true });
        report.duration = performance.now() - started;
        if (report.size > previewLimit) {
          report.truncated = true;
          await reader.cancel();
          break;
        }
        if (
          performance.now() - paint > 50 ||
          /text\/event-stream|application\/jsonl|ndjson/i.test(type)
        ) {
          onProgress({ ...report });
          paint = performance.now();
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
  report.text += decoder.decode();
  report.duration = performance.now() - started;
  report.blob = new Blob(chunks, { type });
  return report;
}
