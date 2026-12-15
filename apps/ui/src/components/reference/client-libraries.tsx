import { CheckIcon, ChevronDownIcon, SearchIcon } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import {
  clientChoice,
  clientGroups,
  clients,
  isClientLanguage,
  type ClientLanguage,
} from '@/lib/client-snippets';

interface ClientProps {
  language: ClientLanguage;
  onChange: (language: ClientLanguage) => void;
}

export function ClientLibraries({ language, onChange }: ClientProps) {
  return (
    <section aria-label="Client Libraries" className="min-w-0 border">
      <h2 className="border-b bg-card px-3 py-2 text-sm font-medium">Client Libraries</h2>
      <div className="flex flex-wrap gap-1 border-b px-2 py-1.5">
        {Object.entries(clients).map(([key, client]) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === language}
            onClick={() => {
              if (isClientLanguage(key)) onChange(key);
            }}
            className="min-h-9 cursor-pointer border border-transparent px-2 text-xs text-muted-foreground hover:bg-muted focus-visible:outline-2 aria-pressed:border-border aria-pressed:bg-muted aria-pressed:text-foreground"
          >
            {client.label}
          </button>
        ))}
      </div>
      <div className="px-3 py-2">
        <ClientSelect language={language} onChange={onChange} />
      </div>
    </section>
  );
}

export function ClientSelect({ language, onChange }: ClientProps) {
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const current = clientChoice(language);
  const terms = query.toLowerCase().trim().split(/\s+/);
  const groups = clientGroups
    .map((group) => ({
      ...group,
      clients: group.clients.filter(({ id, library }) =>
        terms.every((term) =>
          (group.label + ' ' + library + ' ' + id).toLowerCase().includes(term),
        ),
      ),
    }))
    .filter((group) => group.clients.length > 0);
  const firstMatch = groups[0]?.clients[0];

  function choose(value: ClientLanguage) {
    onChange(value);
    popup.current?.hidePopover();
  }

  return (
    <>
      <button
        type="button"
        aria-label={'Client library: ' + current.label + ' · ' + current.library}
        popoverTarget={id}
        className="inline-flex min-h-8 min-w-0 max-w-full cursor-pointer items-center gap-1.5 border bg-background px-2 py-1 text-start font-mono text-xs hover:bg-muted focus-visible:outline-2"
      >
        <span className="truncate">
          {current.label} · {current.library}
        </span>
        <ChevronDownIcon aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
      </button>
      <div
        id={id}
        ref={popup}
        popover="auto"
        role="dialog"
        aria-label="Choose client library"
        className="client-library-popover overflow-hidden border bg-popover text-popover-foreground shadow-lg"
        onToggle={(event) => {
          if (event.newState === 'closed') setQuery('');
        }}
      >
        <label className="flex items-center gap-2 border-b px-3">
          <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            type="search"
            aria-label="Search client libraries"
            placeholder="Search client libraries…"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && firstMatch) {
                event.preventDefault();
                event.stopPropagation();
                choose(firstMatch.id);
              }
            }}
            className="min-h-10 w-full min-w-0 bg-transparent text-base outline-none sm:text-sm"
          />
        </label>
        <div className="reference-scrollbar max-h-[min(19rem,48dvh)] overflow-auto p-1">
          {groups.length === 0 && (
            <p role="status" className="px-2 py-3 text-sm text-muted-foreground">
              No matching clients.
            </p>
          )}
          {groups.map((group) => (
            <div key={group.target} role="group" aria-label={group.label}>
              <p className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">
                {group.label}
              </p>
              {group.clients.map((client) => (
                <button
                  key={client.id}
                  type="button"
                  aria-label={group.label + ' · ' + client.library}
                  aria-pressed={client.id === language}
                  onClick={() => choose(client.id)}
                  className="flex min-h-8 w-full cursor-pointer items-center gap-2 px-2 text-start text-sm hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:bg-muted"
                >
                  <span className="grid size-4 shrink-0 place-items-center text-primary">
                    {client.id === language && (
                      <CheckIcon aria-hidden="true" className="size-3.5" />
                    )}
                  </span>
                  {client.library}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
