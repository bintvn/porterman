import { useState } from 'react';
import { clientAction } from '@/components/reference/api-request-editor';
import { CodeBlock } from '@/components/ui/code-block';
import type { LiveResponse } from '@/lib/api-transport';
import type { OperationLink } from '@/lib/openapi-reference';

interface ApiResponseProps {
  response?: LiveResponse;
  waiting: boolean;
  error?: string;
  links: OperationLink[];
  onFollow: (link: OperationLink) => void;
}

function pretty(text: string, media: string) {
  if (/[/+]json(?:\s*;|$)/i.test(media)) {
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  }
  return text;
}

export function ApiResponse({ response, waiting, error, links, onFollow }: ApiResponseProps) {
  const [tab, setTab] = useState<'body' | 'headers' | 'cookies'>('body');
  const [raw, setRaw] = useState(false);
  const [feedback, setFeedback] = useState('');
  const media =
    response?.headers.find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? '';
  const stream = /event-stream|jsonl|ndjson/i.test(media);
  const binary = Boolean(
    media && !/^text\/|json|xml|javascript|x-www-form-urlencoded/i.test(media),
  );
  const text = response ? (raw ? response.text : pretty(response.text, media)) : '';
  const visibleHeaders =
    tab === 'cookies'
      ? response?.headers.filter(([name]) => name.toLowerCase() === 'set-cookie')
      : response?.headers;

  function download() {
    if (!response?.blob) return;
    const url = URL.createObjectURL(response.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      'response.' +
      (stream
        ? media.includes('event-stream')
          ? 'sse'
          : 'jsonl'
        : media.includes('json')
          ? 'json'
          : binary
            ? 'bin'
            : 'txt');
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copy() {
    try {
      const content =
        tab === 'body'
          ? text
          : (visibleHeaders?.map(([name, value]) => name + ': ' + value).join('\n') ?? '');
      await navigator.clipboard.writeText(content);
      setFeedback('Copied.');
    } catch {
      setFeedback('Could not copy.');
    }
  }

  return (
    <section aria-label="Live response" className="flex h-full min-w-0 flex-col">
      <div className="flex min-h-12 flex-wrap items-center gap-2 border-b px-3 py-2">
        <h3 className="text-sm font-semibold">Response</h3>
        {response && (
          <span
            data-response-status={response.status}
            className="border px-2 py-1 font-mono text-xs"
          >
            {response.status} {response.statusText}
          </span>
        )}
        {response && (
          <span className="ms-auto font-mono text-xs text-muted-foreground">
            {Math.round(response.duration)} ms · {response.size} B
          </span>
        )}
      </div>
      {waiting && (
        <p role="status" className="border-b px-3 py-2 text-xs text-muted-foreground">
          {response && stream ? 'Receiving stream…' : 'Waiting for response…'}
        </p>
      )}
      {error && (
        <p role="alert" className="border-b px-3 py-2 text-sm wrap-anywhere text-destructive">
          {error}
        </p>
      )}
      {response ? (
        <>
          <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1">
            {(['body', 'headers', 'cookies'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === tab}
                onClick={() => setTab(item)}
                className={clientAction + ' capitalize aria-pressed:bg-muted'}
              >
                {item}
              </button>
            ))}
            {tab === 'body' && (
              <button
                type="button"
                aria-pressed={raw}
                onClick={() => setRaw(!raw)}
                className={clientAction}
              >
                {raw ? 'Raw' : 'Formatted'}
              </button>
            )}
            <button type="button" className={clientAction} onClick={() => void copy()}>
              Copy response
            </button>
            <button
              type="button"
              className={clientAction}
              onClick={download}
              disabled={!response.blob}
            >
              Download response
            </button>
            <span role="status" className="text-xs text-muted-foreground">
              {feedback}
            </span>
          </div>
          {response.truncated && (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              Response preview reached 16 MiB.
            </p>
          )}
          {tab === 'body' ? (
            <CodeBlock
              label="Response body"
              className="min-h-0 flex-1 px-3 py-3"
              language={!raw && !waiting && /[/+]json(?:\s*;|$)/i.test(media) ? 'json' : undefined}
              code={
                binary && !raw
                  ? 'Binary response. Use Download response to save it.'
                  : text || 'Empty response body.'
              }
            />
          ) : (
            <dl
              className="divide-y"
              aria-label={tab === 'headers' ? 'Response headers' : 'Response cookies'}
            >
              {visibleHeaders?.length ? (
                visibleHeaders.map(([name, value], index) => (
                  <div
                    key={name + index}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2 px-3 py-2 font-mono text-xs"
                  >
                    <dt className="text-muted-foreground wrap-anywhere">{name}</dt>
                    <dd className="wrap-anywhere">{value}</dd>
                  </div>
                ))
              ) : (
                <div className="px-3 py-2 text-xs text-muted-foreground">
                  No {tab} available in this response.
                </div>
              )}
            </dl>
          )}
          {links.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2">
              <h4 className="text-xs font-semibold">Response links</h4>
              {links.map((link) => (
                <button
                  key={link.name}
                  type="button"
                  title={link.description}
                  onClick={() => onFollow(link)}
                  className={clientAction}
                >
                  {link.name}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        !error &&
        !waiting && (
          <p className="px-3 py-10 text-center font-mono text-xs text-muted-foreground">
            Send a request to see the response.
          </p>
        )
      )}
    </section>
  );
}
