import { SecretInput } from '@/components/ui/secret-input';
import { useState, type ReactNode } from 'react';
import { ChevronRightIcon, PlusIcon, XIcon } from 'lucide-react';
import { asObject } from '@/lib/openapi-body';
import {
  selectBody,
  type RequestDraft,
  type RequestLocation,
  type RequestRow,
} from '@/lib/api-request';
import type { OperationPreview } from '@/lib/openapi-reference';

export const clientField =
  'min-h-9 w-full min-w-0 border bg-background px-2 py-1 font-mono text-base focus-visible:outline-2 focus-visible:outline-primary sm:text-xs';
export const clientAction =
  'inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 border px-2.5 text-xs hover:bg-muted focus-visible:outline-2 disabled:opacity-50';
type Filter = 'all' | 'active' | 'required';

export function ClientSection({
  title,
  children,
  open = false,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details open={open || undefined} className="group/client-section border-b">
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 bg-card px-3 py-2 text-xs font-semibold hover:bg-muted focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
        <ChevronRightIcon
          className="size-3.5 shrink-0 group-open/client-section:rotate-90"
          aria-hidden="true"
        />{' '}
        {title}
      </summary>
      {children}
    </details>
  );
}

function Rows({
  rows,
  filter,
  update,
  location,
  patch,
}: {
  rows: RequestRow[];
  filter: Filter;
  update: (rows: RequestRow[]) => void;
  location: RequestLocation;
  patch: boolean;
}) {
  const visible = rows.filter(
    (row) => filter === 'all' || (filter === 'active' ? row.enabled : row.parameter?.required),
  );
  function edit(id: string, change: Partial<RequestRow>) {
    update(rows.map((row) => (row.id === id ? { ...row, ...change } : row)));
  }
  return (
    <div className="grid divide-y">
      {visible.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1.5fr)_auto] items-center gap-1 px-2 py-1"
          title={row.parameter?.description}
        >
          {patch && row.parameter && !row.parameter.required ? (
            <select
              aria-label={'Presence of ' + row.name}
              value={row.enabled ? 'value' : 'undefined'}
              onChange={(event) =>
                edit(row.id, { enabled: event.currentTarget.value === 'value', value: '' })
              }
              className="min-h-9 border bg-background text-xs"
            >
              <option value="undefined">Undefined</option>
                <option value="value">Set value</option>
            </select>
          ) : (
            <input
              type="checkbox"
              checked={row.enabled}
              disabled={row.parameter?.required}
              aria-label={'Enable ' + (row.name || location)}
              onChange={(event) => edit(row.id, { enabled: event.currentTarget.checked })}
            />
          )}
          {row.parameter ? (
            <span className="min-w-0 font-mono text-xs wrap-anywhere">
              {row.name}
              {row.parameter.required && <span aria-label="Required"> *</span>}
            </span>
          ) : (
            <input
              className={clientField}
              placeholder="Key"
              aria-label={location + ' key'}
              value={row.name}
              onChange={(event) => edit(row.id, { name: event.currentTarget.value })}
            />
          )}
          {Array.isArray(row.parameter?.schema?.enum) ? (
            <select
              className={clientField}
              value={row.value}
              aria-label={row.name}
              disabled={patch && Boolean(row.parameter && !row.parameter.required && !row.enabled)}
              onChange={(event) =>
                edit(row.id, { value: event.currentTarget.value, enabled: true })
              }
            >
              {patch && !row.parameter.required && <option value="">Choose value</option>}
              {row.parameter.schema.enum.map((item) => (
                <option key={String(item)} value={String(item)}>
                  {String(item)}
                </option>
              ))}
            </select>
          ) : (
            <SecretInput
              className={clientField}
              placeholder="Value"
              aria-label={(row.name || location) + ' value'}
              value={row.value}
              disabled={patch && Boolean(row.parameter && !row.parameter.required && !row.enabled)}
              type={
                /^(authorization|proxy-authorization|cookie|set-cookie|.*api[-_]?key)$/i.test(
                  row.name,
                ) || location === 'cookie'
                  ? 'password'
                  : 'text'
              }
              onChange={(event) =>
                edit(row.id, { value: event.currentTarget.value, enabled: true })
              }
            />
          )}
          <button
            type="button"
            className="grid size-8 cursor-pointer place-items-center text-muted-foreground hover:bg-muted disabled:invisible"
            disabled={Boolean(row.parameter)}
            aria-label={'Remove ' + (row.name || location) + ' row'}
            onClick={() => update(rows.filter((item) => item.id !== row.id))}
          >
            <XIcon className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
      {location !== 'path' && location !== 'querystring' && filter !== 'required' && (
        <button
          type="button"
          onClick={() =>
            update([
              ...rows,
              {
                id: crypto.randomUUID?.() ?? String(Date.now()),
                name: '',
                value: '',
                enabled: true,
              },
            ])
          }
          className="flex min-h-9 cursor-pointer items-center gap-2 px-3 text-start text-xs text-muted-foreground hover:bg-muted"
        >
          <PlusIcon className="size-3.5" aria-hidden="true" /> Add {location}
        </button>
      )}
    </div>
  );
}

