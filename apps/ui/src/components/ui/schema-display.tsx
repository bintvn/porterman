'use client';

import { ChevronRightIcon } from 'lucide-react';
import type React from 'react';
import { createContext, useContext } from 'react';
import { cn } from '@/lib/utils';
import { modelFragment } from '@/lib/model-navigation';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

export type HttpMethod = string;

/** A parameter of the endpoint: in its path, its query or a header. */
export interface SchemaParameter {
  /** What the parameter does, under its name. */
  description?: string;
  /** Where the request carries it. */
  location?: 'path' | 'query' | 'header' | 'cookie' | 'querystring';
  /** The parameter's name, as the request spells it. */
  name: string;
  /** Marks it required; the rest are optional. */
  required?: boolean;
  /** Its type, shown as a badge (`string`, `integer`, `boolean`…). */
  type: string;
  details?: Record<string, unknown>;
}

/** A field of a body. An object lists its `properties`, an array its `items`. */
export interface SchemaProperty {
  /** What the field holds, under its name. */
  description?: string;
  /** For an `array`: the shape of each item, which opens under the field. */
  items?: SchemaProperty;
  /** The field's key in the body. */
  name: string;
  /** For an `object`: its fields, which open under it. */
  properties?: SchemaProperty[];
  /** Marks it required; the rest are optional. */
  required?: boolean;
  /** Its type, shown as a badge (`string`, `object`, `array`…). */
  type: string;
  documentation?: SchemaDocumentation;
}

export interface SchemaDocumentation {
  model?: string;
  enumValues?: string[];
  example?: string;
  defaultValue?: string;
  constraints?: Record<string, unknown>;
}

interface SchemaDisplayContextValue {
  description?: string;
  method: HttpMethod;
  parameters?: SchemaParameter[];
  path: string;
  requestBody?: SchemaProperty[];
  responseBody?: SchemaProperty[];
}

const SchemaDisplayContext = createContext<SchemaDisplayContextValue>({
  method: 'GET',
  path: '',
});

