import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { EndpointIndex } from '@/components/reference/endpoint-index';
import { ModelBrowser } from '@/components/reference/model-browser';
import { OperationPreview } from '@/components/reference/operation-preview';
import { ReferenceIntroduction } from '@/components/reference/reference-introduction';
import { ReferenceTag } from '@/components/reference/reference-tag';
import { ComponentBrowser } from '@/components/reference/component-browser';
import { ThemePicker } from '@/components/reference/theme-picker';
import { isModelsFragment, modelNameAt, modelsFragment } from '@/lib/model-navigation';
import { isComponentsFragment, isTagFragment } from '@/lib/openapi-navigation';
import {
  endpointFragment,
  introductionFragment,
  loadReference,
  type ReferenceState,
  type OperationPreview as Operation,
  type OperationLink,
} from '@/lib/openapi-reference';
import { resolveServerUrl, type ServerSelection } from '@/lib/openapi-servers';
import { isClientLanguage, type ClientLanguage } from '@/lib/client-snippets';
import ApiClient from '@/components/reference/api-client';

const SIDEBAR_MIN_WIDTH = 192;
const SIDEBAR_MAX_WIDTH = 480;

function clampSidebarWidth(width: number) {
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width));
}

function originOf(url: string) {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

function Core() {
  const [state, setState] = useState<ReferenceState>({ status: 'loading' });
  const reference = state.status === 'ready' ? state.reference : undefined;
  const [selection, setSelection] = useState(() => ({
    fragment: window.location.hash || introductionFragment,
    focus: false,
  }));
  const [serverSelection, setServerSelection] = useState<ServerSelection>({
    index: 0,
    variables: {},
  });
  const [tokens, setTokens] = useState<Record<string, Record<string, string>>>({});
  const [language, setLanguage] = useState<ClientLanguage>(() => {
    const stored = localStorage.getItem('porterman-client-language');
    return isClientLanguage(stored) ? stored : 'shell';
  });
  const [clientTarget, setClientTarget] = useState<string | null>(null);
  const [clientLoaded, setClientLoaded] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(() => clampSidebarWidth(300));
  const sidebarDrag = useRef({ start: 0, width: 0 });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const activeModelRef = useRef<HTMLButtonElement>(null);
  const introduction = selection.fragment === introductionFragment;
  const modelsView = isModelsFragment(selection.fragment);
  const tagView = isTagFragment(selection.fragment);
  const componentsView = isComponentsFragment(selection.fragment);
  const modelName = modelNameAt(selection.fragment);
  const model = useMemo(
    () => (modelName === undefined ? undefined : reference?.modelAt(modelName)),
    [modelName, reference],
  );
  const tag = useMemo(
    () => (tagView ? reference?.tagAt(selection.fragment) : undefined),
    [reference, selection.fragment, tagView],
  );
  const operation = useMemo(
    () =>
      introduction || modelsView || tagView || componentsView
        ? undefined
        : reference?.operationAt(selection.fragment, serverSelection),
    [
      componentsView,
      introduction,
      modelsView,
      reference,
      selection.fragment,
      serverSelection,
      tagView,
    ],
  );
  const selectedServer = reference?.servers[serverSelection.index];
  const environment =
    selectedServer && reference
      ? originOf(resolveServerUrl(selectedServer, reference.documentUrl, serverSelection.variables))
      : '';
  const environmentTokens = tokens[environment] ?? {};

  function tokenFor(target: Operation, url: string) {
    const scheme = target.authentication.bearerScheme;
    const origin = originOf(url);
    const credentials = tokens[origin];
    return !target.kind && origin && scheme && credentials && Object.hasOwn(credentials, scheme)
      ? credentials[scheme].trim() || undefined
      : undefined;
  }

  function changeLanguage(value: ClientLanguage) {
    setLanguage(value);
    localStorage.setItem('porterman-client-language', value);
  }

  function openClient(fragment: string) {
    setClientLoaded(true);
    setClientTarget(fragment);
  }

  function openLink(link: OperationLink) {
    const fragment = reference?.linkTarget(link);
    if (fragment) openClient(fragment);
  }

  useEffect(() => {
    const controller = new AbortController();

    void loadReference(controller.signal).then(
      (reference) => {
        if (!controller.signal.aborted) setState({ status: 'ready', reference });
      },
      () => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      },
    );

    return () => controller.abort();
  }, []);

  useEffect(() => {
    function syncSelection() {
      setSelection({ fragment: window.location.hash || introductionFragment, focus: false });
    }

    window.addEventListener('hashchange', syncSelection);
    return () => window.removeEventListener('hashchange', syncSelection);
  }, []);

  useEffect(() => {
    if (selection.focus) {
      (model ? activeModelRef.current : headingRef.current)?.focus();
    }
  }, [model, selection]);

  function selectSection(fragment: string, focus = true) {
    if (fragment !== window.location.hash) {
      window.history.pushState(null, '', fragment);
    }
    setSelection({ fragment, focus });
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center border border-neutral-700 bg-black font-mono text-xs font-semibold tracking-tight text-white"
            >
              &gt;_
            </span>
            <span className="min-w-0 truncate text-sm font-semibold tracking-tight sm:text-base">
              {reference?.title ?? 'Porterman API'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {reference && (
              <span className="hidden border px-2 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline">
                OpenAPI <span className="text-foreground">{reference.version}</span>
              </span>
            )}
            <ThemePicker />
          </div>
        </div>
      </header>

      <div
        className="lg:grid lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-cols-[var(--reference-sidebar-width)_minmax(0,1fr)]"
        style={{ '--reference-sidebar-width': sidebarWidth + 'px' } as CSSProperties}
      >
        {reference && (
          <div className="contents lg:sticky lg:top-14 lg:block lg:min-w-0 lg:self-start">
            <EndpointIndex
              groups={reference.groups}
              count={reference.endpointCount}
              introduction={introduction}
              current={operation}
              tag={tag}
              models={reference.models}
              modelsView={modelsView}
              currentModel={model?.name}
              onSelect={selectSection}
              onTest={() => {
                const first = operation ?? reference.entries[0];
                if (first) openClient(endpointFragment(first));
              }}
            />
            <div
              role="separator"
              aria-label="Resize sidebar"
              aria-orientation="vertical"
              aria-valuemin={SIDEBAR_MIN_WIDTH}
              aria-valuemax={SIDEBAR_MAX_WIDTH}
              aria-valuenow={sidebarWidth}
              tabIndex={0}
              className="absolute inset-y-0 -end-1 z-10 hidden w-2 cursor-col-resize touch-none hover:bg-primary/30 focus-visible:bg-primary/30 xl:pointer-fine:block"
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                sidebarDrag.current = { start: event.clientX, width: sidebarWidth };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const { start, width } = sidebarDrag.current;
                setSidebarWidth(clampSidebarWidth(width + event.clientX - start));
              }}
              onKeyDown={(event) => {
                const step = event.key === 'ArrowLeft' ? -16 : event.key === 'ArrowRight' ? 16 : 0;
                if (!step) return;
                event.preventDefault();
                setSidebarWidth((width) => clampSidebarWidth(width + step));
              }}
            />
          </div>
        )}
        <main className="min-w-0 px-4 pt-5 pb-10 sm:px-6 lg:col-start-2 lg:px-7 lg:pt-6">
          {state.status === 'loading' && (
            <p role="status" className="text-sm text-muted-foreground">
              Loading API reference…
            </p>
          )}
          {state.status === 'error' && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-card px-4 py-3 text-sm"
            >
              Could not load the API reference. Reload the page to try again.
            </p>
          )}
          {reference && introduction && (
            <ReferenceIntroduction
              reference={reference}
              headingRef={headingRef}
              serverSelection={serverSelection}
              onServerChange={setServerSelection}
              tokens={environmentTokens}
              onTokenChange={(name, token) =>
                setTokens((current) => ({
                  ...current,
                  [environment]: { ...current[environment], [name]: token },
                }))
              }
              language={language}
              onLanguageChange={changeLanguage}
            />
          )}
          {reference && modelsView && (
            <ModelBrowser
              names={reference.models}
              current={model}
              missing={selection.fragment !== modelsFragment && !model}
              headingRef={headingRef}
              activeRef={activeModelRef}
              onSelect={selectSection}
            />
          )}
          {reference && tagView && (
            <ReferenceTag tag={tag} headingRef={headingRef} onSelect={selectSection} />
          )}
          {reference && componentsView && (
            <ComponentBrowser
              source={reference.document.components}
              fragment={selection.fragment}
              headingRef={headingRef}
            />
          )}
          {operation && (
            <OperationPreview
              key={endpointFragment(operation)}
              operation={operation}
              headingRef={headingRef}
              bearerToken={tokenFor(operation, operation.baseUrl)}
              language={language}
              onLanguageChange={changeLanguage}
              onTest={openClient}
              onFollow={openLink}
            />
          )}
          {reference &&
            !introduction &&
            !modelsView &&
            !tagView &&
            !componentsView &&
            !operation && (
              <p className="text-sm text-muted-foreground">This document has no HTTP endpoints.</p>
            )}
        </main>
      </div>
      {reference && clientLoaded && (
        <ApiClient
          fragment={clientTarget}
          entries={reference.entries}
          operationAt={(fragment) => reference.operationAt(fragment, serverSelection)}
          linkTarget={reference.linkTarget}
          tokenFor={tokenFor}
          documentUrl={reference.documentUrl}
          language={language}
          onLanguageChange={changeLanguage}
          onSelect={setClientTarget}
          onClose={() => setClientTarget(null)}
        />
      )}
    </>
  );
}

export default Core;
