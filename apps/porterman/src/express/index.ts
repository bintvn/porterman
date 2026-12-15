import type { IncomingMessage, ServerResponse } from 'node:http';
import { getPackage } from '../utils/get-package.js';
import { extname, resolve, sep } from 'node:path';
import { existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

const MIME_TYPES: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

let packageJson: Record<string, unknown>;

export const registerRouter = ({ path, html }: { path: string; html: string }) => {
  return async (
    request: Pick<IncomingMessage, 'method'> & { path: string },
    response: Pick<ServerResponse, 'statusCode' | 'setHeader'> & {
      send(body: string | Buffer): void;
    },
    next: () => void,
  ) => {
    if (!packageJson) packageJson = await getPackage();

    const packagePath = resolve('node_modules', packageJson['name'] as string);
    const uiPath = resolve(packagePath, 'dist', 'ui');
    const assetsPath = resolve(uiPath, 'assets');
    const rawIndexHtmlPath = resolve(uiPath, 'index.html');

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

    const relativePath = request.path.replace(/^\/+/, '');
    const filePath = resolve(uiPath, relativePath);

    if (
      filePath.startsWith(uiPath + sep) &&
      filePath !== rawIndexHtmlPath &&
      existsSync(filePath) &&
      statSync(filePath).isFile()
    ) {
      const contentType = MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
      const isHashedAsset = filePath.startsWith(assetsPath + sep);
      const fileBuffer = await readFile(filePath);

      response.statusCode = 200;
      response.setHeader('Content-Type', contentType);
      response.setHeader(
        'Cache-Control',
        isHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
      );
      response.setHeader('X-Powered-By', 'Porterman');
      response.send(fileBuffer);

      return;
    }

    next();
  };
};
