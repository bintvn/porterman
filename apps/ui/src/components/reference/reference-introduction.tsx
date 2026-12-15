import type { Ref } from 'react';
import { ClientLibraries } from '@/components/reference/client-libraries';
import { OpenApiSource } from '@/components/reference/openapi-source';
import type { ClientLanguage } from '@/lib/client-snippets';
import { OpenApiDownload } from '@/components/reference/openapi-download';
import { ReferenceAuthentication } from '@/components/reference/reference-authentication';
import { ReferenceLinks } from '@/components/reference/reference-links';
import { ReferenceServer } from '@/components/reference/reference-server';
import { ReferenceText } from '@/components/reference/reference-text';
import type { ReferenceIntroduction as Introduction } from '@/lib/openapi-reference';
import type { ServerSelection } from '@/lib/openapi-servers';

interface ReferenceIntroductionProps {
  reference: Introduction;
  headingRef: Ref<HTMLHeadingElement>;
  serverSelection: ServerSelection;
  onServerChange: (selection: ServerSelection) => void;
  tokens: Record<string, string>;
  onTokenChange: (name: string, token: string) => void;
  language: ClientLanguage;
  onLanguageChange: (language: ClientLanguage) => void;
}

export function ReferenceIntroduction({
  reference,
  headingRef,
  serverSelection,
  onServerChange,
  tokens,
  onTokenChange,
  language,
  onLanguageChange,
}: ReferenceIntroductionProps) {
  return (
    <article className="grid min-w-0 gap-5 min-[1120px]:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] min-[1120px]:gap-x-6">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          {reference.apiVersion && (
            <span className="border bg-card px-1.5 py-0.5">{reference.apiVersion}</span>
          )}
          <span className="border bg-card px-1.5 py-0.5">OpenAPI {reference.version}</span>
        </div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-28 text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl lg:scroll-mt-20"
        >
          {reference.title}
        </h1>
        <OpenApiDownload
          documentUrl={reference.documentUrl}
          documentSource={reference.documentSource}
        />
        {reference.summary && (
          <p className="mt-4 max-w-prose text-sm font-medium">{reference.summary}</p>
        )}
        {reference.description && (
          <p className="mt-4 max-w-prose text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-muted-foreground">
            <ReferenceText text={reference.description} />
          </p>
        )}
        <div className="mt-4">
          <OpenApiSource source={reference.document} />
        </div>
      </div>
      <div className="grid min-w-0 content-start gap-3">
        <ReferenceLinks links={reference.links} />
        <ReferenceServer
          servers={reference.servers}
          documentUrl={reference.documentUrl}
          selection={serverSelection}
          onChange={onServerChange}
        />
        <ReferenceAuthentication
          authentication={reference.authentication}
          tokens={tokens}
          onTokenChange={onTokenChange}
        />
        <ClientLibraries language={language} onChange={onLanguageChange} />
      </div>
    </article>
  );
}
