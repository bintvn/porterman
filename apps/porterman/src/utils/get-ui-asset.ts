import { existsSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';

const mimeTypes: Record<string, string> = {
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

export function getUiAsset(uiPath: string, requestPath: string, assetPrefix: string) {
  if (!requestPath.startsWith(assetPrefix)) return undefined;

  const file = resolve(uiPath, requestPath.slice(assetPrefix.length));

  if (
    !file.startsWith(uiPath + sep) ||
    file === resolve(uiPath, 'index.html') ||
    !existsSync(file) ||
    !statSync(file).isFile()
  ) {
    return undefined;
  }

  return {
    file,
    contentType: mimeTypes[extname(file).toLowerCase()] ?? 'application/octet-stream',
    cacheControl: file.startsWith(resolve(uiPath, 'assets') + sep)
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  };
}