const METHOD_COLORS = new Map([
  ['DELETE', 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'],
  ['GET', 'border-cyan-500/25 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400'],
  ['HEAD', 'border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400'],
  ['PATCH', 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400'],
  ['POST', 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'],
  ['PUT', 'border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-400'],
  ['QUERY', 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400'],
  ['TRACE', 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'],
]);

/** A `{param}` in a path: split on it, the params land at the odd places. */
const PATH_PARAM = /(\{[^}]+\})/;

const TRIGGER =
  'group/schema-trigger flex min-h-10 w-full min-w-0 cursor-pointer items-center gap-2 px-3 py-2 text-start outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset';

/**
 * The chevron of a part that opens: it turns down when open, and points the
 * way its own row reads. `:dir()` reads that row's `dir`, which an Ark UI
 * trigger writes from its locale, where `rtl:` would follow any `dir` above it.
 */
const SchemaChevron = () => (
  <ChevronRightIcon
    aria-hidden="true"
    className="size-4 shrink-0 text-muted-foreground transition-transform group-aria-expanded/schema-trigger:rotate-90 motion-reduce:transition-none [&:dir(rtl)]:-scale-x-100 [&:dir(rtl)]:group-aria-expanded/schema-trigger:-rotate-90"
  />
);

const SchemaRequired = () => (
  <Badge data-slot="schema-display-required" variant="destructive">
    required
  </Badge>
);

export interface SchemaDisplayProps extends React.ComponentProps<'div'> {
  /** What the endpoint does, under its header. */
  description?: string;
  /** The HTTP method: its badge's color. */
  method: HttpMethod;
  /** Its path, query and header parameters. */
  parameters?: SchemaParameter[];
  /** The path; each `{param}` in it is highlighted. */
  path: string;
  /** The request body's fields. */
  requestBody?: SchemaProperty[];
  /** The response body's fields. */
  responseBody?: SchemaProperty[];
}

export const SchemaDisplay = (props: SchemaDisplayProps) => {
  const {
    method,
    path,
    description,
    parameters,
    requestBody,
    responseBody,
    className,
    children,
    ...rest
  } = props;

  return (
    <SchemaDisplayContext.Provider
      value={{
        description,
        method,
        parameters,
        path,
        requestBody,
        responseBody,
      }}
    >
      <div
        className={cn(
          'not-prose w-full min-w-0 overflow-hidden rounded-lg border bg-background text-foreground',
          className,
        )}
        data-slot="schema-display"
        {...rest}
      >
        {children ?? (
          <>
            <SchemaDisplayHeader>
              <SchemaDisplayMethod />
              <SchemaDisplayPath />
            </SchemaDisplayHeader>
            {description ? <SchemaDisplayDescription /> : null}
            <SchemaDisplayContent>
              {parameters && parameters.length > 0 ? <SchemaDisplayParameters /> : null}
              {requestBody && requestBody.length > 0 ? <SchemaDisplayRequest /> : null}
              {responseBody && responseBody.length > 0 ? <SchemaDisplayResponse /> : null}
            </SchemaDisplayContent>
          </>
        )}
      </div>
    </SchemaDisplayContext.Provider>
  );
};

export type SchemaDisplayHeaderProps = React.ComponentProps<'div'>;

export const SchemaDisplayHeader = (props: SchemaDisplayHeaderProps) => {
  const { className, ...rest } = props;

  return (
    <div
      className={cn('flex min-w-0 items-center gap-3 border-b px-4 py-3', className)}
      data-slot="schema-display-header"
      {...rest}
    />
  );
};

export type SchemaDisplayMethodProps = React.ComponentProps<typeof Badge> & {
  method?: HttpMethod;
};

export const SchemaDisplayMethod = (props: SchemaDisplayMethodProps) => {
  const { className, children, method: explicitMethod, ...rest } = props;
  const context = useContext(SchemaDisplayContext);
  const method = explicitMethod ?? context.method;

  return (
    <Badge
      className={cn(
        'shrink-0 font-mono',
        METHOD_COLORS.get(method) ?? 'border-border bg-muted text-muted-foreground',
        className,
      )}
      data-method={method}
      data-slot="schema-display-method"
      variant="outline"
      {...rest}
    >
      {children ?? method}
    </Badge>
  );
};

export type SchemaDisplayPathProps = React.ComponentProps<'span'>;

export const SchemaDisplayPath = (props: SchemaDisplayPathProps) => {
  const { className, children, ...rest } = props;
  const { path } = useContext(SchemaDisplayContext);

  return (
    <span
      className={cn('wrap-anywhere min-w-0 text-start font-mono text-sm', className)}
      data-slot="schema-display-path"
      dir="ltr"
      {...rest}
    >
      {children ??
        path.split(PATH_PARAM).map((part, index) =>
          index % 2 === 1 ? (
            <span
              className="text-primary"
              data-slot="schema-display-path-param"
              // biome-ignore lint/suspicious/noArrayIndexKey: a part is its place in the path.
              key={index}
            >
              {part}
            </span>
          ) : (
            part
          ),
        )}
    </span>
  );
};

export type SchemaDisplayDescriptionProps = React.ComponentProps<'p'>;

export const SchemaDisplayDescription = (props: SchemaDisplayDescriptionProps) => {
  const { className, children, ...rest } = props;
  const { description } = useContext(SchemaDisplayContext);

  return (
    <p
      className={cn('border-b px-4 py-3 text-muted-foreground text-sm', className)}
      data-slot="schema-display-description"
      {...rest}
    >
      {children ?? description}
    </p>
  );
};

export type SchemaDisplayContentProps = React.ComponentProps<'div'>;

export const SchemaDisplayContent = (props: SchemaDisplayContentProps) => {
  const { className, ...rest } = props;

  return (
    <div
      className={cn('flex min-w-0 flex-col divide-y', className)}
      data-slot="schema-display-content"
      {...rest}
    />
  );
};

export type SchemaDisplayParametersProps = React.ComponentProps<typeof Collapsible>;

export const SchemaDisplayParameters = (props: SchemaDisplayParametersProps) => {
  const { className, children, defaultOpen = true, ...rest } = props;
  const { parameters } = useContext(SchemaDisplayContext);

  return (
    <Collapsible
      className={cn('min-w-0', className)}
      data-slot="schema-display-parameters"
      defaultOpen={defaultOpen}
      {...rest}
    >
      <CollapsibleTrigger className={TRIGGER}>
        <SchemaChevron />
        <span className="font-medium text-sm">Parameters</span>
        <Badge className="ms-auto" variant="secondary">
          {parameters?.length ?? 0}
        </Badge>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="flex flex-col divide-y border-t">
          {children ??
            parameters?.map((parameter) => (
              <SchemaDisplayParameter
                description={parameter.description}
                key={`${parameter.location}:${parameter.name}`}
                location={parameter.location}
                name={parameter.name}
                required={parameter.required}
                type={parameter.type}
              />
            ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

export type SchemaDisplayParameterProps = React.ComponentProps<'div'> & SchemaParameter;

export const SchemaDisplayParameter = (props: SchemaDisplayParameterProps) => {
  const { name, type, required, description, location, details, className, ...rest } = props;

  return (
    <div
      className={cn('min-w-0 py-2 ps-9 pe-3', className)}
      data-slot="schema-display-parameter"
      {...rest}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="min-w-0 font-mono text-xs wrap-anywhere" dir="ltr">
          {name}
        </span>
        <Badge className="font-mono" dir="ltr" variant="outline">
          {type}
        </Badge>
        {location ? <Badge variant="secondary">{location}</Badge> : null}
        {required ? <SchemaRequired /> : null}
      </div>
      {description ? (
        <p className="mt-1 text-xs wrap-anywhere text-muted-foreground">{description}</p>
      ) : null}
      {details && (
        <details className="mt-1">
          <summary className="cursor-pointer text-xs text-muted-foreground underline">
            Parameter details
          </summary>
          <SchemaDisplayExample className="mt-1 max-h-80">
            {JSON.stringify(details, null, 2)}
          </SchemaDisplayExample>
        </details>
      )}
    </div>
  );
};

export type SchemaDisplayRequestProps = React.ComponentProps<typeof Collapsible>;

export const SchemaDisplayRequest = (props: SchemaDisplayRequestProps) => {
  const { className, children, defaultOpen = true, ...rest } = props;
  const { requestBody } = useContext(SchemaDisplayContext);

  return (
    <Collapsible
      className={cn('min-w-0', className)}
      data-slot="schema-display-request"
      defaultOpen={defaultOpen}
      {...rest}
    >
      <CollapsibleTrigger className={TRIGGER}>
        <SchemaChevron />
        <span className="font-medium text-sm">Request Body</span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SchemaDisplayBody className="border-t">
          {children ??
            requestBody?.map((property) => (
              <SchemaDisplayProperty key={property.name} {...property} />
            ))}
        </SchemaDisplayBody>
      </CollapsibleContent>
    </Collapsible>
  );
};

export type SchemaDisplayResponseProps = React.ComponentProps<typeof Collapsible>;

export const SchemaDisplayResponse = (props: SchemaDisplayResponseProps) => {
  const { className, children, defaultOpen = true, ...rest } = props;
  const { responseBody } = useContext(SchemaDisplayContext);

  return (
    <Collapsible
      className={cn('min-w-0', className)}
      data-slot="schema-display-response"
      defaultOpen={defaultOpen}
      {...rest}
    >
      <CollapsibleTrigger className={TRIGGER}>
        <SchemaChevron />
        <span className="font-medium text-sm">Response</span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SchemaDisplayBody className="border-t">
          {children ??
            responseBody?.map((property) => (
              <SchemaDisplayProperty key={property.name} {...property} />
            ))}
        </SchemaDisplayBody>
      </CollapsibleContent>
    </Collapsible>
  );
};

export type SchemaDisplayBodyProps = React.ComponentProps<'div'>;

export const SchemaDisplayBody = (props: SchemaDisplayBodyProps) => {
  const { className, ...rest } = props;

  return (
    <div
      className={cn('flex min-w-0 flex-col divide-y', className)}
      data-slot="schema-display-body"
      {...rest}
    />
  );
};

export type SchemaDisplayPropertyProps = React.ComponentProps<'div'> &
  SchemaProperty & {
    /** How deep in the body it is: each level steps in 1rem. */
    depth?: number;
    /** Overrides the initial open state for this property and its descendants. */
    defaultOpen?: boolean;
  };

export function SchemaModelLink({ name }: { name: string }) {
  return (
    <a
      href={modelFragment(name)}
      className="font-mono text-xs wrap-anywhere text-muted-foreground underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
    >
      {name}
    </a>
  );
}

export function SchemaDocumentationDetails({
  documentation,
}: {
  documentation: SchemaDocumentation;
}) {
  const { model, enumValues, example, defaultValue, constraints } = documentation;
  const values = [
    { label: 'Allowed values', text: enumValues?.join('\n') },
    { label: 'Example', text: example },
    { label: 'Default', text: defaultValue },
    {
      label: 'Constraints',
      text:
        constraints && Object.keys(constraints).length
          ? JSON.stringify(constraints, null, 2)
          : undefined,
    },
  ];
  return (
    <div className="flex min-w-0 flex-wrap items-start gap-x-2 gap-y-1 text-xs">
      {model && <SchemaModelLink name={model} />}
      {values.map(
        ({ label, text }) =>
          text !== undefined && (
            <details key={label} className="min-w-0 max-w-full">
              <summary className="cursor-pointer list-none text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                {label}
              </summary>
              <SchemaDisplayExample
                aria-label={label}
                className="m-0 mt-1 max-h-40 max-w-[min(32rem,72vw)] rounded-none px-2 py-1.5"
              >
                {text}
              </SchemaDisplayExample>
            </details>
          ),
      )}
    </div>
  );
}

export const SchemaDisplayProperty = (props: SchemaDisplayPropertyProps) => {
  const {
    name,
    type,
    required,
    description,
    documentation,
    properties,
    items,
    depth = 0,
    defaultOpen,
    className,
    style,
    ...rest
  } = props;
  const inset = `min(${1 + depth * 0.75}rem, 34%)`;

  if (properties || items) {
    return (
      <Collapsible
        className={cn('min-w-0', className)}
        data-depth={depth}
        data-slot="schema-display-property"
        defaultOpen={defaultOpen ?? depth < 2}
        style={style}
        {...rest}
      >
        <CollapsibleTrigger
          className={cn(TRIGGER, 'flex-wrap')}
          style={{ paddingInlineStart: inset }}
        >
          <SchemaChevron />
          <span className="min-w-0 font-mono text-xs wrap-anywhere" dir="ltr">
            {name}
          </span>
          <Badge className="font-mono" dir="ltr" variant="outline">
            {type}
          </Badge>
          {required ? <SchemaRequired /> : null}
        </CollapsibleTrigger>
        {documentation && (
          <div className="pe-3 pb-2" style={{ paddingInlineStart: `calc(${inset} + 1.5rem)` }}>
            <SchemaDocumentationDetails documentation={documentation} />
          </div>
        )}
        {description ? (
          <p
            className="-mt-1 pe-3 pb-2 text-xs wrap-anywhere text-muted-foreground"
            style={{ paddingInlineStart: `calc(${inset} + 1.5rem)` }}
          >
            {description}
          </p>
        ) : null}
        <CollapsibleContent>
          <SchemaDisplayBody className="border-t">
            {properties?.map((property) => (
              <SchemaDisplayProperty
                key={property.name}
                {...property}
                depth={depth + 1}
                defaultOpen={defaultOpen}
              />
            ))}
            {items ? (
              <SchemaDisplayProperty
                {...items}
                depth={depth + 1}
                name={`${name}[]`}
                defaultOpen={defaultOpen}
              />
            ) : null}
          </SchemaDisplayBody>
        </CollapsibleContent>
      </Collapsible>
    );
  }

  return (
    <div
      className={cn('min-w-0 py-2 pe-3', className)}
      data-depth={depth}
      data-slot="schema-display-property"
      style={{ paddingInlineStart: inset, ...style }}
      {...rest}
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-2">
        <span aria-hidden="true" className="size-4 shrink-0" />
        <span className="min-w-0 font-mono text-xs wrap-anywhere" dir="ltr">
          {name}
        </span>
        <Badge className="font-mono" dir="ltr" variant="outline">
          {type}
        </Badge>
        {required ? <SchemaRequired /> : null}
        {documentation && <SchemaDocumentationDetails documentation={documentation} />}
      </div>
      {description ? (
        <p className="mt-1 ps-6 text-xs wrap-anywhere text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
};

export type SchemaDisplayExampleProps = React.ComponentProps<'pre'>;

export const SchemaDisplayExample = (props: SchemaDisplayExampleProps) => {
  const { className, ...rest } = props;

  return (
    <pre
      className={cn(
        'm-4 overflow-auto rounded-md border bg-muted/50 p-3 text-start font-mono text-xs leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
      data-slot="schema-display-example"
      dir="ltr"
      // A `pre` is generic, which a label can't name: as a region, the label you give it names this Tab stop.
      role="region"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the example scrolls, so a keyboard can focus and scroll it.
      tabIndex={0}
      {...rest}
    />
  );
};
