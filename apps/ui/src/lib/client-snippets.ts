import { useEffect, useSyncExternalStore } from 'react';
import type { HarRequest } from '@scalar/snippetz';
import type { BuiltRequest } from '@/lib/api-request';

export const clients = {
  shell: { label: 'Shell', library: 'cURL' },
  ruby: { label: 'Ruby', library: 'Net::HTTP' },
  node: { label: 'Node.js', library: 'Fetch' },
  php: { label: 'PHP', library: 'cURL' },
  python: { label: 'Python', library: 'Requests' },
};

// Client names and IDs from @scalar/snippetz.
const catalog = [
  ['c', 'C', [['c/libcurl', 'Libcurl']]],
  [
    'csharp',
    'C#',
    [
      ['csharp/httpclient', 'HttpClient'],
      ['csharp/restsharp', 'RestSharp'],
    ],
  ],
  ['clojure', 'Clojure', [['clojure/clj_http', 'clj-http']]],
  ['dart', 'Dart', [['dart/http', 'Http']]],
  ['fsharp', 'F#', [['fsharp/httpclient', 'HttpClient']]],
  ['go', 'Go', [['go/native', 'NewRequest']]],
  ['http', 'HTTP', [['http/http1.1', 'HTTP/1.1']]],
  [
    'java',
    'Java',
    [
      ['java/asynchttp', 'AsyncHttp'],
      ['java/nethttp', 'java.net.http'],
      ['java/okhttp', 'OkHttp'],
      ['java/unirest', 'Unirest'],
    ],
  ],
  [
    'js',
    'JavaScript',
    [
      ['js/fetch', 'Fetch'],
      ['js/axios', 'Axios'],
      ['js/ofetch', 'ofetch'],
      ['js/jquery', 'jQuery'],
      ['js/xhr', 'XHR'],
    ],
  ],
  ['julia', 'Julia', [['julia/http', 'HTTP.jl']]],
  ['kotlin', 'Kotlin', [['kotlin/okhttp', 'OkHttp']]],
  [
    'node',
    'Node.js',
    [
      ['node', 'Fetch'],
      ['node/axios', 'Axios'],
      ['node/ofetch', 'ofetch'],
      ['node/undici', 'undici'],
    ],
  ],
  ['objc', 'Objective-C', [['objc/nsurlsession', 'NSURLSession']]],
  ['ocaml', 'OCaml', [['ocaml/cohttp', 'Cohttp']]],
  [
    'php',
    'PHP',
    [
      ['php', 'cURL'],
      ['php/guzzle', 'Guzzle'],
      ['php/laravel', 'Laravel HTTP Client'],
    ],
  ],
  [
    'powershell',
    'PowerShell',
    [
      ['powershell/webrequest', 'Invoke-WebRequest'],
      ['powershell/restmethod', 'Invoke-RestMethod'],
    ],
  ],
  [
    'python',
    'Python',
    [
      ['python/python3', 'http.client'],
      ['python', 'Requests'],
      ['python/aiohttp', 'aiohttp'],
      ['python/httpx_sync', 'HTTPX (Sync)'],
      ['python/httpx_async', 'HTTPX (Async)'],
    ],
  ],
  ['r', 'R', [['r/httr2', 'httr2']]],
  ['ruby', 'Ruby', [['ruby', 'Net::HTTP']]],
  ['rust', 'Rust', [['rust/reqwest', 'reqwest']]],
  [
    'shell',
    'Shell',
    [
      ['shell', 'cURL'],
      ['shell/wget', 'Wget'],
      ['shell/httpie', 'HTTPie'],
    ],
  ],
  ['swift', 'Swift', [['swift/nsurlsession', 'NSURLSession']]],
  ['angular', 'Angular', [['angular/httpclient', 'HttpClient']]],
] as const;

export const clientGroups = catalog.map(([target, label, entries]) => ({
  target,
  label,
  clients: entries.map(([id, library]) => ({ id, library })),
}));

let generator: ReturnType<typeof import('@scalar/snippetz').snippetz> | undefined;
let loading: Promise<void> | undefined;
let generatorStatus: 'loading' | 'ready' | 'error' = 'loading';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getGeneratorStatus() {
  return generatorStatus;
}

