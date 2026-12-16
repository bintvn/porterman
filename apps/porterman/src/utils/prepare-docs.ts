import { escapeHtmlAttr } from './escape-html-attr.utils.js';
import { createLocalRunner, type LocalRunnerOptions } from './local-runner.js';

export interface DocsRouterOptions {
  path: string;
  html: string;
  localRunner?: LocalRunnerOptions;
}

export function prepareDocs({ path, html, localRunner }: DocsRouterOptions) {
  const assetPrefix = path.endsWith('/') ? path : `${path}/`;
  const safeAssetPrefix = escapeHtmlAttr(assetPrefix);
  // Resolve the bundled assets under the mount even when the page URL has no trailing slash.
  const scopedHtml = html.replace(
    /(<(?:script|link)\b[^>]*?\s(?:src|href)=)(["'])\.\/(favicon\.ico|theme-init\.js|assets\/[^"']+)\2/gi,
    (_match, attribute: string, quote: string, file: string) =>
      `${attribute}${quote}${safeAssetPrefix}${file}${quote}`,
  );

  const runner = localRunner ? createLocalRunner(path, localRunner) : undefined;
  const runnerUrl = runner?.endpoint ?? '';
  const meta = `<meta name="porterman-runner-url" content="${escapeHtmlAttr(runnerUrl)}" />`;

  return {
    html: scopedHtml.replace(/<\/head>/i, () => `  ${meta}\n</head>`),
    assetPrefix,
    runner,
  };
}
