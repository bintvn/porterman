import type { SchemaDocumentation, SchemaProperty } from '@/components/ui/schema-display';

type DocumentObject = Record<string, unknown>;
type ResolveObject = (value: unknown) => DocumentObject | undefined;

export interface BodyPreview {
  mediaType: string;
  fields: SchemaProperty[];
  description?: string;
  example?: string;
  model?: string;
  examples: { name: string; text: string; description?: string }[];
  schema?: DocumentObject;
  editorSchema?: DocumentObject;
  itemSchema?: boolean;
}

export interface ModelPreview {
  name: string;
  type: string;
  description?: string;
  documentation?: SchemaDocumentation;
  fields: SchemaProperty[];
  source: unknown;
}

export function asObject(value: unknown): DocumentObject | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as DocumentObject;
  }
}

function localPointer(reference: string): string[] | undefined {
  if (!reference.startsWith('#/')) return;
  try {
    return decodeURIComponent(reference.slice(2))
      .split('/')
      .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'));
  } catch {
    return undefined;
  }
}

function referencedModel(source: DocumentObject | undefined): string | undefined {
  const segments = typeof source?.$ref === 'string' ? localPointer(source.$ref) : undefined;
  if (segments?.length === 3 && segments[0] === 'components' && segments[1] === 'schemas') {
    return segments[2];
  }
}

export function localReferences(document: DocumentObject): ResolveObject {
  return (value) => {
    let object = asObject(value);
    if (typeof object?.$ref !== 'string') return object;
    const seen = new Set<string>();

    while (typeof object?.$ref === 'string') {
      const reference = object.$ref;
      const segments = localPointer(reference);
      if (!segments || seen.has(reference)) return;
      seen.add(reference);

      const target = segments.reduce<unknown>((parent, key) => {
        if (parent && typeof parent === 'object' && Object.hasOwn(parent, key)) {
          return (parent as DocumentObject)[key];
        }
      }, document);
      object = asObject(target);
    }

    return object;
  };
}

function schemaType(schema?: DocumentObject) {
  if (typeof schema?.type === 'string') return schema.type;
  if (Array.isArray(schema?.type))
    return schema.type.filter((type) => typeof type === 'string').join(' | ');
  if (schema?.properties) return 'object';
  if (schema?.items) return 'array';
  return 'any';
}

export function schemaLabel(schema?: DocumentObject): string {
  const type = schemaType(schema);
  return typeof schema?.format === 'string' ? `${type} · ${schema.format}` : type;
}

const compositions = [
  ['oneOf', 'Exactly one'],
  ['anyOf', 'At least one'],
  ['allOf', 'All of'],
] as const;

function schemaProperty(
  name: string,
  source: unknown,
  required: boolean,
  resolve: ResolveObject,
  ancestors: Set<DocumentObject>,
): SchemaProperty {
  const schema = resolve(source);
  const declaration = asObject(source);
  const annotations = { ...schema, ...declaration };
  const explicitExample =
    annotations.example !== undefined
      ? annotations.example
      : Array.isArray(annotations.examples)
        ? annotations.examples[0]
        : undefined;
  const metadata: SchemaDocumentation = {
    model: schema ? referencedModel(declaration) : undefined,
    enumValues: Array.isArray(annotations.enum)
      ? annotations.enum.map((value: unknown) => JSON.stringify(value))
      : undefined,
    example: JSON.stringify(explicitExample, null, 2),
    defaultValue: JSON.stringify(annotations.default, null, 2),
    constraints: Object.fromEntries(
      Object.entries(annotations).filter(([key]) =>
        [
          'const',
          'minimum',
          'maximum',
          'exclusiveMinimum',
          'exclusiveMaximum',
          'multipleOf',
          'minLength',
          'maxLength',
          'pattern',
          'minItems',
          'maxItems',
          'uniqueItems',
          'minProperties',
          'maxProperties',
          'readOnly',
          'writeOnly',
          'deprecated',
          'discriminator',
          'additionalProperties',
        ].includes(key),
      ),
    ),
  };
  const property: SchemaProperty = {
    name,
    type: source === false ? 'never' : schemaLabel(schema),
    required,
    description: typeof annotations.description === 'string' ? annotations.description : undefined,
    documentation:
      Object.keys(metadata.constraints ?? {}).length > 0 ||
      Object.entries(metadata).some(
        ([name, value]) => name !== 'constraints' && value !== undefined,
      )
        ? metadata
        : undefined,
  };
  if (!schema || ancestors.has(schema)) return property;

  ancestors.add(schema);
  const properties = asObject(schema.properties);
  if (properties && Object.keys(properties).length > 0) {
    const required = new Set(Array.isArray(schema.required) ? schema.required : []);
    property.properties = Object.entries(properties).map(([name, value]) =>
      schemaProperty(name, value, required.has(name), resolve, ancestors),
    );
  }
  if (asObject(schema.items)) {
    property.items = schemaProperty('item', schema.items, false, resolve, ancestors);
  }
  for (const [keyword, type] of compositions) {
    const alternatives = schema[keyword];
    if (!Array.isArray(alternatives) || !alternatives.length) continue;

    const choices = alternatives.map((choice, index) =>
      schemaProperty(`Option ${index + 1}`, choice, false, resolve, ancestors),
    );
    (property.properties ??= []).push({ name: keyword, type, properties: choices });
  }
  ancestors.delete(schema);
  return property;
}

