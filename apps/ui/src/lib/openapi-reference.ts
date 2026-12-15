import type { HttpMethod, SchemaParameter } from '@/components/ui/schema-display';
import {
  asObject,
  localReferences,
  readBody,
  readContents,
  readModel,
  schemaExample,
  schemaLabel,
  type BodyPreview,
  type ModelPreview,
} from '@/lib/openapi-body';
import { readReferenceLinks, type ReferenceLinks } from '@/lib/openapi-metadata';
import {
  findEndpointGroup,
  groupEndpoints,
  readTags,
  tagNameAt,
  tagTrail,
  type EndpointGroup,
  type NavigationTag,
} from '@/lib/openapi-navigation';
import {
  readServers,
  resolveServerUrl,
  type ApiServer,
  type ServerSelection,
} from '@/lib/openapi-servers';

const methods = new Map<string, HttpMethod>([
  ['get', 'GET'],
  ['post', 'POST'],
  ['put', 'PUT'],
  ['patch', 'PATCH'],
  ['delete', 'DELETE'],
  ['head', 'HEAD'],
  ['options', 'OPTIONS'],
  ['trace', 'TRACE'],
  ['query', 'QUERY'],
]);
const methodToken = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

export interface Endpoint {
  method: HttpMethod;
  path: string;
  kind?: 'webhook' | 'callback';
  key?: string;
}

export interface OperationLink {
  name: string;
  operationId?: string;
  operationRef?: string;
  description?: string;
  parameters?: Record<string, unknown>;
  requestBody?: unknown;
}

export interface OperationEntry extends Endpoint {
  summary?: string;
  description?: string;
  operationId?: string;
}

export interface AuthenticationPreview {
  label: string;
  required: boolean;
  schemes: AuthenticationScheme[];
  bearerScheme?: string;
}

interface AuthenticationScheme {
  name: string;
  label: string;
  description?: string;
  bearer: boolean;
  type?: string;
  scheme?: string;
  in?: string;
  keyName?: string;
}

export interface ReferenceIntroduction {
  title: string;
  version: string;
  apiVersion?: string;
  description?: string;
  summary?: string;
  links: ReferenceLinks;
  servers: ApiServer[];
  documentUrl: string;
  documentSource: string;
  document: Record<string, unknown>;
  authentication: AuthenticationPreview;
}

interface OpenApiReference extends ReferenceIntroduction {
  groups: EndpointGroup[];
  endpointCount: number;
  models: string[];
  entries: OperationEntry[];
  linkTarget(link: OperationLink): string | undefined;
  modelAt(name: string): ModelPreview | undefined;
  tagAt(fragment: string): TagPreview | undefined;
  operationAt(fragment: string, serverSelection: ServerSelection): OperationPreview | undefined;
}

export interface TagPreview {
  group: EndpointGroup;
  trail: NavigationTag[];
}

export interface ResponsePreview {
  status: string;
  description?: string;
  success: boolean;
  body?: BodyPreview;
  contents: BodyPreview[];
  headers: Record<string, unknown>;
  links: OperationLink[];
  source?: Record<string, unknown>;
}

export interface RequestParameter extends SchemaParameter {
  location: NonNullable<SchemaParameter['location']>;
  schema?: Record<string, unknown>;
  style?: string;
  explode?: boolean;
  allowReserved?: boolean;
  initial?: unknown;
  hasDefault: boolean;
  contentType?: string;
  source: Record<string, unknown>;
}

export interface OperationPreview extends Endpoint {
  trail: NavigationTag[];
  summary: string;
  description?: string;
  url: string;
  baseUrl: string;
  operationId?: string;
  source: Record<string, unknown>;
  pathSource?: Record<string, unknown>;
  servers: ApiServer[];
  destinations: Endpoint[];
  serverSelection: ServerSelection;
  badges: string[];
  authentication: AuthenticationPreview;
  parameters: RequestParameter[];
  request?: BodyPreview;
  requestContents: BodyPreview[];
  requestRequired: boolean;
  requestDescription?: string;
  responses: ResponsePreview[];
}

export type ReferenceState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; reference: OpenApiReference };

interface OperationCandidate extends Endpoint {
  group: string;
  data: Record<string, unknown>;
  pathServers: unknown;
  pathParameters: unknown;
  pathSource?: Record<string, unknown>;
  destinations: Endpoint[];
  pointer?: string;
}

