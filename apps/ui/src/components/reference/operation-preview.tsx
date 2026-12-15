import { ChevronRightIcon, PlayIcon } from 'lucide-react';
import type { Ref } from 'react';
import { OperationExamples } from '@/components/reference/operation-examples';
import { OpenApiSource } from '@/components/reference/openapi-source';
import { ReferenceText } from '@/components/reference/reference-text';
import type { ClientLanguage } from '@/lib/client-snippets';
import {
  SchemaDisplay,
  SchemaDisplayBody,
  SchemaDisplayContent,
  SchemaDisplayHeader,
  SchemaDisplayMethod,
  SchemaDisplayParameters,
  SchemaDisplayPath,
  SchemaDisplayProperty,
  SchemaModelLink,
} from '@/components/ui/schema-display';
import type { BodyPreview } from '@/lib/openapi-body';
import {
  endpointFragment,
  type OperationPreview as Operation,
  type ResponsePreview,
  type OperationLink,
} from '@/lib/openapi-reference';

function BodyFields({ body, defaultOpen }: { body: BodyPreview; defaultOpen?: boolean }) {
  return (
    <>
      {(body.model || body.description) && (
        <div className="space-y-1 px-3 py-2">
          {body.model && <SchemaModelLink name={body.model} />}
          {body.description && (
            <p className="text-sm leading-relaxed wrap-anywhere text-muted-foreground">
              <ReferenceText text={body.description} />
            </p>
          )}
        </div>
      )}
      {body.fields.map((field) => (
        <SchemaDisplayProperty key={field.name} {...field} defaultOpen={defaultOpen} />
      ))}
    </>
  );
}

