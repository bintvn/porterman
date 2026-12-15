import { ChevronRightIcon, MenuIcon, WebhookIcon } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ReferenceSearch } from '@/components/reference/reference-search';
import { SchemaDisplayMethod } from '@/components/ui/schema-display';
import { modelFragment } from '@/lib/model-navigation';
import type { EndpointGroup } from '@/lib/openapi-navigation';
import {
  endpointFragment,
  introductionFragment,
  type OperationPreview,
  type TagPreview,
} from '@/lib/openapi-reference';

type LinkSelection = (event: MouseEvent<HTMLAnchorElement>, fragment: string) => void;

const linkStyle =
  'flex min-w-0 items-center gap-2 px-2 py-2 text-sm leading-snug text-muted-foreground hover:bg-muted/40 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-[current=location]:bg-muted/60 aria-[current=location]:font-medium aria-[current=location]:text-foreground';

interface GroupListProps {
  groups: EndpointGroup[];
  activeTags: Set<string>;
  activeLink?: string;
  activeTag?: string;
  onSelect: LinkSelection;
}

function GroupList({ groups, activeTags, activeLink, activeTag, onSelect }: GroupListProps) {
  return groups.map((group) => (
    <details
      key={group.name}
      open={activeTags.has(group.name)}
      className="[&[open]>summary>svg]:rotate-90"
    >
      <summary
        aria-current={group.name === activeTag ? 'location' : undefined}
        className="flex min-w-0 cursor-pointer list-none items-center gap-2 px-2 py-2 text-sm font-medium wrap-anywhere text-muted-foreground hover:bg-muted/40 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-[current=location]:bg-muted/60 aria-[current=location]:text-foreground [&::-webkit-details-marker]:hidden"
      >
        <ChevronRightIcon aria-hidden="true" className="size-3.5 shrink-0" />
        {group.label}
      </summary>
      <div className="ms-2 border-s ps-1.5">
        {group.children.length > 0 && (
          <GroupList
            groups={group.children}
            activeTags={activeTags}
            activeLink={activeLink}
            activeTag={activeTag}
            onSelect={onSelect}
          />
        )}
        {group.endpoints.length > 0 && (
          <ul>
            {group.endpoints.map((endpoint) => {
              const { kind, method, path, summary } = endpoint;
              const fragment = endpointFragment(endpoint);
              return (
                <li key={fragment}>
                  <a
                    href={fragment}
                    title={`${method} ${path}`}
                    aria-current={fragment === activeLink ? 'location' : undefined}
                    onClick={(event) => onSelect(event, fragment)}
                    className={linkStyle}
                  >
                    <span className="min-w-0 flex-1 text-[13px] wrap-anywhere">
                      {summary || path}
                    </span>
                    <SchemaDisplayMethod
                      method={method}
                      className="h-4.5 min-w-9 rounded-none px-1 text-[9px]"
                    >
                      {kind === 'webhook' && (
                        <>
                          <WebhookIcon aria-hidden="true" />
                          <span className="sr-only">Webhook </span>
                        </>
                      )}
                      {method}
                    </SchemaDisplayMethod>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  ));
}

interface EndpointIndexProps {
  groups: EndpointGroup[];
  count: number;
  current?: OperationPreview;
  tag?: TagPreview;
  models: string[];
  modelsView: boolean;
  currentModel?: string;
  introduction: boolean;
  onSelect: (fragment: string) => void;
  onTest: () => void;
}

export function EndpointIndex({
  groups,
  count,
  current,
  tag,
  models,
  modelsView,
  currentModel,
  introduction,
  onSelect,
  onTest,
}: EndpointIndexProps) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const activeTag = tag?.group.name;
  const activeTags = new Set((current?.trail ?? tag?.trail)?.map(({ name }) => name));

  useEffect(() => {
    const nav = navRef.current;
    if (!nav?.clientHeight || (currentModel === undefined && activeTag === undefined)) return;

    const link = nav.querySelector('[aria-current="location"]');
    if (!link) return;

    const bounds = nav.getBoundingClientRect();
    const selected = link.getBoundingClientRect();
    const searchHeight =
      nav.querySelector<HTMLElement>('[data-reference-search-trigger]')?.offsetHeight ?? 0;
    if (selected.bottom > bounds.bottom || selected.top < bounds.top + searchHeight) {
      nav.scrollTop += selected.top - bounds.top - bounds.height / 2;
    }
  }, [activeTag, currentModel, open]);

  function choose(fragment: string) {
    setOpen(false);
    onSelect(fragment);
  }

  function select(event: MouseEvent<HTMLAnchorElement>, fragment: string) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;

    event.preventDefault();
    choose(fragment);
  }

  return (
    <aside className="sticky top-14 z-10 min-w-0 border-b bg-background lg:z-auto lg:flex lg:h-[calc(100dvh-3.5rem)] lg:flex-col lg:self-start lg:border-e lg:border-b-0 lg:bg-card/20">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="reference-navigation"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 px-4 text-start text-sm font-medium hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:hidden"
      >
        <MenuIcon className="size-4" aria-hidden="true" />
        Endpoints
        <span className="font-mono text-xs text-muted-foreground">{count}</span>
      </button>

      <div
        id="reference-navigation"
        className={`min-h-0 max-h-[min(52dvh,28rem)] flex-col lg:flex lg:max-h-none lg:flex-1 ${open ? 'flex' : 'hidden'}`}
      >
        <nav
          ref={navRef}
          aria-label="API reference"
          className="reference-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3 lg:pt-3"
        >
          <ReferenceSearch groups={groups} models={models} onSelect={choose} />
          <a
            href={introductionFragment}
            aria-current={introduction ? 'location' : undefined}
            onClick={(event) => select(event, introductionFragment)}
            className={linkStyle}
          >
            Introduction
          </a>
          <GroupList
            groups={groups}
            activeTags={activeTags}
            activeLink={current && endpointFragment(current)}
            activeTag={activeTag}
            onSelect={select}
          />
          {models.length > 0 && (
            <details open={modelsView} className="[&[open]>summary>svg]:rotate-90">
              <summary className="sticky top-11 z-[5] flex min-w-0 cursor-pointer list-none items-center gap-2 bg-background px-2 py-2 text-sm font-medium text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:top-12 [&::-webkit-details-marker]:hidden">
                <ChevronRightIcon aria-hidden="true" className="size-3.5 shrink-0" />
                Models
              </summary>
              <ul className="ms-2 border-s ps-1.5">
                {models.map((name) => {
                  const fragment = modelFragment(name);
                  return (
                    <li key={name}>
                      <a
                        href={fragment}
                        aria-current={name === currentModel ? 'location' : undefined}
                        onClick={(event) => select(event, fragment)}
                        className={linkStyle}
                      >
                        <span className="min-w-0 text-[13px] wrap-anywhere">{name}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
          <a
            href="#components"
            onClick={(event) => select(event, '#components')}
            className={linkStyle}
          >
            Components
          </a>
        </nav>
        <footer className="shrink-0 border-t">
          {count > 0 && (
            <button
              type="button"
              onClick={onTest}
              className="block min-h-9 w-full cursor-pointer border-b px-4 text-start text-xs font-medium hover:bg-muted"
            >
              Open API Client
            </button>
          )}
          <a
            href="https://porterman.bintvn.com"
            target="_blank"
            rel="noopener noreferrer"
            className="group block px-4 py-3 text-xs text-muted-foreground hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            Powered by{' '}
            <span className="relative inline-block font-medium">
              <span className="bg-gradient-to-r from-blue-600 via-purple-500 to-pink-500 bg-clip-text text-transparent transition-opacity duration-300 group-hover:opacity-0">
                Porterman
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-pink-500 via-amber-500 to-yellow-500 bg-clip-text text-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              >
                Porterman
              </span>
            </span>{' '}
            <span className="text-[10px] text-muted-foreground">v{APP_VERSION}</span>
          </a>
        </footer>
      </div>
    </aside>
  );
}