const locations = ['path', 'query', 'header', 'cookie', 'querystring'] as const;
export const introductionFragment = '#description/introduction';

export function endpointFragment({ method, path, kind, key }: Endpoint): string {
  const params = new URLSearchParams({ method, path });
  if (kind) params.set('kind', kind);
  if (key) params.set('key', key);
  return `#${params}`;
}

function endpointGroup(tags: unknown): string {
  if (Array.isArray(tags)) {
    const firstTag = tags.find((tag): tag is string => typeof tag === 'string' && !!tag.trim());
    if (firstTag) return firstTag.trim();
  }
  return 'Other endpoints';
}

function isSuccess(status: string) {
  return /^2(?:\d\d|XX)$/i.test(status);
}

function readAuthentication(
  requirements: unknown,
  schemes: Record<string, unknown>,
  resolve: ReturnType<typeof localReferences>,
): AuthenticationPreview {
  const alternatives = Array.isArray(requirements)
    ? requirements.map(asObject).filter((value) => value !== undefined)
    : [];
  const names = new Set(alternatives.flatMap((option) => Object.keys(option)));
  if (names.size === 0) return { label: 'Public', required: false, schemes: [] };

  const required = alternatives.every((option) => Object.keys(option).length > 0);
  const available = [...names].map((name) => {
    const scheme = resolve(schemes[name]);
    const bearer =
      scheme?.type === 'http' &&
      typeof scheme.scheme === 'string' &&
      scheme.scheme.toLowerCase() === 'bearer';
    return {
      name,
      bearer,
      label: bearer ? (scheme.bearerFormat === 'JWT' ? 'Bearer JWT' : 'Bearer token') : name,
      description: typeof scheme?.description === 'string' ? scheme.description : undefined,
      type: typeof scheme?.type === 'string' ? scheme.type : undefined,
      scheme: typeof scheme?.scheme === 'string' ? scheme.scheme : undefined,
      in: typeof scheme?.in === 'string' ? scheme.in : undefined,
      keyName: typeof scheme?.name === 'string' ? scheme.name : undefined,
    };
  });
  const schemesLabel = [...new Set(available.map(({ label }) => label))].join(' / ');
  const preferred = alternatives.find((option) => Object.keys(option).length > 0);
  return {
    label: required ? schemesLabel : `${schemesLabel} (optional)`,
    required,
    schemes: available,
    bearerScheme: available.find(
      ({ name, bearer }) => bearer && preferred && Object.hasOwn(preferred, name),
    )?.name,
  };
}

function readParameters(resolve: ReturnType<typeof localReferences>, ...lists: unknown[]) {
  const parameters = new Map<string, RequestParameter>();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const value of list) {
      const parameter = resolve(value);
      const location = locations.find((location) => location === parameter?.in);
      if (typeof parameter?.name !== 'string' || !location) continue;

      const { name, description } = parameter;
      const [contentType, content] = Object.entries(asObject(parameter.content) ?? {})[0] ?? [];
      const media = resolve(content);
      const schema = resolve(parameter.schema ?? media?.schema);
      const documented = resolve(
        Object.values(asObject(parameter.examples) ?? asObject(media?.examples) ?? {})[0],
      );
      const initial = [
        parameter.example,
        media?.example,
        documented?.dataValue,
        documented?.serializedValue,
        documented?.value,
        schema?.default,
        schema && schemaExample(schema, resolve),
      ].find((value) => value !== undefined);
      parameters.set(`${location}:${name}`, {
        name,
        location,
        type: schemaLabel(schema),
        required: location === 'path' || parameter.required === true,
        description: typeof description === 'string' ? description : undefined,
        schema,
        contentType,
        initial,
        hasDefault: schema?.default !== undefined,
        style: typeof parameter.style === 'string' ? parameter.style : undefined,
        explode: typeof parameter.explode === 'boolean' ? parameter.explode : undefined,
        allowReserved: parameter.allowReserved === true,
        source: parameter,
      });
    }
  }

  return [...parameters.values()];
}

