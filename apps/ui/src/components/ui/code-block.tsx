import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import php from 'highlight.js/lib/languages/php';
import python from 'highlight.js/lib/languages/python';
import ruby from 'highlight.js/lib/languages/ruby';
import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

const grammars = { shell: bash, node: javascript, js: javascript, json, php, python, ruby };
for (const [name, grammar] of Object.entries(grammars)) hljs.registerLanguage(name, grammar);

interface CodeBlockProps {
  code: string;
  language?: string;
  lineNumbers?: boolean;
  label: string;
  className?: string;
}

export function CodeBlock({ code, language, lineNumbers, label, className }: CodeBlockProps) {
  const [extendedReady, setExtendedReady] = useState(false);
  const isExtended = Boolean(language && !Object.hasOwn(grammars, language));
  const needsGrammar = isExtended && code.length <= 64 * 1024;
  useEffect(() => {
    if (!needsGrammar) return;
    let active = true;
    void import('@/lib/extended-code-grammars').then(
      () => {
        if (active) setExtendedReady(true);
      },
      () => {
        /* Keep plain text if the optional grammars cannot load. */
      },
    );
    return () => {
      active = false;
    };
  }, [needsGrammar]);

  const highlighted = useMemo(
    () =>
      language &&
      (!isExtended || extendedReady) &&
      hljs.getLanguage(language) &&
      code.length <= 64 * 1024
        ? hljs.highlight(code, { language, ignoreIllegals: true }).value
        : undefined,
    [code, language, isExtended, extendedReady],
  );
  const numbers = useMemo(() => {
    if (!lineNumbers) return undefined;
    const lines = code.replace(/\n$/, '').split('\n').length;
    return Array.from({ length: lines }, (_, index) => index + 1).join('\n');
  }, [code, lineNumbers]);

  return (
    <div
      role="group"
      aria-label={label}
      dir="ltr"
      tabIndex={0}
      className={cn(
        'reference-scrollbar syntax-block min-w-0 overflow-auto font-mono text-xs leading-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
        className,
      )}
    >
      <div className="flex w-max min-w-full items-start">
        {numbers && (
          <span
            aria-hidden="true"
            className="me-2 shrink-0 select-none border-e pe-2 text-right whitespace-pre text-muted-foreground tabular-nums"
          >
            {numbers}
          </span>
        )}
        <pre className="m-0 font-mono whitespace-pre">
          {highlighted === undefined ? (
            <code>{code}</code>
          ) : (
            <code dangerouslySetInnerHTML={{ __html: highlighted }} />
          )}
        </pre>
      </div>
    </div>
  );
}
