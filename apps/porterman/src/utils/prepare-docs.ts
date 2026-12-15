import { escapeHtmlAttr } from './escape-html-attr.utils.js';
import { createLocalRunner, type LocalRunnerOptions } from './local-runner.js';

export interface DocsRouterOptions {
  path: string;
  html: string;
  localRunner?: LocalRunnerOptions;
}

export function prepareDocs({ path, html, localRunner }: DocsRouterOptions) {
  const runner = localRunner ? createLocalRunner(path, localRunner) : undefined;
  const runnerUrl = runner?.endpoint.slice(path.lastIndexOf('/') + 1) ?? '';
  const meta = `<meta name="porterman-runner-url" content="${escapeHtmlAttr(runnerUrl)}" />`;

  return { html: html.replace(/<\/head>/i, () => `  ${meta}\n</head>`), runner };
}
