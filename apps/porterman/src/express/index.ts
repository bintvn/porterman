import type { IncomingMessage, ServerResponse } from 'node:http';
import { getPackage } from '../utils/get-package.js';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { getUiAsset } from '../utils/get-ui-asset.js';
import { prepareDocs, type DocsRouterOptions } from '../utils/prepare-docs.js';

let packageJson: Record<string, unknown>;

export const registerRouter = (options: DocsRouterOptions) => {
  const { path } = options;
  const { html, assetPrefix, runner } = prepareDocs(options);

  return async (
    request: IncomingMessage & { path: string },
    response: ServerResponse & {
      send(body: string | Buffer): void;
    },
    next: () => void,
  ) => {
    if (!packageJson) packageJson = await getPackage();

    if (runner && request.path === runner.endpoint) {
      await runner.handle(request, response, String(packageJson['version']));

      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      next();

      return;
    }

    if (request.path === path) {
      response.statusCode = 200;
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.setHeader('X-Powered-By', 'Porterman');
      response.send(html);

      return;
    }

    const uiPath = resolve('node_modules', packageJson['name'] as string, 'dist', 'ui');
    const asset = getUiAsset(uiPath, request.path, assetPrefix);

    if (asset) {
      const fileBuffer = await readFile(asset.file);

      response.statusCode = 200;
      response.setHeader('Content-Type', asset.contentType);
      response.setHeader('Cache-Control', asset.cacheControl);
      response.setHeader('X-Powered-By', 'Porterman');
      response.send(fileBuffer);

      return;
    }

    next();
  };
};
