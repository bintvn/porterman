import { ChevronDownIcon, DownloadIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { getOpenapiSpecUrl } from '@/lib/openapi-url';
import { openapiYaml } from '@/lib/openapi-yaml';

interface OpenApiDownloadProps {
  documentUrl: string;
  documentSource: string;
}

const formats = ['json', 'yaml'] as const;
type Format = (typeof formats)[number];

export function OpenApiDownload({ documentUrl, documentSource }: OpenApiDownloadProps) {
  const id = useId();
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [openMode, setOpenMode] = useState<'hover' | 'click' | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!openMode) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !picker.current?.contains(event.target))
        setOpenMode(null);
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (picker.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpenMode(null);
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [openMode]);

  async function download(format: Format) {
    trigger.current?.focus();
    setOpenMode(null);
    setPending(true);
    setError(false);
    try {
      const specUrl = getOpenapiSpecUrl(documentUrl);
      let source = documentSource;
      if (specUrl !== documentUrl) {
        const response = await fetch(specUrl);
        if (!response.ok) throw new Error(`OpenAPI download returned HTTP ${response.status}`);
        source = await response.text();
      }

      const content = format === 'yaml' ? openapiYaml(source) : source;
      const url = URL.createObjectURL(new Blob([content], { type: `application/${format}` }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `openapi.${format}`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-3">
      <div
        ref={picker}
        className="relative inline-block max-w-full"
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setOpenMode((mode) => mode ?? 'hover');
        }}
        onPointerLeave={() => {
          if (!document.getElementById(id)?.contains(document.activeElement)) {
            setOpenMode((mode) => (mode === 'hover' ? null : mode));
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpenMode(null);
        }}
      >
        <button
          type="button"
          ref={trigger}
          aria-expanded={openMode !== null}
          aria-controls={id}
          onClick={() => setOpenMode((mode) => (mode === 'click' ? null : 'click'))}
          className="flex min-h-9 max-w-full cursor-pointer items-center gap-2 border px-2.5 text-start text-sm hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-muted/40"
        >
          <DownloadIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>Download OpenAPI Document</span>
          <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <div
          id={id}
          role="group"
          aria-label="OpenAPI file format"
          hidden={openMode === null}
          className="absolute inset-s-0 top-full z-10 w-full divide-y border bg-popover text-popover-foreground shadow-lg"
        >
          {formats.map((format) => (
            <button
              key={format}
              type="button"
              onClick={() => void download(format)}
              disabled={pending}
              className="block min-h-9 w-full cursor-pointer px-3 text-start font-mono text-xs hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:text-muted-foreground"
            >
              {format.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          Could not download the OpenAPI document.
        </p>
      )}
    </div>
  );
}
