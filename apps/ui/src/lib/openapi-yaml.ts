class JsonNumber {
  readonly literal: string;

  constructor(literal: string) {
    this.literal = literal;
  }
}

function quoted(value: string) {
  return JSON.stringify(value).replace(
    /[\u007f-\u009f\u2028\u2029\ufeff\ufffe\uffff]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

function yamlValue(value: unknown, depth: number): string {
  if (value instanceof JsonNumber) return ` ${value.literal}`;
  if (typeof value === 'string') return ` ${quoted(value)}`;

  const indent = '  '.repeat(depth);
  if (Array.isArray(value) && value.length > 0) {
    return value.map((item) => `\n${indent}-${yamlValue(item, depth + 1)}`).join('');
  }
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const entries = Object.entries(value);
    if (entries.length > 0) {
      return entries
        .map(([key, item]) => {
          const name = quoted(key);
          const label = name.length > 1024 ? `? ${name}\n${indent}:` : `${name}:`;
          return `\n${indent}${label}${yamlValue(item, depth + 1)}`;
        })
        .join('');
    }
  }
  return ` ${JSON.stringify(value)}`;
}

export function openapiYaml(json: string): string {
  const document: unknown = JSON.parse(
    json,
    (_key, value: unknown, context?: { source: string }) =>
      typeof value === 'number' && context ? new JsonNumber(context.source) : value,
  );
  return `${yamlValue(document, 0).slice(1)}\n`;
}
