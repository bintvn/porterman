import { CopyIcon, LockKeyholeIcon } from 'lucide-react';
import { useState } from 'react';
import { ClientSelect } from '@/components/reference/client-libraries';
import { CodeBlock } from '@/components/ui/code-block';
import { buildRequest, createDraft } from '@/lib/api-request';
import {
  clientChoice,
  clientSnippet,
  useClientGenerator,
  type ClientLanguage,
} from '@/lib/client-snippets';
import type { OperationPreview } from '@/lib/openapi-reference';

interface ExamplesProps {
  operation: OperationPreview;
  bearerToken?: string;
  language: ClientLanguage;
  onLanguageChange: (language: ClientLanguage) => void;
}

export function OperationExamples({
  operation,
  bearerToken,
  language,
  onLanguageChange,
}: ExamplesProps) {
  const initial =
    operation.responses.find((response) => response.success) ?? operation.responses[0];
  const [status, setStatus] = useState(initial?.status);
  const [mediaType, setMediaType] = useState('');
  const [exampleName, setExampleName] = useState('');
  const [showSchema, setShowSchema] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const response = operation.responses.find((item) => item.status === status) ?? initial;
  const body = response?.contents.find((item) => item.mediaType === mediaType) ?? response?.body;
  const example = body?.examples.find((item) => item.name === exampleName) ?? body?.examples[0];
  const placeholder =
    operation.authentication.required || bearerToken ? '<access_token>' : undefined;
  const exampleStyle = 'm-0 max-h-80 rounded-none border-0 bg-transparent px-3 py-2.5 leading-5';

  const generatorStatus = useClientGenerator(language);

  function snippet(token?: string) {
    if (generatorStatus !== 'ready')
      return generatorStatus === 'error'
        ? 'Could not load the snippet generator.'
        : 'Loading request example…';
    try {
      return clientSnippet(buildRequest(operation, createDraft(operation), token, false), language);
    } catch {
      return 'Set a valid server URL to generate this request.';
    }
  }

  async function copy(token?: string) {
    try {
      await navigator.clipboard.writeText(snippet(token));
      setCopyStatus('Copied.');
    } catch {
      setCopyStatus('Could not copy the command.');
    }
  }

  const responseText = showSchema ? JSON.stringify(body?.schema, null, 2) : example?.text;
  return (
    <div className="grid min-w-0 content-start gap-3">
      <section aria-label="Request example" className="min-w-0 border bg-card/25">
        <div className="flex flex-wrap items-center gap-2 border-b bg-card px-3 py-2">
          <h2 className="text-sm font-medium">Request</h2>
          <span className="ms-auto flex min-w-0 items-center gap-1 text-xs wrap-anywhere text-muted-foreground">
            {operation.authentication.required && (
              <LockKeyholeIcon aria-hidden="true" className="size-3 shrink-0" />
            )}
            {operation.authentication.label}
          </span>
          <ClientSelect language={language} onChange={onLanguageChange} />
        </div>
        <CodeBlock
          label={language === 'shell' ? 'cURL command' : 'Request code snippet'}
          className={exampleStyle}
          code={snippet(placeholder)}
          language={clientChoice(language).target}
          lineNumbers
        />
        <div className="flex flex-wrap items-center gap-2 border-t px-3 py-1">
          <button
            type="button"
            disabled={generatorStatus !== 'ready'}
            onClick={() => void copy(placeholder)}
            className="flex min-h-8 cursor-pointer items-center gap-1.5 text-xs hover:underline"
          >
            <CopyIcon aria-hidden="true" className="size-3.5" /> Copy
          </button>
          {bearerToken && (
            <button
              type="button"
              disabled={generatorStatus !== 'ready'}
              onClick={() => void copy(bearerToken)}
              className="min-h-8 cursor-pointer px-2 text-xs hover:underline"
            >
              Copy with token
            </button>
          )}
          <span role="status" className="text-xs text-muted-foreground">
            {copyStatus}
          </span>
        </div>
      </section>

      <section aria-label="Response example" className="min-w-0 border bg-card/25">
        <div className="flex flex-wrap items-center gap-2 border-b bg-card px-3 py-2">
          <h2 className="text-sm font-medium">Response</h2>
          {body && (
            <span className="ms-auto font-mono text-[11px] wrap-anywhere text-muted-foreground">
              {body.mediaType}
            </span>
          )}
        </div>
        {!!operation.responses.length && (
          <div
            role="group"
            aria-label="Response statuses"
            className="flex flex-wrap gap-1 border-b px-2"
          >
            {operation.responses.map((item) => (
              <button
                key={item.status}
                type="button"
                aria-pressed={item.status === response?.status}
                onClick={() => {
                  setStatus(item.status);
                  setMediaType('');
                  setExampleName('');
                }}
                className="-mb-px min-h-9 cursor-pointer border-b border-transparent px-2 font-mono text-xs text-muted-foreground aria-pressed:border-primary aria-pressed:text-foreground"
              >
                {item.status}
              </button>
            ))}
          </div>
        )}
        {body && (
          <div className="flex flex-wrap items-center gap-2 border-b px-3 py-1.5 text-xs">
            {response && response.contents.length > 1 && (
              <select
                aria-label="Response media type"
                value={body.mediaType}
                onChange={(event) => setMediaType(event.currentTarget.value)}
                className="min-h-8 border bg-background px-1"
              >
                {response.contents.map((content) => (
                  <option key={content.mediaType}>{content.mediaType}</option>
                ))}
              </select>
            )}
            {body.examples.length > 1 && (
              <select
                aria-label="Response example"
                value={example?.name ?? ''}
                onChange={(event) => setExampleName(event.currentTarget.value)}
                className="min-h-8 border bg-background px-1"
              >
                {body.examples.map((item) => (
                  <option key={item.name}>{item.name}</option>
                ))}
              </select>
            )}
            {body.schema && (
              <label className="ms-auto flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showSchema}
                  onChange={(event) => setShowSchema(event.currentTarget.checked)}
                />{' '}
                Show schema
              </label>
            )}
          </div>
        )}
        {responseText === undefined ? (
          <p className="px-3 py-2.5 text-sm text-muted-foreground">
            No response example documented.
          </p>
        ) : (
          <CodeBlock
            label="Response payload"
            className={exampleStyle}
            code={responseText}
            language={
              showSchema || /[/+]json(?:\s*;|$)/i.test(body?.mediaType ?? '') ? 'json' : undefined
            }
          />
        )}
        {example?.description && (
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">{example.description}</p>
        )}
        {response?.description && (
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">{response.description}</p>
        )}
      </section>
    </div>
  );
}
