import { useState } from 'react';
import { CodeBlock } from '@/components/ui/code-block';

function pointerValue(root: unknown, pointer: string): unknown {
  const path = pointer.trim().replace(/^#/, '');
  if (!path) return root;
  if (!path.startsWith('/')) return undefined;
  return path
    .slice(1)
    .split('/')
    .reduce<unknown>((node, part) => {
      const key = part.replaceAll('~1', '/').replaceAll('~0', '~');
      return node && typeof node === 'object' && Object.hasOwn(node, key)
        ? (node as Record<string, unknown>)[key]
        : undefined;
    }, root);
}

export function OpenApiSource({
  source,
  label = 'OpenAPI source',
  text,
}: {
  source: unknown;
  label?: string;
  text?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pointer, setPointer] = useState('');
  if (source === undefined) return null;
  const data = open ? pointerValue(source, pointer) : undefined;
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)} className="min-w-0 border-t">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium hover:bg-muted/40">
        {label}
      </summary>
      {open && (
        <>
          <label className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
            JSON Pointer
            <input
              value={pointer}
              onChange={(event) => setPointer(event.currentTarget.value)}
              placeholder="/components/schemas"
              className="min-w-24 flex-1 border bg-background px-2 py-1 font-mono text-foreground"
            />
          </label>
          <CodeBlock
            label={label}
            code={
              data === undefined
                ? 'Pointer not found.'
                : !pointer.trim() && text !== undefined
                  ? text
                  : JSON.stringify(data, null, 2)
            }
            language={
              data === undefined || (!pointer.trim() && text !== undefined) ? undefined : 'json'
            }
            className="max-h-96 border-t px-3 py-2"
          />
        </>
      )}
    </details>
  );
}
