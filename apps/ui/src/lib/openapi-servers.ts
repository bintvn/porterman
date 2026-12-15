import { asObject } from '@/lib/openapi-body';

export interface ServerVariable {
  name: string;
  defaultValue: string;
  description?: string;
  options: string[];
}

export interface ApiServer {
  url: string;
  name?: string;
  description?: string;
  variables: ServerVariable[];
}

export interface ServerSelection {
  index: number;
  variables: Record<string, string>;
}

export function readServers(source: unknown): ApiServer[] {
  if (!Array.isArray(source)) return [];

  return source.flatMap((entry) => {
    const server = asObject(entry);
    if (typeof server?.url !== 'string' || !server.url.trim()) return [];

    const url = server.url.trim();
    const definitions = asObject(server.variables);
    const names = new Set([...url.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]));
    const variables = [...names].flatMap((name) => {
      const variable = asObject(definitions?.[name]);
      if (typeof variable?.default !== 'string') return [];

      return [
        {
          name,
          defaultValue: variable.default,
          description: typeof variable.description === 'string' ? variable.description : undefined,
          options: Array.isArray(variable.enum)
            ? [
                ...new Set([
                  ...variable.enum.filter((option) => typeof option === 'string'),
                  variable.default,
                ]),
              ]
            : [],
        },
      ];
    });

    return [
      {
        url,
        name: typeof server.name === 'string' ? server.name : undefined,
        description: typeof server.description === 'string' ? server.description : undefined,
        variables,
      },
    ];
  });
}

export function resolveServerUrl(
  server: ApiServer,
  documentUrl: string,
  values: Record<string, string> = {},
): string {
  const variables = new Map(server.variables.map(({ name, defaultValue }) => [name, defaultValue]));
  const url = server.url.replace(/\{([^{}]+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(values, name) ? values[name] : (variables.get(name) ?? placeholder),
  );

  if (/\{[^{}]+\}/.test(url)) return url;

  try {
    const resolved = new URL(url, documentUrl);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') return resolved.href;
  } catch {
    // An unfinished server variable can make the URL temporarily invalid.
  }
  return url;
}
