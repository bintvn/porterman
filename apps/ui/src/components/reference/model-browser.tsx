import { ChevronRightIcon } from 'lucide-react';
import { OpenApiSource } from '@/components/reference/openapi-source';
import { useEffect, useId, type Ref, type RefObject } from 'react';
import {
  SchemaDisplayBody,
  SchemaDisplayProperty,
  SchemaDocumentationDetails,
} from '@/components/ui/schema-display';
import type { ModelPreview } from '@/lib/openapi-body';
import { modelFragment, modelsFragment } from '@/lib/model-navigation';

interface ModelBrowserProps {
  names: string[];
  current?: ModelPreview;
  missing: boolean;
  headingRef: Ref<HTMLHeadingElement>;
  activeRef: RefObject<HTMLButtonElement | null>;
  onSelect: (fragment: string, focus?: boolean) => void;
}

export function ModelBrowser({
  names,
  current,
  missing,
  headingRef,
  activeRef,
  onSelect,
}: ModelBrowserProps) {
  const panelId = useId();
  const currentName = current?.name;
  useEffect(() => {
    if (currentName) activeRef.current?.scrollIntoView({ block: 'start' });
  }, [activeRef, currentName]);

  return (
    <article aria-labelledby="models-title" className="min-w-0">
      <h1
        id="models-title"
        ref={headingRef}
        tabIndex={-1}
        className="mb-3 scroll-mt-28 text-2xl font-semibold tracking-tight sm:text-[28px] lg:scroll-mt-20"
      >
        Models
      </h1>
      {(missing || !names.length) && (
        <p role="status" className="mb-3 text-sm text-muted-foreground">
          {missing ? 'Model not found.' : 'This document has no models.'}
        </p>
      )}
      {names.length > 0 && (
        <ul className="divide-y border-y">
          {names.map((name) => {
            const active = current?.name === name;
            return (
              <li key={name} className="min-w-0">
                <button
                  type="button"
                  ref={active ? activeRef : undefined}
                  aria-expanded={active}
                  aria-controls={active ? panelId : undefined}
                  onClick={() => onSelect(active ? modelsFragment : modelFragment(name), false)}
                  className="group/model flex min-h-10 w-full min-w-0 cursor-pointer scroll-mt-28 items-center gap-2 px-2.5 py-2 text-start font-mono text-sm wrap-anywhere hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-expanded:bg-card/65 lg:scroll-mt-20"
                >
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground group-aria-expanded/model:rotate-90"
                  />
                  <span className="min-w-0 flex-1 font-medium">{name}</span>
                  {active && <span className="text-xs text-muted-foreground">{current.type}</span>}
                </button>
                {active && (
                  <section id={panelId} aria-label={name} className="min-w-0 border-t">
                    {(current.description || current.documentation) && (
                      <div className="space-y-2 px-4 pt-3 pb-2 sm:px-6">
                        {current.description && (
                          <p className="max-w-prose text-sm leading-relaxed wrap-anywhere text-muted-foreground">
                            {current.description}
                          </p>
                        )}
                        {current.documentation && (
                          <SchemaDocumentationDetails documentation={current.documentation} />
                        )}
                      </div>
                    )}
                    {current.fields.length > 0 && (
                      <SchemaDisplayBody className="divide-y-0 pb-2">
                        {current.fields.map((field) => (
                          <SchemaDisplayProperty key={field.name} {...field} />
                        ))}
                      </SchemaDisplayBody>
                    )}
                    <OpenApiSource source={current.source} />
                  </section>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