export function readReference(documentSource: string, documentUrl: string): OpenApiReference {
  const spec = asObject(JSON.parse(documentSource));
  const info = asObject(spec?.info);
  const paths = asObject(spec?.paths);
  if (
    typeof spec?.openapi !== 'string' ||
    typeof info?.title !== 'string' ||
    (!paths &&
      (spec.paths !== undefined || (!asObject(spec.components) && !asObject(spec.webhooks))))
  ) {
    throw new Error('Expected an OpenAPI document');
  }

  const resolve = localReferences(spec);
  const tags = readTags(spec.tags);
  const components = asObject(spec.components);
  const schemes = asObject(components?.securitySchemes) ?? {};
  const servers = readServers(spec.servers);
  const links = readReferenceLinks(info, spec.externalDocs, documentUrl);
  const schemas = asObject(components?.schemas) ?? {};
  const groups = new Map<string, EndpointGroup['endpoints']>();
  const operations = new Map<string, OperationCandidate>();
  let firstOperation: OperationCandidate | undefined;
  let firstWithRequest: OperationCandidate | undefined;

  const pointerKey = (key: string) => key.replaceAll('~', '~0').replaceAll('/', '~1');

  function addPath(
    path: string,
    value: unknown,
    kind?: Endpoint['kind'],
    key?: string,
    ancestors = new Set<object>(),
  ): Endpoint[] {
    const pathItem = resolve(value);
    if (!pathItem || ancestors.has(pathItem)) return [];
    const lineage = new Set([...ancestors, pathItem]);
    const added: Endpoint[] = [];
    const standard = Object.entries(pathItem ?? {}).map(
      ([name, data]) => [methods.get(name), data, name] as const,
    );
    const additional = Object.entries(asObject(pathItem.additionalOperations) ?? {}).map(
      ([name, operation]) => [name, operation, `additionalOperations/${pointerKey(name)}`] as const,
    );
    for (const [method, value, pointer] of [...standard, ...additional]) {
      const entry = asObject(value);
      if (!method || !methodToken.test(method) || !entry) continue;

      const endpoint: Endpoint = { method, path, kind, key };
      const fragment = endpointFragment(endpoint);
      if (operations.has(fragment)) continue;

      const groupName =
        kind === 'webhook'
          ? 'Webhooks'
          : kind === 'callback'
            ? 'Callbacks'
            : endpointGroup(entry.tags);
      const group = groups.get(groupName) ?? [];
      const summary = typeof entry.summary === 'string' ? entry.summary : undefined;
      group.push({
        ...endpoint,
        summary,
        description: typeof entry.description === 'string' ? entry.description : undefined,
        operationId: typeof entry.operationId === 'string' ? entry.operationId : undefined,
      });
      groups.set(groupName, group);

      const candidate: OperationCandidate = {
        ...endpoint,
        group: groupName,
        data: entry,
        pathServers: pathItem?.servers,
        pathParameters: pathItem?.parameters,
        pathSource: pathItem,
        destinations: [],
        pointer: kind ? undefined : `#/paths/${pointerKey(path)}/${pointer}`,
      };
      operations.set(fragment, candidate);
      added.push(endpoint);
      if (!kind) {
        firstOperation ??= candidate;
        if (entry.requestBody) firstWithRequest ??= candidate;
      }
      for (const [name, callback] of Object.entries(asObject(entry.callbacks) ?? {})) {
        for (const [expression, destination] of Object.entries(resolve(callback) ?? {})) {
          candidate.destinations.push(
            ...addPath(expression, destination, 'callback', `${fragment}/${name}`, lineage),
          );
        }
      }
    }
    return added;
  }

  for (const [path, value] of Object.entries(paths ?? {})) addPath(path, value);
  for (const [name, value] of Object.entries(asObject(spec.webhooks) ?? {}))
    addPath(name, value, 'webhook');
  const initial = firstWithRequest ?? firstOperation ?? operations.values().next().value;
  const navigation = groupEndpoints(tags, groups);
  return {
    title: info.title,
    version: spec.openapi,
    apiVersion: typeof info.version === 'string' ? info.version : undefined,
    description: typeof info.description === 'string' ? info.description : undefined,
    summary: typeof info.summary === 'string' ? info.summary : undefined,
    links,
    servers,
    documentUrl,
    documentSource,
    document: spec,
    authentication: readAuthentication(spec.security, schemes, resolve),
    groups: navigation,
    endpointCount: operations.size,
    models: Object.keys(schemas),
    entries: [...operations.values()].map(({ method, path, kind, key, data }) => ({
      method,
      path,
      kind,
      key,
      summary: typeof data.summary === 'string' ? data.summary : undefined,
      description: typeof data.description === 'string' ? data.description : undefined,
      operationId: typeof data.operationId === 'string' ? data.operationId : undefined,
    })),
    linkTarget(link) {
      const match = [...operations.values()].find(
        ({ data, pointer }) =>
          (link.operationId && data.operationId === link.operationId) ||
          (link.operationRef && pointer === link.operationRef),
      );
      return match && endpointFragment(match);
    },
    modelAt(name) {
      if (Object.hasOwn(schemas, name)) return readModel(name, schemas[name], resolve);
    },
    tagAt(fragment) {
      const name = tagNameAt(fragment);
      if (name === undefined) return;
      const group = findEndpointGroup(navigation, name);
      if (group) return { group, trail: tagTrail(tags, name) };
    },
    operationAt(fragment, serverSelection) {
      const operationId = new URLSearchParams(fragment.slice(1)).get('operationId');
      const candidate =
        operations.get(fragment) ??
        (operationId
          ? [...operations.values()].find(({ data }) => data.operationId === operationId)
          : initial);
      if (!candidate) return;

      const { data, method, path, kind, key, group, pathServers, pathParameters } = candidate;
      const overrides = readServers(data.servers);
      const pathOverrides = readServers(pathServers);
      const availableServers = overrides.length
        ? overrides
        : pathOverrides.length
          ? pathOverrides
          : servers;
      const localServer = availableServers === servers ? undefined : availableServers[0];
      const selectedServer = servers[serverSelection.index] ?? servers[0];
      const server = localServer ?? selectedServer;
      const baseUrl = server
        ? resolveServerUrl(server, documentUrl, localServer ? undefined : serverSelection.variables)
        : new URL('/', documentUrl).href;
      const responses = Object.entries(asObject(data.responses) ?? {}).map(([status, value]) => {
        const item = resolve(value);
        return {
          status,
          description: typeof item?.description === 'string' ? item.description : undefined,
          success: isSuccess(status),
          body: readBody(item, resolve),
          contents: readContents(item, resolve),
          headers: Object.fromEntries(
            Object.entries(asObject(item?.headers) ?? {}).map(([name, header]) => [
              name,
              resolve(header) ?? header,
            ]),
          ),
          links: Object.entries(asObject(item?.links) ?? {}).map(([name, raw]) => {
            const link = resolve(raw);
            return {
              name,
              operationId: typeof link?.operationId === 'string' ? link.operationId : undefined,
              operationRef: typeof link?.operationRef === 'string' ? link.operationRef : undefined,
              description: typeof link?.description === 'string' ? link.description : undefined,
              parameters: asObject(link?.parameters),
              requestBody: link?.requestBody,
            };
          }),
          source: item,
        };
      });

      const requestBody = resolve(data.requestBody);
      return {
        method,
        path,
        kind,
        key,
        trail: tagTrail(tags, group),
        summary:
          typeof data.summary === 'string' && data.summary.trim()
            ? data.summary
            : `${method} ${path}`,
        description: typeof data.description === 'string' ? data.description : undefined,
        url: kind ? '' : baseUrl.replace(/\/+$/, '') + path,
        baseUrl,
        operationId: typeof data.operationId === 'string' ? data.operationId : undefined,
        source: data,
        pathSource: candidate.pathSource,
        servers: availableServers,
        serverSelection: localServer ? { index: 0, variables: {} } : serverSelection,
        destinations: candidate.destinations,
        badges: Array.isArray(data.tags)
          ? data.tags.flatMap((name) =>
              typeof name === 'string' && tags.get(name)?.kind === 'badge'
                ? [tags.get(name)?.label ?? name]
                : [],
            )
          : [],
        authentication: readAuthentication(data.security ?? spec.security, schemes, resolve),
        parameters: readParameters(resolve, pathParameters, data.parameters),
        request: readBody(data.requestBody, resolve),
        requestContents: readContents(data.requestBody, resolve),
        requestRequired: requestBody?.required === true,
        requestDescription:
          typeof requestBody?.description === 'string' ? requestBody.description : undefined,
        responses,
      };
    },
  };
}

export async function loadReference(signal?: AbortSignal): Promise<OpenApiReference> {
  const specUrl = import.meta.env.DEV
    ? 'http://localhost:3000/v1/openapi.json'
    : (new URLSearchParams(window.location.search).get('url') ??
      document.querySelector('meta[name="openapi-url"]')?.getAttribute('content'));

  if (!specUrl) throw new Error(`specUrl not defined!`);

  const response = await fetch(specUrl, { signal });

  if (!response.ok) {
    throw new Error(`OpenAPI document returned HTTP ${response.status}`);
  }

  return readReference(await response.text(), response.url);
}