function ResponseSchemas({
  responses,
  onFollow,
}: {
  responses: ResponsePreview[];
  onFollow: (link: OperationLink) => void;
}) {
  return (
    <section aria-label="Responses" className="min-w-0">
      <h2 className="border-b px-3 py-2.5 text-sm font-semibold">Responses</h2>
      <div className="divide-y">
        {responses.map(({ status, success, description, contents, headers, links, source }) => {
          const label = (
            <>
              <span
                className={
                  success
                    ? 'font-mono text-xs text-success-foreground'
                    : 'font-mono text-xs text-foreground'
                }
              >
                {status}
              </span>
              {description && (
                <span className="min-w-0 wrap-anywhere text-muted-foreground">{description}</span>
              )}
            </>
          );
          if (!contents.length && !Object.keys(headers).length && !links.length && !source) {
            return (
              <div
                key={status}
                className="flex min-h-10 items-baseline gap-2 ps-8 pe-3 py-2 text-sm"
              >
                {label}
              </div>
            );
          }

          return (
            <details key={status} className="group/response">
              <summary className="flex min-h-10 cursor-pointer list-none items-start gap-2 px-3 py-2 text-sm hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                <ChevronRightIcon
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0 text-muted-foreground group-open/response:rotate-90"
                />
                {label}
              </summary>
              {contents.map((content) => (
                <SchemaDisplayBody key={content.mediaType} className="border-t">
                  <p className="px-3 py-2 font-mono text-xs text-muted-foreground">
                    {content.mediaType}
                    {content.itemSchema ? ' · itemSchema' : ''}
                  </p>
                  <BodyFields body={content} defaultOpen={false} />
                </SchemaDisplayBody>
              ))}
              {Object.keys(headers).length > 0 && (
                <OpenApiSource source={headers} label="Response headers" />
              )}
              {links.length > 0 && (
                <ul className="divide-y border-t">
                  {links.map((link) => (
                    <li key={link.name} className="px-3 py-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onFollow(link)}
                        className="cursor-pointer font-medium underline"
                      >
                        {link.name}
                      </button>
                      {link.description && (
                        <p className="mt-1 text-muted-foreground">{link.description}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <OpenApiSource source={source} label="Response source" />
            </details>
          );
        })}
      </div>
    </section>
  );
}

interface OperationPreviewProps {
  operation: Operation;
  headingRef: Ref<HTMLHeadingElement>;
  bearerToken?: string;
  language: ClientLanguage;
  onLanguageChange: (language: ClientLanguage) => void;
  onTest: (fragment: string) => void;
  onFollow: (link: OperationLink) => void;
}

export function OperationPreview({
  operation,
  headingRef,
  bearerToken,
  language,
  onLanguageChange,
  onTest,
  onFollow,
}: OperationPreviewProps) {
  return (
    <article aria-labelledby="operation-title" className="min-w-0">
      {operation.trail.length > 0 && (
        <ol
          aria-label="Endpoint group"
          className="mb-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground"
        >
          {operation.trail.map(({ name, label }, index) => (
            <li key={name} className="flex items-center gap-1.5 wrap-anywhere">
              {index > 0 && <ChevronRightIcon aria-hidden="true" className="size-3 shrink-0" />}
              {label}
            </li>
          ))}
        </ol>
      )}
      <SchemaDisplay
        method={operation.method}
        path={operation.path}
        description={operation.description}
        parameters={operation.parameters.map(
          ({ name, type, required, description, location, source, schema }) => ({
            name,
            type,
            required,
            description,
            location,
            details: schema ? { ...source, resolvedSchema: schema } : source,
          }),
        )}
        className="grid gap-4 overflow-visible rounded-none border-0 bg-transparent min-[1120px]:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] min-[1120px]:grid-rows-[auto_1fr] min-[1120px]:gap-x-6"
      >
        <header className="min-w-0">
          <h1
            id="operation-title"
            ref={headingRef}
            tabIndex={-1}
            className="scroll-mt-28 text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-[28px] lg:scroll-mt-20"
          >
            {operation.summary}
          </h1>
          <SchemaDisplayHeader className="mt-2.5 gap-2 border bg-card/50 px-2.5 py-1.5">
            <SchemaDisplayMethod className="min-w-10 rounded-none px-1.5 text-[11px]" />
            <SchemaDisplayPath className="text-xs font-medium sm:text-sm" />
            <button
              type="button"
              onClick={() => onTest(endpointFragment(operation))}
              className="ms-auto inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 border bg-primary px-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/85 focus-visible:outline-2"
            >
              <PlayIcon className="size-3" aria-hidden="true" /> Test
            </button>
          </SchemaDisplayHeader>
          {(operation.badges.length > 0 || operation.kind) && (
            <p className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
              {operation.kind && <span className="capitalize">{operation.kind}</span>}
              {operation.badges.map((badge) => (
                <span key={badge} className="border px-1">
                  {badge}
                </span>
              ))}
            </p>
          )}
          {operation.description && (
            <p className="mt-4 max-w-prose text-sm leading-relaxed wrap-anywhere">
              <ReferenceText text={operation.description} />
            </p>
          )}
        </header>

        <div className="min-w-0 min-[1120px]:col-start-2 min-[1120px]:row-span-2 min-[1120px]:row-start-1">
          <OperationExamples
            operation={operation}
            bearerToken={bearerToken}
            language={language}
            onLanguageChange={onLanguageChange}
          />
        </div>

        <SchemaDisplayContent className="self-start border-b min-[1120px]:col-start-1 min-[1120px]:row-start-2">
          {operation.parameters.length > 0 && <SchemaDisplayParameters defaultOpen={false} />}
          {operation.requestContents.length > 0 && (
            <section aria-label="Request Body" className="min-w-0 pb-4">
              {operation.requestContents.map((body, index) => (
                <div key={body.mediaType} className="min-w-0 border-b py-3">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    {index === 0 && <h2 className="text-sm font-semibold">Body</h2>}
                    {body.model && <SchemaModelLink name={body.model} />}
                    <div className="ms-auto flex min-w-0 flex-wrap gap-1.5 font-mono text-xs">
                      {operation.requestRequired && (
                        <span className="border px-1.5 text-warning-foreground">required</span>
                      )}
                      <span className="min-w-0 border px-1.5 wrap-anywhere text-muted-foreground">
                        {body.mediaType}
                      </span>
                    </div>
                  </div>
                  {index === 0 && operation.requestDescription && (
                    <p className="mt-2 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
                      <ReferenceText text={operation.requestDescription} />
                    </p>
                  )}
                  <div className="mt-3 border-t pt-2">
                    {body.description && body.description !== operation.requestDescription && (
                      <p className="pb-1 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
                        <ReferenceText text={body.description} />
                      </p>
                    )}
                    {body.fields.map((field) => (
                      <SchemaDisplayProperty
                        key={field.name}
                        {...field}
                        className="[&>div>span:first-child[aria-hidden=true]]:hidden [&>p]:ps-0"
                        style={{ paddingInlineStart: 0 }}
                      />
                    ))}
                  </div>
                  {body.examples.map((example) => (
                    <OpenApiSource
                      key={example.name}
                      source={example.text}
                      text={example.text}
                      label={example.name}
                    />
                  ))}
                </div>
              ))}
            </section>
          )}
          {operation.responses.length > 0 && (
            <ResponseSchemas responses={operation.responses} onFollow={onFollow} />
          )}
          {operation.destinations.length > 0 && (
            <section aria-label="Callbacks" className="border-t px-3 py-2">
              <h2 className="mb-2 text-sm font-semibold">Callbacks</h2>
              {operation.destinations.map((target) => (
                <a
                  key={endpointFragment(target)}
                  href={endpointFragment(target)}
                  className="block font-mono text-xs wrap-anywhere underline"
                >
                  {target.method} {target.path}
                </a>
              ))}
            </section>
          )}
          <OpenApiSource source={operation.source} />
          <OpenApiSource source={operation.pathSource} label="Path Item source" />
        </SchemaDisplayContent>
      </SchemaDisplay>
    </article>
  );
}