export function readModel(name: string, source: unknown, resolve: ResolveObject): ModelPreview {
  const root = schemaProperty(name, source, false, resolve, new Set());
  return {
    name,
    type: root.type,
    description: root.description,
    documentation: root.documentation,
    source,
    fields:
      root.properties ??
      (root.items ? [{ ...root, description: undefined, documentation: undefined }] : []),
  };
}

const formatExamples = new Map([
  ['email', 'user@example.com'],
  ['password', 'example-password'],
  ['uuid', '550e8400-e29b-41d4-a716-446655440000'],
  ['date', '2026-01-01'],
  ['date-time', '2026-01-01T00:00:00Z'],
]);

export function schemaExample(schema: DocumentObject, resolve: ResolveObject, depth = 0): unknown {
  if (depth > 8) return undefined;
  const example = [
    schema.example,
    Array.isArray(schema.examples) ? schema.examples[0] : undefined,
    schema.const,
    schema.default,
    Array.isArray(schema.enum) ? schema.enum[0] : undefined,
  ].find((value) => value !== undefined);
  if (example !== undefined) return example;
  const type = schemaType(schema).split(' | ')[0];
  if (depth >= 3 && (type === 'object' || type === 'array')) return undefined;
  const alternative = resolve(Array.isArray(schema.oneOf) ? schema.oneOf[0] : undefined);
  if (alternative) return schemaExample(alternative, resolve, depth + 1);

  switch (type) {
    case 'object': {
      const entries = Object.entries(asObject(schema.properties) ?? {});
      return Object.fromEntries(
        entries.map(([name, value]) => {
          const field = resolve(value);
          return [name, field && schemaExample(field, resolve, depth + 1)];
        }),
      );
    }
    case 'array': {
      const item = resolve(schema.items);
      const value = item && schemaExample(item, resolve, depth + 1);
      return value === undefined ? [] : [value];
    }
    case 'string':
      return typeof schema.format === 'string'
        ? (formatExamples.get(schema.format) ?? 'string')
        : 'string';
    case 'integer':
    case 'number':
      return typeof schema.minimum === 'number' ? schema.minimum : 0;
    case 'boolean':
      return true;
    case 'null':
      return null;
  }
}

function isJson(mediaType: string) {
  return /[/+]json(?:\s*;|$)/i.test(mediaType);
}

export function readBody(payload: unknown, resolve: ResolveObject): BodyPreview | undefined {
  const contents = readContents(payload, resolve);
  return contents.find(({ mediaType }) => mediaType === 'application/json') ?? contents[0];
}

export function readContents(payload: unknown, resolve: ResolveObject): BodyPreview[] {
  return Object.entries(asObject(resolve(payload)?.content) ?? {}).map(([mediaType, value]) => {
    const media = resolve(value);
    const rawSchema = media?.schema ?? media?.itemSchema;
    const schema = resolve(rawSchema);
    const json = isJson(mediaType);
    const format = (input: unknown) =>
      typeof input === 'string' && !json ? input : JSON.stringify(input, null, 2);
    const examples = Object.entries(asObject(media?.examples) ?? {}).flatMap(([name, entry]) => {
      const example = resolve(entry);
      if (!example) return [];
      const text =
        typeof example.serializedValue === 'string'
          ? example.serializedValue
          : format(Object.hasOwn(example, 'dataValue') ? example.dataValue : example.value);
      return text === undefined
        ? []
        : [
            {
              name,
              text,
              description:
                typeof example.description === 'string' ? example.description : undefined,
            },
          ];
    });
    if (media && Object.hasOwn(media, 'example'))
      examples.unshift({ name: 'Example', text: format(media.example), description: undefined });
    const sample = schema && schemaExample(schema, resolve);
    if (examples.length === 0 && sample !== undefined) {
      const text =
        mediaType === 'text/event-stream'
          ? `data: ${JSON.stringify(sample)}\n\n`
          : mediaType === 'application/jsonl'
            ? `${JSON.stringify(sample)}\n`
            : format(sample);
      examples.push({ name: 'Schema example', text, description: undefined });
    }
    const root =
      rawSchema !== undefined
        ? schemaProperty(media?.itemSchema ? 'item' : 'body', rawSchema, false, resolve, new Set())
        : undefined;
    return {
      mediaType,
      fields: root?.properties ?? (root ? [root] : []),
      description: root?.properties ? root.description : undefined,
      example: examples[0]?.text,
      examples,
      schema,
      editorSchema: schema && resolveEditorSchema(schema, resolve, new Set()),
      itemSchema: media?.itemSchema !== undefined,
      model: root?.documentation?.model,
    };
  });
}

function resolveEditorSchema(
  schema: DocumentObject,
  resolve: ResolveObject,
  ancestors: Set<DocumentObject>,
): DocumentObject {
  if (ancestors.has(schema)) return schema;
  const next = new Set(ancestors).add(schema);
  const properties = asObject(schema.properties);
  const items = resolve(schema.items);
  return {
    ...schema,
    ...(items ? { items: resolveEditorSchema(items, resolve, next) } : {}),
    ...(properties
      ? {
          properties: Object.fromEntries(
            Object.entries(properties).map(([name, value]) => {
              const field = resolve(value);
              return [name, field ? resolveEditorSchema(field, resolve, next) : value];
            }),
          ),
        }
      : {}),
  };
}
