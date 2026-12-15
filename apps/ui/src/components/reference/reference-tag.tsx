import { ChevronRightIcon, TagIcon } from 'lucide-react';
import type { MouseEvent, Ref } from 'react';
import { SchemaDisplayMethod } from '@/components/ui/schema-display';
import { tagFragment } from '@/lib/openapi-navigation';
import { endpointFragment, type TagPreview } from '@/lib/openapi-reference';

interface ReferenceTagProps {
  tag?: TagPreview;
  headingRef: Ref<HTMLHeadingElement>;
  onSelect: (fragment: string) => void;
}

const rowStyle =
  'flex min-h-10 min-w-0 items-center gap-2.5 px-2.5 py-2 text-sm wrap-anywhere hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary';

export function ReferenceTag({ tag, headingRef, onSelect }: ReferenceTagProps) {
  const group = tag?.group;
  const parents = tag?.trail.slice(0, -1) ?? [];

  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;

    event.preventDefault();
    onSelect(event.currentTarget.hash);
  }

  return (
    <article aria-labelledby="tag-title" className="min-w-0">
      {parents.length > 0 && (
        <ol
          aria-label="Parent tags"
          className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          {parents.map(({ name, label }) => (
            <li key={name} className="flex min-w-0 items-center gap-1.5 wrap-anywhere">
              <a href={tagFragment(name)} onClick={follow} className="hover:underline">
                {label}
              </a>
              <ChevronRightIcon aria-hidden="true" className="size-3 shrink-0" />
            </li>
          ))}
        </ol>
      )}
      <h1
        id="tag-title"
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-28 text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-[28px] lg:scroll-mt-20"
      >
        {group?.label ?? 'Tag not found'}
      </h1>
      {group?.description && (
        <p className="mt-2 max-w-prose text-sm leading-relaxed wrap-anywhere text-muted-foreground">
          {group.description}
        </p>
      )}
      {group && group.children.length > 0 && (
        <section aria-label="Subtags" className="mt-5">
          <h2 className="mb-2 text-sm font-semibold">Subtags</h2>
          <ul className="divide-y border-y">
            {group.children.map(({ name, label }) => (
              <li key={name}>
                <a href={tagFragment(name)} onClick={follow} className={rowStyle}>
                  <TagIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {group && group.endpoints.length > 0 && (
        <section aria-label="Endpoints" className="mt-5">
          <h2 className="mb-2 text-sm font-semibold">Endpoints</h2>
          <ul className="divide-y border-y">
            {group.endpoints.map((endpoint) => {
              const fragment = endpointFragment(endpoint);
              return (
                <li key={fragment}>
                  <a href={fragment} onClick={follow} className={rowStyle}>
                    <SchemaDisplayMethod method={endpoint.method} className="rounded-none" />
                    <span className="min-w-0">
                      {endpoint.summary && <span className="block">{endpoint.summary}</span>}
                      <code className="text-xs text-muted-foreground">{endpoint.path}</code>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {group && group.children.length === 0 && group.endpoints.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">This tag has no endpoints.</p>
      )}
    </article>
  );
}