function JsonFields({
  schema,
  value,
  onChange,
  prefix = '',
  patch = false,
  selected = [],
  onSelected,
  optionalValue = false,
}: {
  schema: Record<string, unknown>;
  value: Record<string, unknown>;
  onChange: (value: Record<string, unknown>) => void;
  prefix?: string;
  patch?: boolean;
  selected?: string[];
  onSelected?: (fields: string[]) => void;
  optionalValue?: boolean;
}) {
  return (
    <div className="grid gap-2">
      {Object.entries(asObject(schema.properties) ?? {}).map(([name, declaration]) => {
        const property = asObject(declaration);
        const current = value[name];
        const label = prefix + name;
        const required = Array.isArray(schema.required) && schema.required.includes(name);
        const update = (next: unknown) => onChange({ ...value, [name]: next });
        if (patch && !required) {
          const active = selected.includes(label) || Object.hasOwn(value, name);
          return (
            <div key={name} className="grid gap-1 border p-2">
              <label className="grid gap-1 text-xs">
                <span className="font-mono">{label}</span>
                <select
                  className={clientField}
                  aria-label={'Presence of ' + label}
                  value={active ? 'value' : 'undefined'}
                  onChange={(event) => {
                    const rest = selected.filter(
                      (field) => field !== label && !field.startsWith(label + '.'),
                    );
                    onSelected?.(event.currentTarget.value === 'value' ? [...rest, label] : rest);
                    if (event.currentTarget.value === 'undefined') {
                      const next = { ...value };
                      delete next[name];
                      onChange(next);
                    }
                  }}
                >
                  <option value="undefined">Undefined</option>
                    <option value="value">Set value</option>
                </select>
              </label>
              {active && (
                <JsonFields
                  schema={{ properties: { [name]: declaration }, required: [name] }}
                  value={value}
                  onChange={onChange}
                  prefix={prefix}
                  patch={patch}
                  selected={selected}
                  onSelected={onSelected}
                  optionalValue
                />
              )}
            </div>
          );
        }
        if (property?.properties) {
          return (
            <fieldset key={name} className="min-w-0 border p-2">
              <legend className="px-1 font-mono text-xs">{label}</legend>
              <JsonFields
                schema={property}
                value={asObject(current) ?? {}}
                onChange={update}
                prefix={label + '.'}
                patch={patch}
                selected={selected}
                onSelected={onSelected}
              />
            </fieldset>
          );
        }
        if (property?.type === 'boolean' && patch && optionalValue)
          return (
            <label key={name} className="grid gap-1 text-xs">
              {label}
              <select
                className={clientField}
                value={current === true ? 'true' : current === false ? 'false' : ''}
                onChange={(event) => {
                  if (event.currentTarget.value) update(event.currentTarget.value === 'true');
                  else {
                    const next = { ...value };
                    delete next[name];
                    onChange(next);
                  }
                }}
              >
                <option value="">Choose value</option>
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            </label>
          );
        if (property?.type === 'boolean')
          return (
            <label key={name} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={current === true}
                onChange={(event) => update(event.currentTarget.checked)}
              />{' '}
              {label}
              {required && !optionalValue && ' *'}
            </label>
          );
        const typed =
          property?.type === 'object' ||
          property?.type === 'array' ||
          property?.$ref ||
          (current !== null && typeof current === 'object');
        const numeric = property?.type === 'integer' || property?.type === 'number';
        return (
          <label
            key={name}
            className="grid gap-1 text-xs"
            title={typeof property?.description === 'string' ? property.description : undefined}
          >
            <span className="font-mono wrap-anywhere">
              {label}
              {required && ' *'}
            </span>
            {Array.isArray(property?.enum) ? (
              <select
                className={clientField}
                value={JSON.stringify(current) ?? ''}
                onChange={(event) => {
                  if (event.currentTarget.value) update(JSON.parse(event.currentTarget.value));
                }}
              >
                <option value="">Choose value</option>
                {property.enum.map((item) => (
                  <option key={JSON.stringify(item)} value={JSON.stringify(item)}>
                    {String(item)}
                  </option>
                ))}
              </select>
            ) : typed ? (
              <textarea
                className={clientField}
                rows={3}
                key={JSON.stringify(current)}
                defaultValue={JSON.stringify(current, null, 2) ?? ''}
                onBlur={(event) => {
                  if (patch && optionalValue && !event.currentTarget.value.trim()) return;
                  try {
                    update(JSON.parse(event.currentTarget.value));
                    event.currentTarget.setCustomValidity('');
                  } catch {
                    event.currentTarget.setCustomValidity('Enter valid JSON.');
                    event.currentTarget.reportValidity();
                  }
                }}
              />
            ) : (
              <SecretInput
                className={clientField}
                type={numeric ? 'number' : property?.format === 'password' ? 'password' : 'text'}
                value={current === undefined || current === null ? '' : String(current)}
                onChange={(event) => {
                  const input = event.currentTarget.value;
                  if (numeric && input) update(Number(input));
                  else if (numeric) {
                    const rest = { ...value };
                    delete rest[name];
                    onChange(rest);
                  } else update(input);
                }}
              />
            )}
          </label>
        );
      })}
    </div>
  );
}