export function useClientGenerator(language: ClientLanguage) {
  const expanded = language.includes('/');
  const status = useSyncExternalStore(subscribe, getGeneratorStatus);
  useEffect(() => {
    if (!expanded || loading) return;
    loading = import('@scalar/snippetz')
      .then(
        ({ snippetz }) => {
          generator = snippetz();
          generatorStatus = 'ready';
        },
        () => {
          loading = undefined;
          generatorStatus = 'error';
        },
      )
      .then(() => listeners.forEach((listener) => listener()));
  }, [expanded, language]);
  return expanded ? status : 'ready';
}

const choices = new Map(
  clientGroups.flatMap(({ label, target, clients: entries }) =>
    entries.map((choice) => [choice.id, { ...choice, label, target }] as const),
  ),
);

export type ClientLanguage = (typeof clientGroups)[number]['clients'][number]['id'];

export function clientChoice(id: ClientLanguage) {
  return choices.get(id) ?? choices.get('shell')!;
}

export function isClientLanguage(value: unknown): value is ClientLanguage {
  return typeof value === 'string' && choices.has(value as ClientLanguage);
}

const sh = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const php = (value: string) => "'" + value.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'";
const ruby = (value: string) => JSON.stringify(value).replace(/#(?=[{@$])/g, '\\#');
const forbidden = /^(TRACE|CONNECT|TRACK)$/i;

export function clientSnippet(request: BuiltRequest, language: ClientLanguage): string {
  const { method, url, headers, form } = request;
  const body = typeof request.body === 'string' ? request.body : undefined;
  const fileName =
    typeof File !== 'undefined' && request.body instanceof File ? request.body.name : undefined;
  if (language.includes('/')) {
    if (!generator)
      return generatorStatus === 'error'
        ? 'Could not load the snippet generator.'
        : 'Loading request example…';
    const [target, client] = language.split('/');
    const plugin = generator.findPlugin(target, client);
    const headerList = headers.map(([name, value]) => ({ name, value }));
    const mimeType = headerList.find(({ name }) => name.toLowerCase() === 'content-type')?.value;
    const har: Partial<HarRequest> = { url, method, headers: headerList, queryString: [] };
    if (form) {
      har.postData = {
        mimeType: 'multipart/form-data',
        params: form.map(([name, value]) =>
          typeof value === 'string'
            ? { name, value }
            : { name, fileName: value.name, contentType: value.type },
        ),
      };
    } else if (body !== undefined || fileName) {
      har.postData = {
        mimeType: mimeType || 'application/octet-stream',
        text: body ?? '',
        ...(fileName && { _fileName: fileName }),
      };
    }
    return plugin?.generate(har) ?? 'No example available for this client.';
  }
  const pairs = headers.map(([name, value]) => name + ': ' + value);
  if (language === 'shell') {
    const lines = ['curl --globoff --request ' + sh(method), '  --url ' + sh(url)];
    lines.push(...pairs.map((item) => '  --header ' + sh(item)));
    if (body !== undefined) lines.push('  --data-raw ' + sh(body));
    if (fileName) lines.push('  --data-binary ' + sh('@' + fileName));
    if (form)
      lines.push(
        ...form.map(([name, value]) =>
          typeof value === 'string'
            ? '  --form-string ' + sh(name + '=' + value)
            : '  --form ' + sh(name + '=@' + value.name),
        ),
      );
    return lines.join(' \\\n');
  }
  if (language === 'node') {
    const upload = fileName || form?.some(([, value]) => typeof value !== 'string');
    const lines: string[] = upload ? ["import { readFile, openAsBlob } from 'node:fs';"] : [];
    if (form) {
      lines.push('const form = new FormData();');
      for (const [name, value] of form)
        lines.push(
          'form.append(' +
            JSON.stringify(name) +
            ', ' +
            (typeof value === 'string'
              ? JSON.stringify(value)
              : 'await openAsBlob(' +
                JSON.stringify(value.name) +
                '), ' +
                JSON.stringify(value.name)) +
            ');',
        );
    }
    const raw = fileName
      ? 'await new Promise((resolve, reject) => readFile(' +
        JSON.stringify(fileName) +
        ', (error, data) => error ? reject(error) : resolve(data)))'
      : body === undefined
        ? undefined
        : JSON.stringify(body);
    if (forbidden.test(method) || (raw !== undefined && /^(GET|HEAD)$/i.test(method))) {
      return [
        ...lines,
        "import http from 'node:http';",
        "import https from 'node:https';",
        'const url = new URL(' + JSON.stringify(url) + ');',
        'const request = (url.protocol === "https:" ? https : http).request(url, {',
        '  method: ' + JSON.stringify(method) + ',',
        '  headers: ' + JSON.stringify(Object.fromEntries(headers)) + ',',
        '}, (response) => response.pipe(process.stdout));',
        raw === undefined ? 'request.end();' : 'request.end(' + raw + ');',
      ].join('\n');
    }
    return [
      ...lines,
      'const response = await fetch(' + JSON.stringify(url) + ', {',
      '  method: ' + JSON.stringify(method) + ',',
      '  headers: ' + JSON.stringify(headers) + ',',
      '  redirect: "manual",',
      ...(raw !== undefined || form ? ['  body: ' + (form ? 'form' : raw) + ','] : []),
      '});',
      'if (response.body) for await (const chunk of response.body) process.stdout.write(chunk);',
    ].join('\n');
  }
  if (language === 'ruby') {
    return [
      "require 'net/http'",
      "require 'uri'",
      '',
      'uri = URI(' + ruby(url) + ')',
      'request = Net::HTTPGenericRequest.new(' +
        ruby(method) +
        ', ' +
        Boolean(request.body !== undefined) +
        ', ' +
        (method !== 'HEAD') +
        ', uri.request_uri)',
      ...headers.map(
        ([name, value]) => 'request.add_field(' + ruby(name) + ', ' + ruby(value) + ')',
      ),
      ...(body !== undefined ? ['request.body = ' + ruby(body)] : []),
      ...(fileName ? ['request.body = File.binread(' + ruby(fileName) + ')'] : []),
      ...(form
        ? [
            'request.set_form([' +
              form
                .map(
                  ([name, value]) =>
                    '[' +
                    ruby(name) +
                    ', ' +
                    (typeof value === 'string'
                      ? ruby(value)
                      : 'File.open(' + ruby(value.name) + ', "rb")') +
                    ']',
                )
                .join(', ') +
              '], "multipart/form-data")',
          ]
        : []),
      'Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == "https") do |http|',
      '  http.request(request) { |response| response.read_body { |chunk| $stdout.write(chunk) } }',
      'end',
    ].join('\n');
  }
  if (language === 'php') {
    return [
      '<?php',
      '$ch = curl_init(' + php(url) + ');',
      'curl_setopt_array($ch, [',
      '    CURLOPT_CUSTOMREQUEST => ' + php(method) + ',',
      '    CURLOPT_HTTPHEADER => [' + pairs.map(php).join(', ') + '],',
      ...(method === 'HEAD' ? ['    CURLOPT_NOBODY => true,'] : []),
      ...(body !== undefined ? ['    CURLOPT_POSTFIELDS => ' + php(body) + ','] : []),
      ...(fileName ? ['    CURLOPT_POSTFIELDS => file_get_contents(' + php(fileName) + '),'] : []),
      ...(form
        ? [
            '    CURLOPT_POSTFIELDS => [' +
              form
                .map(
                  ([name, value]) =>
                    php(name) +
                    ' => ' +
                    (typeof value === 'string'
                      ? php(value)
                      : 'new CURLFile(' + php(value.name) + ')'),
                )
                .join(', ') +
              '],',
          ]
        : []),
      ']);',
      'curl_exec($ch);',
    ].join('\n');
  }
  return [
    'import sys',
    'import requests',
    '',
    'with requests.request(',
    '    ' + JSON.stringify(method) + ', ' + JSON.stringify(url) + ',',
    '    headers=' + JSON.stringify(Object.fromEntries(headers)) + ',',
    ...(body !== undefined ? ['    data=' + JSON.stringify(body) + '.encode("utf-8"),'] : []),
    ...(fileName ? ['    data=open(' + JSON.stringify(fileName) + ', "rb"),'] : []),
    ...(form
      ? [
          '    files=[' +
            form
              .map(
                ([name, value]) =>
                  '(' +
                  JSON.stringify(name) +
                  ', ' +
                  (typeof value === 'string'
                    ? '(None, ' + JSON.stringify(value) + ')'
                    : 'open(' + JSON.stringify(value.name) + ', "rb")') +
                  ')',
              )
              .join(', ') +
            '],',
        ]
      : []),
    '    stream=True,',
    '    allow_redirects=False,',
    ') as response:',
    '    for chunk in response.iter_content(chunk_size=1024):',
    '        sys.stdout.buffer.write(chunk)',
  ].join('\n');
}
