import { CopyIcon, ExternalLinkIcon, PanelLeftIcon, PlayIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  ApiRequestEditor,
  ClientSection,
  clientAction,
  clientField,
} from '@/components/reference/api-request-editor';
import { ApiResponse } from '@/components/reference/api-response';
import { ClientSelect } from '@/components/reference/client-libraries';
import { CodeBlock } from '@/components/ui/code-block';
import { ApiClientAddress } from '@/components/reference/api-client-address';
import { SchemaDisplayMethod } from '@/components/ui/schema-display';
import { buildRequest, createDraft, type BuiltRequest, type RequestDraft } from '@/lib/api-request';
import {
  executeRequest,
  getLocalRunnerUrl,
  type LiveResponse,
  type TransportMode,
} from '@/lib/api-transport';
import {
  clientChoice,
  clientSnippet,
  useClientGenerator,
  type ClientLanguage,
} from '@/lib/client-snippets';
import {
  endpointFragment,
  type OperationEntry,
  type OperationLink,
  type OperationPreview,
} from '@/lib/openapi-reference';
import { resolveServerUrl, type ServerSelection } from '@/lib/openapi-servers';
import { useMobile } from '@/hooks/use-mobile';

interface ModalProps {
  fragment: string | null;
  entries: OperationEntry[];
  operationAt: (fragment: string) => OperationPreview | undefined;
  linkTarget: (link: OperationLink) => string | undefined;
  tokenFor: (operation: OperationPreview, url: string) => string | undefined;
  documentUrl: string;
  language: ClientLanguage;
  onLanguageChange: (language: ClientLanguage) => void;
  onSelect: (fragment: string) => void;
  onClose: () => void;
}

interface ResponseSnapshot {
  response: LiveResponse;
  request: BuiltRequest;
  draft: RequestDraft;
}

function isBackdrop(event: MouseEvent<HTMLDialogElement>): boolean {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom
  );
}

