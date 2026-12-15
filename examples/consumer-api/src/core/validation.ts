import { ValidationError } from '../errors.ts';
import type { MinahasaRequest, OpenapiOperation } from 'minahasa';
import { components } from '../openapi-components.ts';

type Reference = { $ref: string };
type InputSchema = {
  type?: string | readonly string[];
  discriminator?: {
    propertyName: string;
    mapping?: Record<string, string>;
    defaultMapping?: string;
  };
  const?: unknown;
  enum?: readonly unknown[];
  oneOf?: readonly (InputSchema | Reference)[];
  required?: readonly string[];
  properties?: Record<string, InputSchema | Reference>;
  items?: InputSchema | Reference;
  minItems?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: string;
  minimum?: number;
  maximum?: number;
};

type Parameter = {
  name: string;
  in: string;
  required?: boolean;
  schema?: InputSchema | Reference;
  content?: Record<string, { schema?: InputSchema | Reference }>;
};

export function resolveReference<T>(entry: T | Reference | undefined): T | undefined {
  if (!entry || typeof entry !== 'object' || !('$ref' in entry)) return entry;
  const ref = entry.$ref;
  if (typeof ref !== 'string' || !ref.startsWith('#/components/')) {
    throw new Error(`Unsupported local OpenAPI reference ${String(ref)}`);
  }
  const value = ref
    .slice('#/components/'.length)
    .split('/')
    .map((key) => key.replaceAll('~1', '/').replaceAll('~0', '~'))
    .reduce<unknown>((object, key) => {
      if (object && typeof object === 'object' && Object.hasOwn(object, key)) {
        return (object as Record<string, unknown>)[key];
      }
      return undefined;
    }, components);
  if (value === undefined) throw new Error(`Unresolved OpenAPI reference ${ref}`);
  return value as T;
}

function isDateTime(value: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  return new Date(Date.UTC(year + 400, month - 1, day)).getUTCDate() === day;
}

function validate(
  entry: InputSchema | Reference | undefined,
  value: unknown,
  path: string,
): string[] {
  const schema = resolveReference<InputSchema>(entry);
  if (!schema) return [];
  if (schema.discriminator?.defaultMapping) {
    const record = value as Record<string, unknown> | null | undefined;
    const key = record?.[schema.discriminator.propertyName];
    const mapping = schema.discriminator.mapping;
    const ref =
      typeof key === 'string' && mapping && Object.hasOwn(mapping, key)
        ? mapping[key]
        : schema.discriminator.defaultMapping;
    return validate(ref ? { $ref: ref } : undefined, value, path);
  }
  if (schema.oneOf) {
    return schema.oneOf.some((item) => validate(item, value, path).length === 0)
      ? []
      : [`${path} does not match an allowed schema`];
  }

  const errors: string[] = [];
  const types = typeof schema.type === 'string' ? [schema.type] : (schema.type ?? []);
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  if (
    types.length &&
    !types.includes(type) &&
    !(types.includes('integer') && Number.isInteger(value))
  ) {
    return [`${path} must be ${types.join(' or ')}`];
  }
  if (schema.const !== undefined && value !== schema.const)
    errors.push(`${path} must equal ${schema.const}`);
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path} is not an allowed value`);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    for (const key of schema.required ?? []) {
      if (record[key] === undefined) errors.push(`${path}.${key} is required`);
    }
    for (const [key, property] of Object.entries(schema.properties ?? {})) {
      if (record[key] !== undefined)
        errors.push(...validate(property, record[key], `${path}.${key}`));
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems)
      errors.push(`${path} has too few items`);
    value.forEach((item, index) =>
      errors.push(...validate(schema.items, item, `${path}[${index}]`)),
    );
  }
  if (typeof value === 'string') {
    if (
      (schema.minLength !== undefined && value.length < schema.minLength) ||
      (schema.maxLength !== undefined && value.length > schema.maxLength)
    ) {
      errors.push(`${path} has invalid length`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value))
      errors.push(`${path} has invalid format`);
    if (schema.format === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      errors.push(`${path} must be an email`);
    if (
      schema.format === 'uuid' &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    ) {
      errors.push(`${path} must be a UUID`);
    }
    if (schema.format === 'uri' && !URL.canParse(value)) errors.push(`${path} must be a URI`);
  }
  if (
    typeof value === 'number' &&
    (!Number.isFinite(value) ||
      (types.includes('integer') && !Number.isInteger(value)) ||
      (schema.minimum !== undefined && value < schema.minimum) ||
      (schema.maximum !== undefined && value > schema.maximum))
  )
    errors.push(`${path} is out of range`);
  return errors;
}

async function readBody(request: MinahasaRequest): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 1024 * 1024) {
      request.resume();
      throw new ValidationError('Request body too large');
    }
    chunks.push(buffer);
  }
  if (!size) return undefined;
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new ValidationError('Invalid JSON');
  }
}

export function prepareValidation(operation: OpenapiOperation) {
  const parameters = (operation.parameters ?? []).map((entry) =>
    resolveReference<Parameter>(entry as Parameter | Reference),
  );
  const bodySpec = resolveReference<{ required?: boolean; content?: Parameter['content'] }>(
    operation.requestBody as
      { required?: boolean; content?: Parameter['content'] } | Reference | undefined,
  );
  return async (request: MinahasaRequest) => {
    const params = request.params;
    const searchParams = new URL(request.url ?? '/', 'http://localhost').searchParams;
    const query: Record<string, string> = Object.fromEntries(searchParams);
    for (const parameter of parameters) {
      if (!parameter) continue;
      if (parameter.in === 'querystring') {
        const schema = resolveReference<InputSchema>(
          parameter.content?.['application/x-www-form-urlencoded']?.schema,
        );
        const input: Record<string, unknown> = { ...query };
        for (const [name, entry] of Object.entries(schema?.properties ?? {})) {
          const value = query[name];
          const type = resolveReference<InputSchema>(entry)?.type;
          if (value !== undefined && (type === 'integer' || type === 'number'))
            input[name] = Number(value);
        }
        const errors = validate(schema, input, 'query');
        for (const key of ['from', 'to']) {
          const value = query[key];
          if (value === undefined) continue;
          if (!isDateTime(value)) errors.push(key + ' must be a date-time');
          else query[key] = new Date(value).toISOString();
        }
        if (errors.length) throw new ValidationError(errors.join('; '));
        continue;
      }
      const input = (parameter.in === 'path' ? params : query)[parameter.name];
      if (input === undefined) {
        if (parameter.required) throw new ValidationError(`${parameter.name} is required`);
        continue;
      }
      const schema = resolveReference<InputSchema>(parameter.schema);
      const value = schema?.type === 'integer' || schema?.type === 'number' ? Number(input) : input;
      const errors = validate(schema, value, parameter.name);
      if (errors.length) throw new ValidationError(errors.join('; '));
    }
    const body = await readBody(request);
    if (bodySpec?.required && body === undefined)
      throw new ValidationError('Request body is required');
    if (body !== undefined && bodySpec) {
      const errors = validate(bodySpec.content?.['application/json']?.schema, body, 'body');
      if (errors.length) throw new ValidationError(errors.join('; '));
    }
    return { params, query, body: body || {} };
  };
}
