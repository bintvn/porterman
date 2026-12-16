import type { MinahasaRequest, MinahasaResponse, NextFunction } from 'minahasa';
import { getPackage } from '../utils/get-package.js';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { getUiAsset } from '../utils/get-ui-asset.js';
import { prepareDocs, type DocsRouterOptions } from '../utils/prepare-docs.js';

let packageJson: Record<string, unknown>;

export const registerRouter = (options: DocsRouterOptions) => {
  const { path } = options;
  const { html, assetPrefix, runner } = prepareDocs(options);

  return async (request: MinahasaRequest, response: MinahasaResponse, next: NextFunction) => {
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
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Powered-By': 'Porterman',
      });
      response.send(html);

      return;
    }

    const uiPath = resolve('node_modules', packageJson['name'] as string, 'dist', 'ui');
    const asset = getUiAsset(uiPath, request.path, assetPrefix);

    if (asset) {
      const fileBuffer = await readFile(asset.file);

      response.writeHead(200, {
        'Content-Type': asset.contentType,
        'Cache-Control': asset.cacheControl,
        'X-Powered-By': 'Porterman',
      });
      response.send(fileBuffer);

      return;
    }

    next();
  };
};
