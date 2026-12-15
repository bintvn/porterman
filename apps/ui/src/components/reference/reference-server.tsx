import { ServerIcon } from 'lucide-react';
import { ReferenceText } from '@/components/reference/reference-text';
import { resolveServerUrl, type ApiServer, type ServerSelection } from '@/lib/openapi-servers';

interface ReferenceServerProps {
  servers: ApiServer[];
  documentUrl: string;
  selection: ServerSelection;
  onChange: (selection: ServerSelection) => void;
}

const fieldStyle =
  'min-h-9 w-full min-w-0 border bg-background px-2 font-mono text-base focus-visible:outline-2 focus-visible:outline-primary sm:text-xs';

export function ReferenceServer({
  servers,
  documentUrl,
  selection,
  onChange,
}: ReferenceServerProps) {
  const server = servers[selection.index];
  if (!server) return null;

  const url = resolveServerUrl(server, documentUrl, selection.variables);
  const showTemplate = server.url !== url && server.variables.length > 0;
  const hasControls = servers.length > 1 || server.variables.length > 0;

  return (
    <section aria-label="Server" className="min-w-0 border">
      <h2 className="flex items-center gap-2 border-b bg-card px-3 py-2 text-sm font-medium">
        <ServerIcon aria-hidden="true" className="size-4 text-muted-foreground" />
        Server
      </h2>
      {hasControls && (
        <div className="grid gap-2 border-b px-3 py-2.5">
          {servers.length > 1 && (
            <label className="grid gap-1 text-xs text-muted-foreground">
              Environment
              <select
                value={selection.index}
                onChange={(event) =>
                  onChange({ index: Number(event.currentTarget.value), variables: {} })
                }
                className={`${fieldStyle} cursor-pointer text-foreground`}
              >
                {servers.map(({ name, url }, index) => (
                  <option key={index} value={index}>
                    {name || url}
                  </option>
                ))}
              </select>
            </label>
          )}
          {showTemplate && (
            <code className="text-xs wrap-anywhere text-muted-foreground">{server.url}</code>
          )}
          {server.variables.map(({ name, defaultValue, options, description }) => {
            const value = Object.hasOwn(selection.variables, name)
              ? selection.variables[name]
              : defaultValue;
            function update(nextValue: string) {
              onChange({ ...selection, variables: { ...selection.variables, [name]: nextValue } });
            }
            return (
              <div key={name} className="grid gap-1">
                <label className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-2 text-xs">
                  <code className="wrap-anywhere text-muted-foreground">{name}</code>
                  {options.length > 0 ? (
                    <select
                      value={value}
                      onChange={(event) => update(event.currentTarget.value)}
                      className={`${fieldStyle} cursor-pointer`}
                    >
                      {options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={value}
                      onChange={(event) => update(event.currentTarget.value)}
                      className={fieldStyle}
                      spellCheck={false}
                    />
                  )}
                </label>
                {description && (
                  <p className="text-xs leading-relaxed wrap-anywhere text-muted-foreground">
                    <ReferenceText text={description} />
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="space-y-1.5 px-3 py-2.5">
        <output aria-label="Base URL" className="block font-mono text-xs wrap-anywhere">
          {url}
        </output>
        {server.description && (
          <p className="text-xs leading-relaxed wrap-anywhere whitespace-pre-line text-muted-foreground">
            <ReferenceText text={server.description} />
          </p>
        )}
      </div>
    </section>
  );
}
