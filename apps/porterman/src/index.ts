import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { getPackage } from './utils/get-package.js';
import { escapeHtmlAttr } from './utils/escape-html-attr.utils.js';

export type GenerateHtmlOptions = {
  openapiSpecUrl: string;
};

let packageJson: Record<string, unknown>;

export const generateHtml = async (options: GenerateHtmlOptions) => {
  if (!packageJson) packageJson = await getPackage();

  const packagePath = resolve('node_modules', packageJson['name'] as string);
  const htmlPath = join(packagePath, 'dist', 'ui', 'index.html');

  if (!existsSync(htmlPath)) throw new Error(`UI HTML is not found at ${htmlPath}`);

  const html = await readFile(htmlPath, 'utf8');
  const safeUrl = escapeHtmlAttr(options.openapiSpecUrl);
  const metaTag = `<meta name="openapi-url" content="${safeUrl}" />`;

  return html.replace(/<\/head>/i, `  ${metaTag}\n</head>`);
};
