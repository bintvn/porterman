import type { OperationPreview, RequestParameter } from '@/lib/openapi-reference';

export interface RequestRow {
  id: string;
  name: string;
  value: string;
  enabled: boolean;
  parameter?: RequestParameter;
}

export type RequestLocation = 'path' | 'query' | 'querystring' | 'header' | 'cookie';

export interface RequestDraft {
  baseUrl: string;
  path: string;
  destination: string;
  rows: Record<RequestLocation, RequestRow[]>;
  body: string;
  mediaType: string;
  sendBody: boolean;
  rawBody?: boolean;
  token?: string;
  files?: File[];
}

export interface BuiltRequest {
  method: string;
  url: string;
  headers: [string, string][];
  body?: string | Blob | FormData;
  form?: [string, string | File][];
}

function entryValue(value: unknown): string {
  return typeof value === 'string' ? value : value === undefined ? '' : JSON.stringify(value);
}

function defaultBody(operation: OperationPreview, mediaType: string): string {
  const body = operation.requestContents.find((item) => item.mediaType === mediaType);
  if (operation.method === 'PATCH' && body?.editorSchema?.properties) {
    let example: unknown;
    try {
      example = JSON.parse(body.example ?? '{}');
    } catch {
      example = {};
    }
    const requiredOnly = (schema: Record<string, unknown>, value: unknown): unknown => {
      if (Array.isArray(value)) {
        const items = schema.items as Record<string, unknown> | undefined;
        return items ? value.map((item) => requiredOnly(items, item)) : value;
      }
      if (!schema.properties || !value || typeof value !== 'object') return value;
      const source =
        value && typeof value === 'object' && !Array.isArray(value)
          ? (value as Record<string, unknown>)
          : {};
      const properties = schema.properties as Record<string, Record<string, unknown>>;
      const required = Array.isArray(schema.required) ? schema.required : [];
      return Object.fromEntries(
        required
          .filter((name): name is string => typeof name === 'string' && name in source)
          .map((name) => {
            const field = properties?.[name];
            return [name, field ? requiredOnly(field, source[name]) : source[name]];
          }),
      );
    };
    return JSON.stringify(requiredOnly(body.editorSchema, example), null, 2);
  }
  if (operation.method === 'PATCH' && !operation.requestRequired) return '';
  return body?.example ?? '';
}

export function createDraft(operation: OperationPreview): RequestDraft {
  const rows: RequestDraft['rows'] = {
    path: [],
    query: [],
    querystring: [],
    header: [],
    cookie: [],
  };
  for (const parameter of operation.parameters) {
    rows[parameter.location].push({
      id: parameter.name,
      name: parameter.name,
      value:
        operation.method === 'PATCH' && !parameter.required ? '' : entryValue(parameter.initial),
      enabled: parameter.required || (operation.method !== 'PATCH' && parameter.hasDefault),
      parameter,
    });
  }
  const accept = operation.responses.find(({ success, contents }) => success && contents.length)
    ?.contents[0]?.mediaType;
  if (accept && !rows.header.some(({ name }) => name.toLowerCase() === 'accept')) {
    rows.header.push({ id: 'default-accept', name: 'Accept', value: accept, enabled: true });
  }
  const mediaType = operation.request?.mediaType ?? '';
  return {
    baseUrl: operation.baseUrl,
    path: operation.path,
    destination: '',
    rows,
    mediaType,
    body: defaultBody(operation, mediaType),
    sendBody:
      operation.requestRequired ||
      (operation.method !== 'PATCH' && Boolean(mediaType)) ||
      (operation.method === 'PATCH' &&
        Boolean(
          operation.request?.editorSchema?.required &&
          Array.isArray(operation.request.editorSchema.required) &&
          operation.request.editorSchema.required.length,
        )),
  };
}

export function selectBody(
  draft: RequestDraft,
  operation: OperationPreview,
  mediaType: string,
): RequestDraft {
  return {
    ...draft,
    mediaType,
    body: defaultBody(operation, mediaType),
    files: undefined,
    sendBody: Boolean(mediaType),
  };
}

function fields(row: RequestRow): unknown {
  const type = row.parameter?.schema?.type;
  if (type === 'array' || type === 'object' || row.parameter?.contentType?.includes('json')) {
    try {
      return JSON.parse(row.value);
    } catch {
      return row.value;
    }
  }
  return row.value;
}

function objectEntries(value: unknown): [string, string][] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([name, item]) =>
    Array.isArray(item)
      ? item.map((element) => [name, entryValue(element)] as [string, string])
      : [[name, entryValue(item)]],
  );
}

function pathValue(row: RequestRow): string {
  const data = fields(row);
  const style = row.parameter?.style ?? 'simple';
  const explode = row.parameter?.explode ?? false;
  const prefix = style === 'label' ? '.' : style === 'matrix' ? ';' : '';
  const joiner = style === 'label' && explode ? '.' : style === 'matrix' && explode ? ';' : ',';
  const name = encodeURIComponent(row.name);
  const encode = (value: unknown) => encodeURIComponent(entryValue(value));
  if (Array.isArray(data)) {
    if (style === 'matrix' && explode)
      return data.map((part) => ';' + name + '=' + encode(part)).join('');
    return prefix + (style === 'matrix' ? name + '=' : '') + data.map(encode).join(joiner);
  }
  const entries = objectEntries(data);
  const value = entries.length
    ? entries.map(([key, item]) => encode(key) + (explode ? '=' : ',') + encode(item)).join(joiner)
    : encode(data);
  return prefix + (style === 'matrix' && !(entries.length && explode) ? name + '=' : '') + value;
}

