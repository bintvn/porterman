import type { Ref } from 'react';
import { OpenApiSource } from '@/components/reference/openapi-source';
import { asObject } from '@/lib/openapi-body';
import { componentsFragment } from '@/lib/openapi-navigation';

function selectionAt(fragment: string) {
  try {
    return fragment
      .slice(componentsFragment.length + 1)
      .split('/')
      .map(decodeURIComponent);
  } catch {
    return [];
  }
}

export function ComponentBrowser({
  source,
  fragment,
  headingRef,
}: {
  source: unknown;
  fragment: string;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const components = asObject(source) ?? {};
  const [category, name] = selectionAt(fragment);
  const group =
    category && Object.hasOwn(components, category) ? asObject(components[category]) : undefined;
  const component = name && group && Object.hasOwn(group, name) ? group[name] : undefined;
  return (
    <article className="min-w-0">
      {category && (
        <a
          href={componentsFragment}
          className="mb-2 inline-block text-xs text-muted-foreground underline"
        >
          Components
        </a>
      )}
      <h1 ref={headingRef} tabIndex={-1} className="mb-3 text-2xl font-semibold wrap-anywhere">
        {component !== undefined ? name : category || 'Components'}
      </h1>
      {component !== undefined ? (
        <>
          <a
            href={componentsFragment + '/' + encodeURIComponent(category)}
            className="mb-2 inline-block font-mono text-xs underline"
          >
            {category}
          </a>
          <pre
            aria-label="Component definition"
            className="reference-scrollbar max-h-[65dvh] overflow-auto border p-3 font-mono text-xs"
          >
            {JSON.stringify(component, null, 2)}
          </pre>
        </>
      ) : group && !name ? (
        <ul className="divide-y border-y">
          {Object.keys(group).map((key) => (
            <li key={key}>
              <a
                className="block px-3 py-2 font-mono text-xs wrap-anywhere hover:bg-muted"
                href={
                  componentsFragment +
                  '/' +
                  encodeURIComponent(category) +
                  '/' +
                  encodeURIComponent(key)
                }
              >
                {key}
              </a>
            </li>
          ))}
        </ul>
      ) : category ? (
        <p className="text-sm text-muted-foreground">Component not found.</p>
      ) : (
        <>
          <ul className="divide-y border-y">
            {Object.entries(components).map(([key, entries]) => (
              <li key={key}>
                <a
                  href={componentsFragment + '/' + encodeURIComponent(key)}
                  className="flex items-center justify-between gap-2 px-3 py-2 font-mono text-xs hover:bg-muted"
                >
                  {key}
                  <span className="text-muted-foreground">
                    {Object.keys(asObject(entries) ?? {}).length}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <OpenApiSource source={source} />
        </>
      )}
    </article>
  );
}