function parsed(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function atPointer(value: unknown, pointer: string): unknown {
  if (!pointer) return value;
  if (!pointer.startsWith('/')) return undefined;
  return pointer
    .slice(1)
    .split('/')
    .reduce<unknown>((node, part) => {
      const key = part.replaceAll('~1', '/').replaceAll('~0', '~');
      return node && typeof node === 'object' && Object.hasOwn(node, key)
        ? (node as Record<string, unknown>)[key]
        : undefined;
    }, value);
}

function expression(
  value: unknown,
  request: BuiltRequest,
  response: LiveResponse | undefined,
  draft: RequestDraft,
): unknown {
  if (Array.isArray(value)) return value.map((item) => expression(item, request, response, draft));
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, expression(item, request, response, draft)]),
    );
  if (typeof value !== 'string') return value;
  const raw = value.startsWith('{$') && value.endsWith('}') ? value.slice(1, -1) : value;
  if (raw === '$url') return request.url;
  if (raw === '$method') return request.method;
  if (raw === '$statusCode') return response?.status;
  const match = /^\$(request|response)\.(body|header|query|path)(?:[#.]([\s\S]*))?$/.exec(raw);
  if (!match) return value;
  const [, owner, location, key = ''] = match;
  if (location === 'body')
    return atPointer(parsed(owner === 'request' ? request.body : response?.text), key);
  if (location === 'header')
    return (owner === 'request' ? request.headers : response?.headers)?.find(
      ([header]) => header.toLowerCase() === key.toLowerCase(),
    )?.[1];
  if (location === 'query') return new URL(request.url).searchParams.get(key) ?? undefined;
  return draft.rows.path.find((row) => row.name === key)?.value;
}

function safePreview(request: BuiltRequest, token: string | undefined): BuiltRequest {
  return {
    ...request,
    headers: request.headers.map(([name, value]) => [
      name,
      /^authorization$/i.test(name) && token && value === 'Bearer ' + token
        ? 'Bearer <access_token>'
        : /authorization|cookie|api[-_]?key|token/i.test(name)
          ? '<credential>'
          : value,
    ]),
  };
}

export default function ApiClient({
  fragment,
  entries,
  operationAt,
  linkTarget,
  tokenFor,
  documentUrl,
  language,
  onLanguageChange,
  onSelect,
  onClose,
}: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { isMobile } = useMobile();
  const backdropPress = useRef(false);
  const controller = useRef<AbortController>(null);
  const [drafts, setDrafts] = useState<Record<string, RequestDraft>>({});
  const [serverChoices, setServerChoices] = useState<Record<string, ServerSelection>>({});
  const [mode, setMode] = useState<TransportMode>('browser');
  const runnerAvailable = Boolean(getLocalRunnerUrl());
  const [includeCookies, setIncludeCookies] = useState(false);
  const [sidebar, setSidebar] = useState(false);
  const [filter, setFilter] = useState('');
  const [panel, setPanel] = useState<'request' | 'response'>('request');
  const [responses, setResponses] = useState<Record<string, ResponseSnapshot>>({});
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const operation = fragment ? operationAt(fragment) : undefined;
  const operationKey = operation ? endpointFragment(operation) : undefined;
  const draft =
    operation && operationKey ? (drafts[operationKey] ?? createDraft(operation)) : undefined;
  const snapshot = operationKey ? responses[operationKey] : undefined;
  const response = snapshot?.response;
  const token =
    operation && draft
      ? tokenFor(operation, operation.kind ? draft.destination : draft.baseUrl)
      : undefined;
  let url = '';
  let code = '';
  const generatorStatus = useClientGenerator(language);
  if (operation && draft) {
    try {
      const request = buildRequest(
        operation,
        draft,
        token ?? (operation.authentication.required ? '<access_token>' : undefined),
        false,
      );
      url = !operation.kind || draft.destination ? request.url : '';
      code =
        generatorStatus === 'error'
          ? 'Could not load the snippet generator.'
          : generatorStatus === 'loading'
            ? 'Loading request example…'
            : clientSnippet(
                safePreview(request, draft.token ?? token ?? '<access_token>'),
                language,
              );
    } catch {
      code = 'Fill the request URL to generate code.';
    }
  }

  useEffect(() => {
    if (fragment && !dialog.current?.open) dialog.current?.showModal();
    if (!fragment && dialog.current?.open) dialog.current.close();
  }, [fragment]);
  useEffect(() => () => controller.current?.abort(), []);

  function close() {
    controller.current?.abort();
    controller.current = null;
    setWaiting(false);
    setError('');
    setFeedback('');
    setPanel('request');
    onClose();
    dialog.current?.close();
  }

  function update(next: RequestDraft) {
    if (operationKey) setDrafts((current) => ({ ...current, [operationKey]: next }));
  }

  function draftFor(related: OperationPreview) {
    const next = createDraft(related);
    if (!related.kind && operation && draft && related.baseUrl === operation.baseUrl) {
      next.baseUrl = draft.baseUrl;
      if (related.authentication.bearerScheme === operation.authentication.bearerScheme)
        next.token = draft.token;
    }
    return next;
  }

  function choose(next: string) {
    const related = operationAt(next);
    if (related) {
      const seed = draftFor(related);
      const key = endpointFragment(related);
      setDrafts((current) => (Object.hasOwn(current, key) ? current : { ...current, [key]: seed }));
    }
    controller.current?.abort();
    controller.current = null;
    setWaiting(false);
    setError('');
    setFeedback('');
    setPanel('request');
    onSelect(next);
  }

  async function send() {
    if (!operation || !operationKey || !draft || controller.current) return;
    setError('');
    setPanel('response');
    const running = new AbortController();
    controller.current = running;
    setWaiting(true);
    try {
      const request = buildRequest(operation, draft, token);
      if (
        operation.authentication.required &&
        operation.authentication.bearerScheme &&
        !request.headers.some(([name, value]) => /^authorization$/i.test(name) && value.trim())
      ) {
        throw new Error('Enter the required Bearer token in Authentication.');
      }
      const saveResponse = (response: LiveResponse) => {
        if (controller.current !== running) return;
        setResponses((current) => ({
          ...current,
          [operationKey]: { response, request, draft },
        }));
      };
      const result = await executeRequest(
        request,
        mode,
        includeCookies,
        running.signal,
        saveResponse,
      );
      saveResponse(result);
    } catch (failure) {
      if (controller.current === running) {
        setError(
          running.signal.aborted
            ? 'Request canceled.'
            : failure instanceof DOMException && failure.name === 'TimeoutError'
              ? 'The backend did not respond before the timeout.'
              : failure instanceof TypeError && mode === 'browser'
                ? 'The browser could not complete the request. Check the server URL, TLS and CORS.' +
                  (runnerAvailable ? ' You can also select Local Runner.' : '')
                : failure instanceof Error
                  ? failure.message
                  : 'The request failed.',
        );
      }
    } finally {
      if (controller.current === running) {
        controller.current = null;
        setWaiting(false);
      }
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback('Copied.');
    } catch {
      setFeedback('Could not copy.');
    }
  }

  function follow(link: OperationLink) {
    const target = linkTarget(link);
    const related = target && operationAt(target);
    if (!target || !related || !snapshot) {
      setError('The linked operation is not available in this document.');
      return;
    }
    const { request: sent, draft: sentDraft } = snapshot;
    const next = draftFor(related);
    for (const [parameter, value] of Object.entries(link.parameters ?? {})) {
      const resolved = expression(value, sent, response, sentDraft);
      if (resolved === undefined) continue;
      for (const [location, rows] of Object.entries(next.rows)) {
        for (const row of rows) {
          if (row.name === parameter || location + '.' + row.name === parameter) {
            row.value = typeof resolved === 'string' ? resolved : JSON.stringify(resolved);
            row.enabled = true;
          }
        }
      }
    }
    if (link.requestBody !== undefined) {
      next.body =
        JSON.stringify(expression(link.requestBody, sent, response, sentDraft), null, 2) ?? '';
      next.sendBody = true;
    }
    setDrafts((current) => ({ ...current, [endpointFragment(related)]: next }));
    choose(target);
  }

  const results = entries.filter((entry) =>
    [entry.method, entry.path, entry.summary, entry.operationId]
      .join(' ')
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  const links =
    operation?.responses.find(({ status }) => status === String(response?.status))?.links ??
    operation?.responses.find(
      ({ status }) =>
        status === String(response?.status ?? '').replace(/\d\d$/, 'XX') || status === 'default',
    )?.links ??
    [];
  return (
    <dialog
      ref={dialog}
      aria-label="API Client"
      onPointerDown={(event) => {
        backdropPress.current = event.button === 0 && isBackdrop(event);
      }}
      onPointerCancel={() => {
        backdropPress.current = false;
      }}
      onClick={(event) => {
        const dismiss = backdropPress.current && isBackdrop(event);
        backdropPress.current = false;
        if (dismiss) close();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault();
          void send();
        }
      }}
      className="api-client-dialog fixed inset-0 m-auto max-h-none max-w-none overflow-hidden border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-[2px]"
    >
      {operation && draft && fragment && (
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-card px-2 py-2 sm:px-3">
            <button
              type="button"
              aria-label="Show sidebar"
              aria-expanded={sidebar}
              onClick={() => setSidebar(!sidebar)}
              className={clientAction}
            >
              <PanelLeftIcon className="size-4" aria-hidden="true" />
            </button>
            <ApiClientAddress
              key={fragment}
              operation={operation}
              draft={draft}
              documentUrl={documentUrl}
              selection={serverChoices[fragment] ?? operation.serverSelection}
              onServerSelect={(choice) => {
                const server = operation.servers[choice.index];
                if (!server) return;
                setServerChoices((current) => ({ ...current, [fragment]: choice }));
                update({
                  ...draft,
                  baseUrl: resolveServerUrl(server, documentUrl, choice.variables),
                  token: undefined,
                });
              }}
              onAddressChange={(address) =>
                update(
                  operation.kind
                    ? { ...draft, destination: address, token: undefined }
                    : { ...draft, baseUrl: address, token: undefined },
                )
              }
            />
            {runnerAvailable && (
              <select
                aria-label="Transport"
                value={mode}
                className="min-h-9 border bg-background px-1 text-xs"
                onChange={(event) =>
                  setMode(event.currentTarget.value === 'runner' ? 'runner' : 'browser')
                }
              >
                <option value="browser">Browser</option>
                <option value="runner">Local Runner</option>
              </select>
            )}
            <button
              type="button"
              aria-label="Copy URL"
              disabled={!url}
              onClick={() => void copy(url)}
              className={clientAction}
            >
              <CopyIcon className="size-4" aria-hidden="true" />
            </button>
            <a
              aria-label="Open URL"
              href={operation.method === 'GET' && url ? url : undefined}
              target="_blank"
              rel="noopener noreferrer"
              className={clientAction + (operation.method !== 'GET' || !url ? ' opacity-45' : '')}
            >
              <ExternalLinkIcon className="size-4" aria-hidden="true" />
            </a>
            {waiting ? (
              <button
                type="button"
                onClick={() => controller.current?.abort()}
                className={clientAction}
              >
                Cancel
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send()}
                className={
                  clientAction +
                  ' bg-primary font-semibold text-primary-foreground hover:bg-primary/85'
                }
              >
                <PlayIcon className="size-3.5" aria-hidden="true" /> Send
              </button>
            )}
            <button
              type="button"
              aria-label="Close API Client"
              onClick={close}
              className={clientAction + ' -order-1 size-9 shrink-0 sm:order-none'}
            >
              <XIcon className="size-4" aria-hidden="true" />
            </button>
          </div>
          {feedback && (
            <p role="status" className="px-3 py-1 text-xs text-muted-foreground">
              {feedback}
            </p>
          )}
          <div className="flex shrink-0 border-b md:hidden">
            {(['request', 'response'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={panel === item}
                onClick={() => setPanel(item)}
                className="min-h-9 flex-1 cursor-pointer border-b-2 border-transparent text-xs font-medium capitalize aria-pressed:border-primary"
              >
                {item}
              </button>
            ))}
          </div>
          <div className="relative flex min-h-0 flex-1">
            {sidebar && (
              <aside
                aria-label="Client operations"
                className="reference-scrollbar absolute inset-y-0 start-0 z-10 w-[min(18rem,85%)] overflow-y-auto border-e bg-background shadow-lg lg:static lg:w-60 lg:shrink-0 lg:shadow-none"
              >
                <input
                  aria-label="Filter operations"
                  placeholder="Filter operations…"
                  value={filter}
                  onChange={(event) => setFilter(event.currentTarget.value)}
                  className={clientField}
                />
                {results.map((entry) => (
                  <button
                    key={endpointFragment(entry)}
                    type="button"
                    aria-current={fragment === endpointFragment(entry) ? 'true' : undefined}
                    onClick={() => {
                      choose(endpointFragment(entry));
                      if (isMobile) setSidebar(false);
                    }}
                    className="flex w-full cursor-pointer items-start gap-2 border-b px-2 py-2 text-start text-xs hover:bg-muted aria-current:bg-muted"
                  >
                    <SchemaDisplayMethod
                      method={entry.method}
                      className="rounded-none text-[9px]"
                    />
                    <span className="min-w-0 wrap-anywhere">{entry.summary || entry.path}</span>
                  </button>
                ))}
              </aside>
            )}
            <div className="grid min-h-0 min-w-0 flex-1 md:grid-cols-2">
              <section
                aria-label="Request editor"
                className={
                  'reference-scrollbar min-w-0 overflow-auto md:block md:border-e ' +
                  (panel === 'request' ? 'block' : 'hidden')
                }
              >
                <ApiRequestEditor
                  key={fragment}
                  operation={operation}
                  draft={draft}
                  update={update}
                  bearerToken={token}
                  includeCookies={includeCookies}
                  onCookiesChange={setIncludeCookies}
                />
                <ClientSection title="Code Snippet">
                  <div className="flex flex-wrap items-center gap-2 p-2">
                    <ClientSelect language={language} onChange={onLanguageChange} />
                    <button
                      type="button"
                      className={clientAction}
                      disabled={generatorStatus !== 'ready'}
                      onClick={() => void copy(code)}
                    >
                      Copy
                    </button>
                    {(draft.token ?? token) && (
                      <button
                        type="button"
                        className={clientAction}
                        disabled={generatorStatus !== 'ready'}
                        onClick={() => {
                          try {
                            void copy(
                              clientSnippet(buildRequest(operation, draft, token, false), language),
                            );
                          } catch {
                            setFeedback('Fill the request URL before copying.');
                          }
                        }}
                      >
                        Copy with token
                      </button>
                    )}
                  </div>
                  <CodeBlock
                    label="Request code snippet"
                    code={code}
                    language={clientChoice(language).target}
                    lineNumbers
                    className="max-h-72 border-t p-3"
                  />
                </ClientSection>
                {operation.destinations.length > 0 && (
                  <ClientSection title="Callbacks">
                    {operation.destinations.map((target) => (
                      <button
                        type="button"
                        key={endpointFragment(target)}
                        className={clientAction + ' m-2'}
                        onClick={() => {
                          const related = operationAt(endpointFragment(target));
                          if (related && snapshot) {
                            const destination = expression(
                              target.path,
                              snapshot.request,
                              snapshot.response,
                              snapshot.draft,
                            );
                            const next = {
                              ...createDraft(related),
                              destination: typeof destination === 'string' ? destination : '',
                            };
                            setDrafts((current) => ({
                              ...current,
                              [endpointFragment(target)]: next,
                            }));
                          }
                          choose(endpointFragment(target));
                        }}
                      >
                        {target.method} {target.path}
                      </button>
                    ))}
                  </ClientSection>
                )}
              </section>
              <div
                className={
                  'reference-scrollbar min-w-0 overflow-auto md:block ' +
                  (panel === 'response' ? 'block' : 'hidden')
                }
              >
                <ApiResponse
                  key={fragment}
                  response={response}
                  waiting={waiting}
                  error={error}
                  links={links}
                  onFollow={follow}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
