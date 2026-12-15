import { SecretInput } from '@/components/ui/secret-input';
import { ChevronRightIcon, LockKeyholeIcon } from 'lucide-react';
import { ReferenceText } from '@/components/reference/reference-text';
import type { AuthenticationPreview } from '@/lib/openapi-reference';

interface ReferenceAuthenticationProps {
  authentication: AuthenticationPreview;
  tokens: Record<string, string>;
  onTokenChange: (name: string, token: string) => void;
}

export function ReferenceAuthentication({
  authentication,
  tokens,
  onTokenChange,
}: ReferenceAuthenticationProps) {
  const { schemes, required } = authentication;
  const status = schemes.length === 0 ? 'Public' : required ? 'Required' : 'Optional';
  const hasBearer = schemes.some(({ bearer }) => bearer);

  return (
    <section aria-label="Authentication" className="min-w-0 border">
      <h2 className="flex items-center gap-2 border-b bg-card px-3 py-2 text-sm font-medium">
        <LockKeyholeIcon aria-hidden="true" className="size-4 text-muted-foreground" />
        Authentication
        <span className="ms-auto border px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground">
          {status}
        </span>
      </h2>
      {schemes.length === 0 && (
        <p className="px-3 py-2.5 text-xs text-muted-foreground">
          No default authentication scheme.
        </p>
      )}
      <div className="divide-y">
        {schemes.map(({ name, label, description, bearer }) => (
          <div key={name}>
            {description ? (
              <details className="group/auth">
                <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 px-3 py-2 text-xs hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground group-open/auth:rotate-90"
                  />
                  <span className="min-w-0 flex-1 font-medium wrap-anywhere">{label}</span>
                  <span className="text-muted-foreground">Details</span>
                </summary>
                <p className="px-3 pb-2.5 text-xs leading-relaxed wrap-anywhere whitespace-pre-line text-muted-foreground">
                  <ReferenceText text={description} />
                </p>
              </details>
            ) : (
              <p className="px-3 py-2.5 text-xs font-medium wrap-anywhere">{label}</p>
            )}
            {bearer && (
              <label className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-2 border-t px-3 py-2.5 text-xs">
                <span className="wrap-anywhere">
                  {schemes.length === 1 ? 'Bearer token' : `${name} token`}
                </span>
                <SecretInput
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Token"
                  value={Object.hasOwn(tokens, name) ? tokens[name] : ''}
                  onChange={(event) => onTokenChange(name, event.currentTarget.value)}
                  className="min-h-9 w-full min-w-0 border bg-background px-2 font-mono text-base focus-visible:outline-2 focus-visible:outline-primary sm:text-xs"
                />
              </label>
            )}
          </div>
        ))}
      </div>
      {hasBearer && (
        <p className="border-t px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          Use <strong>Copy with token</strong> on a protected endpoint. The token clears on reload.
        </p>
      )}
    </section>
  );
}