function BodyEditor({
  operation,
  draft,
  update,
}: {
  operation: OperationPreview;
  draft: RequestDraft;
  update: (draft: RequestDraft) => void;
}) {
  const form = !draft.rawBody;
  const body = operation.requestContents.find((item) => item.mediaType === draft.mediaType);
  const [selected, setSelected] = useState<string[]>([]);
  const editorSchema = operation.method === 'PATCH' ? body?.editorSchema : body?.schema;
  let value: Record<string, unknown> | undefined;
  if (form && body?.schema?.properties && /[/+]json(?:\s*;|$)/i.test(draft.mediaType)) {
    try {
      value = asObject(JSON.parse(draft.body || '{}'));
    } catch {
      /* Raw editor remains available. */
    }
  }
  const fileBody =
    /^(image\/|audio\/|video\/|application\/(?:octet-stream|pdf|zip)|multipart\/form-data)/i.test(
      draft.mediaType,
    );
  return (
    <ClientSection title="Body" open={operation.requestContents.length > 0}>
      <div className="grid gap-2 p-2">
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={draft.sendBody}
            disabled={operation.requestRequired}
            onChange={(event) => update({ ...draft, sendBody: event.currentTarget.checked })}
          />{' '}
          Send body {operation.requestRequired && '(required)'}
        </label>
        {draft.sendBody && (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              {operation.requestContents.length ? (
                <select
                  aria-label="Request media type"
                  className={clientField}
                  value={draft.mediaType}
                  onChange={(event) => (
                    setSelected([]),
                    update(selectBody(draft, operation, event.currentTarget.value))
                  )}
                >
                  {operation.requestContents.map(({ mediaType }) => (
                    <option key={mediaType}>{mediaType}</option>
                  ))}
                </select>
              ) : (
                <input
                  aria-label="Request media type"
                  placeholder="Content-Type"
                  className={clientField}
                  value={draft.mediaType}
                  onChange={(event) => update({ ...draft, mediaType: event.currentTarget.value })}
                />
              )}
              {body && body.examples.length > 0 && (
                <select
                  aria-label="Request example"
                  value={body.examples.find((example) => example.text === draft.body)?.name ?? ''}
                  className={clientField}
                  onChange={(event) => {
                    const example = body.examples.find(
                      (item) => item.name === event.currentTarget.value,
                    );
                    if (example) {
                      setSelected([]);
                      update({ ...draft, body: example.text });
                    }
                  }}
                >
                  <option value="">Edited value</option>
                  {body.examples.map((sample) => (
                    <option key={sample.name}>{sample.name}</option>
                  ))}
                </select>
              )}
            </div>
            {Boolean(body?.schema?.properties) && (
              <button
                type="button"
                aria-pressed={!form}
                className={clientAction + ' justify-self-start'}
                onClick={() => update({ ...draft, rawBody: form })}
              >
                {form && value ? 'Use raw editor' : 'Use schema editor'}
              </button>
            )}
            {value && editorSchema ? (
              <JsonFields
                schema={editorSchema}
                value={value}
                patch={operation.method === 'PATCH'}
                selected={selected}
                onSelected={setSelected}
                onChange={(current) => update({ ...draft, body: JSON.stringify(current, null, 2) })}
              />
            ) : (
              <textarea
                aria-label="Request body"
                rows={7}
                className={clientField}
                value={draft.body}
                placeholder={
                  draft.mediaType.includes('form') ? 'field=value&second=value' : 'Request body'
                }
                onChange={(event) => update({ ...draft, body: event.currentTarget.value })}
              />
            )}
            {fileBody && (
              <input
                aria-label="Request files"
                type="file"
                multiple={draft.mediaType.includes('multipart')}
                className={clientField}
                onChange={(event) =>
                  update({ ...draft, files: Array.from(event.currentTarget.files ?? []) })
                }
              />
            )}
          </>
        )}
      </div>
    </ClientSection>
  );
}

