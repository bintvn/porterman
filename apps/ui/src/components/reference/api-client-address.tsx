import { ChevronDownIcon } from 'lucide-react';
import { useId } from 'react';
import { clientField } from '@/components/reference/api-request-editor';
import { ReferenceServer } from '@/components/reference/reference-server';
import { SchemaDisplayMethod } from '@/components/ui/schema-display';
import type { RequestDraft } from '@/lib/api-request';
import type { OperationPreview } from '@/lib/openapi-reference';
import type { ServerSelection } from '@/lib/openapi-servers';

interface ApiClientAddressProps {
  operation: OperationPreview;
  draft: RequestDraft;
  documentUrl: string;
  selection: ServerSelection;
  onServerSelect: (selection: ServerSelection) => void;
  onAddressChange: (address: string) => void;
}

export function ApiClientAddress({
  operation,
  draft,
  documentUrl,
  selection,
  onServerSelect,
  onAddressChange,
}: ApiClientAddressProps) {
  const serverPopover = useId();
  return (
    <div
      role="group"
      aria-label="Request address"
      className="order-first flex min-h-9 min-w-0 basis-[calc(100%-2.75rem)] items-center gap-1.5 border bg-background px-2 font-mono text-xs sm:order-none sm:flex-1"
    >
      <SchemaDisplayMethod method={operation.method} className="shrink-0 rounded-none" />
      {operation.kind ? (
        <input
          aria-label="Destination URL"
          value={draft.destination ?? ''}
          placeholder="Enter destination URL"
          onChange={(event) => onAddressChange(event.currentTarget.value)}
          className="min-h-8 min-w-0 flex-1 bg-transparent text-base focus-visible:outline-2 focus-visible:outline-primary sm:text-xs"
          spellCheck={false}
        />
      ) : (
        <>
          <button
            type="button"
            popoverTarget={serverPopover}
            title={draft.baseUrl}
            aria-label={draft.baseUrl ? 'Server: ' + draft.baseUrl : 'Select server'}
            className="flex min-h-7 min-w-0 max-w-[70%] cursor-pointer items-center gap-1 border border-transparent px-1.5 text-start hover:border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="truncate">{draft.baseUrl || 'Select server'}</span>
            <ChevronDownIcon aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
          </button>
          <div
            id={serverPopover}
            popover="auto"
            role="dialog"
            aria-label="Request server"
            className="api-server-popover reference-scrollbar space-y-3 overflow-auto border bg-popover p-3 font-sans text-popover-foreground shadow-lg"
          >
            {operation.servers.length > 0 && (
              <ReferenceServer
                servers={operation.servers}
                documentUrl={documentUrl}
                selection={selection}
                onChange={onServerSelect}
              />
            )}
            <label className="grid gap-1 text-xs text-muted-foreground">
              Server URL
              <input
                value={draft.baseUrl}
                placeholder="https://api.example.com/v1"
                onChange={(event) => onAddressChange(event.currentTarget.value)}
                className={clientField + ' text-foreground'}
                spellCheck={false}
              />
            </label>
            <button
              type="button"
              popoverTarget={serverPopover}
              popoverTargetAction="hide"
              className="ms-auto block min-h-8 cursor-pointer border px-3 text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
            >
              Done
            </button>
          </div>
          <span className="min-w-0 truncate text-muted-foreground" title={draft.path}>
            {draft.path}
          </span>
        </>
      )}
    </div>
  );
}
