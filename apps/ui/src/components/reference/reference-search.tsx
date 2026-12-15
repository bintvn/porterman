import {
  BracesIcon,
  SearchIcon,
  SquareTerminalIcon,
  TagIcon,
  TextAlignStartIcon,
  XIcon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { SchemaDisplayMethod } from '@/components/ui/schema-display';
import type { EndpointGroup } from '@/lib/openapi-navigation';
import { buildReferenceIndex, searchReference } from '@/lib/reference-search';

interface ReferenceSearchProps {
  groups: EndpointGroup[];
  models: string[];
  onSelect: (fragment: string) => void;
}

const resultIcons = {
  endpoint: SquareTerminalIcon,
  heading: TextAlignStartIcon,
  model: BracesIcon,
  tag: TagIcon,
};

export function ReferenceSearch({ groups, models, onSelect }: ReferenceSearchProps) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const index = useMemo(() => buildReferenceIndex(groups, models), [groups, models]);
  const results = useMemo(() => (open ? searchReference(index, query) : []), [index, open, query]);
  const active = results[highlighted];
  const activeId = active && `${id}-result-${highlighted}`;

  const openSearch = useCallback(() => {
    if (!dialog.current) return;
    if (!dialog.current.open) {
      setQuery('');
      setHighlighted(0);
      dialog.current.showModal();
      setOpen(true);
    }
    input.current?.focus();
  }, []);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        openSearch();
      }
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [openSearch]);

  useEffect(() => {
    if (open && activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [open, activeId, results]);

  function openResult(fragment: string) {
    dialog.current?.close();
    onSelect(fragment);
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (!results.length || event.nativeEvent.isComposing) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setHighlighted((value) => (value + step + results.length) % results.length);
    } else if (event.key === 'Enter' && active) {
      event.preventDefault();
      openResult(active.fragment);
    }
  }

  return (
    <>
      <div
        data-reference-search-trigger
        className="sticky top-0 z-10 mb-2 bg-background pt-1 pb-1 lg:-top-3 lg:pt-3"
      >
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={id}
          onClick={openSearch}
          className="flex min-h-9 w-full cursor-pointer items-center gap-2 border bg-card/60 px-2.5 text-start text-sm text-muted-foreground hover:bg-muted/40 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
          <span className="flex-1">Search</span>
          <kbd
            aria-hidden="true"
            className="hidden shrink-0 border px-1 font-mono text-[10px] sm:inline"
          >
            Ctrl K
          </kbd>
        </button>
      </div>
      {createPortal(
        <dialog
          id={id}
          ref={dialog}
          data-reference-search
          aria-label="Search reference"
          onClose={() => setOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current?.close();
          }}
          className="fixed inset-x-0 top-[12dvh] bottom-auto mx-auto my-0 w-[calc(100%-1.5rem)] max-w-xl overflow-hidden border bg-popover p-0 text-popover-foreground shadow-xl backdrop:bg-black/55"
        >
          <div className="flex max-h-[min(74dvh,35rem)] flex-col">
            <div className="flex shrink-0 items-center gap-2 border-b px-3.5 py-1.5">
              <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={input}
                role="combobox"
                aria-label="Search API reference"
                aria-autocomplete="list"
                aria-expanded={results.length > 0}
                aria-controls={`${id}-results`}
                aria-activedescendant={activeId}
                value={query}
                onChange={(event) => {
                  setQuery(event.currentTarget.value);
                  setHighlighted(0);
                }}
                onKeyDown={navigate}
                autoComplete="off"
                inputMode="search"
                placeholder="Search…"
                className="min-h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => dialog.current?.close()}
                className="grid size-9 shrink-0 cursor-pointer place-items-center text-muted-foreground hover:bg-muted/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
              >
                <XIcon aria-hidden="true" className="size-4" />
              </button>
            </div>

            <div
              id={`${id}-results`}
              role="listbox"
              aria-label="Search results"
              hidden={!results.length}
              className="reference-scrollbar min-h-0 overflow-y-auto overscroll-contain px-1.5 py-1.5"
            >
              {results.map((result, position) => {
                const Icon = resultIcons[result.kind];
                return (
                  <button
                    key={result.fragment}
                    id={`${id}-result-${position}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={position === highlighted}
                    onPointerMove={() => setHighlighted(position)}
                    onClick={() => openResult(result.fragment)}
                    className="flex w-full min-w-0 cursor-pointer items-start gap-2.5 px-2.5 py-2 text-start hover:bg-muted/45 aria-selected:bg-muted/60"
                  >
                    <Icon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-snug font-medium wrap-anywhere">
                        {result.title}
                      </span>
                      {result.kind === 'endpoint' ? (
                        <span className="mt-0.5 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-xs text-muted-foreground">
                          <SchemaDisplayMethod
                            method={result.method}
                            className="h-auto rounded-none border-0 bg-transparent p-0 text-xs"
                          />
                          <code className="min-w-0 wrap-anywhere">{result.path}</code>
                        </span>
                      ) : (
                        <span
                          className="mt-0.5 block truncate text-xs text-muted-foreground"
                          title={result.kind === 'tag' ? result.subtitle : undefined}
                        >
                          {result.subtitle}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {open && results.length === 0 && (
              <p role="status" className="px-4 py-5 text-sm text-muted-foreground">
                No results found.
              </p>
            )}
            {results.length > 0 && (
              <div className="hidden shrink-0 gap-4 border-t px-4 py-2 text-xs text-muted-foreground sm:flex">
                <span>
                  <kbd className="font-mono text-foreground">↑ ↓</kbd> Navigate
                </span>
                <span>
                  <kbd className="font-mono text-foreground">↵</kbd> Open
                </span>
              </div>
            )}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