export function ApiRequestEditor({
  operation,
  draft,
  update,
  bearerToken,
  includeCookies,
  onCookiesChange,
}: {
  operation: OperationPreview;
  draft: RequestDraft;
  update: (draft: RequestDraft) => void;
  bearerToken?: string;
  includeCookies: boolean;
  onCookiesChange: (value: boolean) => void;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const sections: [RequestLocation, string][] = [
    ['cookie', 'Cookies'],
    ['header', 'Headers'],
    ['path', 'Path Parameters'],
    ['query', 'Query Parameters'],
    ['querystring', 'Query String'],
  ];
  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <h3 className="min-w-0 text-sm font-semibold wrap-anywhere">{operation.summary}</h3>
        <select
          aria-label="Filter request fields"
          value={filter}
          onChange={(event) => setFilter(event.currentTarget.value as Filter)}
          className="min-h-8 border bg-background px-1 text-xs"
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="required">Required</option>
        </select>
      </div>
      <ClientSection title="Authentication" open={operation.authentication.required}>
        <div className="grid gap-2 px-3 py-2 text-xs">
          <span>{operation.authentication.label}</span>
          {operation.authentication.bearerScheme && (
            <label className="grid gap-1">
              Bearer token
              <SecretInput
                type="password"
                autoComplete="off"
                className={clientField}
                value={draft.token ?? bearerToken ?? ''}
                onChange={(event) => update({ ...draft, token: event.currentTarget.value })}
              />
            </label>
          )}
        </div>
      </ClientSection>
      {sections
        .filter(
          ([location]) =>
            location === 'header' ||
            location === 'cookie' ||
            location === 'query' ||
            draft.rows[location].length > 0,
        )
        .map(([location, title]) => (
          <ClientSection
            key={location}
            title={title}
            open={location !== 'cookie' || draft.rows.cookie.length > 0}
          >
            {location === 'cookie' && (
              <label className="flex items-center gap-2 border-b px-3 py-2 text-xs">
                <input
                  type="checkbox"
                  checked={includeCookies}
                  onChange={(event) => onCookiesChange(event.currentTarget.checked)}
                />{' '}
                Include browser cookies
              </label>
            )}
            <Rows
              patch={operation.method === 'PATCH'}
              location={location}
              rows={draft.rows[location]}
              filter={filter}
              update={(rows) => update({ ...draft, rows: { ...draft.rows, [location]: rows } })}
            />
          </ClientSection>
        ))}
      <BodyEditor
        key={operation.method + operation.path}
        operation={operation}
        draft={draft}
        update={update}
      />
    </>
  );
}