function queryPairs(row: RequestRow): [string, string][] {
  const data = fields(row);
  const style = row.parameter?.style ?? 'form';
  const explode = row.parameter?.explode ?? style === 'form';
  if (row.parameter?.contentType) return [[row.name, entryValue(data)]];
  if (Array.isArray(data)) {
    if (explode) return data.map((item) => [row.name, entryValue(item)]);
    return [
      [
        row.name,
        data
          .map(entryValue)
          .join(style === 'spaceDelimited' ? ' ' : style === 'pipeDelimited' ? '|' : ','),
      ],
    ];
  }
  const entries = objectEntries(data);
  if (entries.length) {
    if (style === 'deepObject')
      return entries.map(([name, value]) => [row.name + '[' + name + ']', value]);
    if (explode) return entries;
    return [[row.name, entries.flat().join(',')]];
  }
  return [[row.name, entryValue(data)]];
}

function encoded(value: string, allowReserved?: boolean): string {
  const result = encodeURIComponent(value);
  return allowReserved
    ? result.replace(/%(?:3A|2F|3F|5B|5D|40|21|24|27|28|29|2A|2B|2C|3B)/gi, decodeURIComponent)
    : result;
}

function queryString(draft: RequestDraft): string {
  const full = draft.rows.querystring.find((row) => row.enabled && row.value);
  if (full) {
    try {
      const value = JSON.parse(full.value);
      if (full.parameter?.contentType?.includes('json'))
        return encodeURIComponent(JSON.stringify(value));
      if (typeof value === 'object' && value !== null)
        return new URLSearchParams(objectEntries(value)).toString();
    } catch {
      /* A raw query string can be entered as written. */
    }
    return full.value.replace(/^\?/, '').replaceAll('#', '%23');
  }
  return draft.rows.query
    .filter((row) => row.enabled && row.name)
    .flatMap((row) =>
      queryPairs(row).map(
        ([key, value]) => encoded(key) + '=' + encoded(value, row.parameter?.allowReserved),
      ),
    )
    .join('&');
}

function configuredBody(draft: RequestDraft): Pick<BuiltRequest, 'body' | 'form'> {
  if (!draft.sendBody) return {};
  if (draft.mediaType.includes('multipart/form-data')) {
    const form: [string, string | File][] = [...new URLSearchParams(draft.body)];
    form.push(...(draft.files ?? []).map((file) => ['file', file] as [string, File]));
    const data = new FormData();
    form.forEach(([name, value]) => data.append(name, value));
    return { body: data, form };
  }
  if (draft.files?.[0]) return { body: draft.files[0] };
  if (draft.mediaType.includes('application/x-www-form-urlencoded')) {
    try {
      return { body: new URLSearchParams(objectEntries(JSON.parse(draft.body))).toString() };
    } catch {
      /* Use raw form data. */
    }
  }
  return { body: draft.body };
}

export function buildRequest(
  operation: OperationPreview,
  draft: RequestDraft,
  token?: string,
  validate = true,
): BuiltRequest {
  if (operation.method === 'PATCH') {
    const rows = Object.fromEntries(
      Object.entries(draft.rows).map(([location, entries]) => [
        location,
        entries.map((row) =>
          row.parameter && !row.parameter.required && !row.value ? { ...row, enabled: false } : row,
        ),
      ]),
    ) as RequestDraft['rows'];
    draft = { ...draft, rows };
  }
  let path = draft.path;
  for (const row of draft.rows.path) {
    if (row.enabled && row.value) path = path.replaceAll('{' + row.name + '}', pathValue(row));
  }
  if (validate && !operation.kind && /\{[^}]+\}/.test(path))
    throw new Error('Fill all path parameters.');
  if (validate && operation.kind && !draft.destination.trim())
    throw new Error('Enter a destination URL.');
  const rawUrl = operation.kind
    ? draft.destination.trim()
    : draft.baseUrl.replace(/\/+$/, '') + path;
  const url = new URL(rawUrl || 'https://example.com');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password)
    throw new Error('Enter an HTTP(S) URL without credentials.');
  const query = queryString(draft);
  if (query) url.search += (url.search ? '&' : '?') + query;
  url.hash = '';
  const headers = draft.rows.header
    .filter((row) => row.enabled && row.name)
    .map((row): [string, string] => {
      const data = fields(row);
      const entries = objectEntries(data);
      const value = Array.isArray(data)
        ? data.map(entryValue).join(',')
        : entries.length
          ? entries
              .map(([key, item]) => (row.parameter?.explode ? key + '=' + item : key + ',' + item))
              .join(',')
          : entryValue(data);
      return [row.name.trim(), value];
    });
  const hasHeader = (name: string) => headers.some(([key]) => key.toLowerCase() === name);
  const cookies = draft.rows.cookie
    .filter((row) => row.enabled && row.name)
    .flatMap(queryPairs)
    .map(([name, value]) => encoded(name) + '=' + encoded(value));
  if (cookies.length && !hasHeader('cookie')) headers.push(['Cookie', cookies.join('; ')]);
  const secret = draft.token ?? token;
  if (operation.authentication.bearerScheme && secret && !hasHeader('authorization'))
    headers.push(['Authorization', 'Bearer ' + secret]);
  const payload = configuredBody(draft);
  if (validate && operation.requestRequired && (!draft.sendBody || payload.body === ''))
    throw new Error('A request body is required.');
  if (validate && typeof payload.body === 'string' && /[/+]json(?:\s*;|$)/i.test(draft.mediaType)) {
    try {
      JSON.parse(payload.body);
    } catch {
      throw new Error('The request body is not valid JSON.');
    }
  }
  if (
    payload.body !== undefined &&
    draft.mediaType &&
    !(payload.body instanceof FormData) &&
    !hasHeader('content-type')
  )
    headers.push(['Content-Type', draft.mediaType]);
  return { method: operation.method, url: url.href, headers, ...payload };
}
