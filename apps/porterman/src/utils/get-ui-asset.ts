import { existsSync, statSync } from 'node:fs';
import { extname, posix, resolve, sep } from 'node:path';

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

export function getUiAsset(uiPath: string, requestPath: string, docsPath: string) {
  const docsDirectory = docsPath.endsWith('/') ? docsPath.slice(0, -1) : posix.dirname(docsPath);
  const paths = [requestPath];

  if (docsDirectory && docsDirectory !== '/' && requestPath.startsWith(`${docsDirectory}/`))
    paths.push(requestPath.slice(docsDirectory.length));

  for (const path of paths) {
    const file = resolve(uiPath, path.replace(/^\/+/, ''));

    if (
      file.startsWith(uiPath + sep) &&
      file !== resolve(uiPath, 'index.html') &&
      existsSync(file) &&
      statSync(file).isFile()
    ) {
      return {
        file,
        contentType: mimeTypes[extname(file).toLowerCase()] ?? 'application/octet-stream',
        cacheControl: file.startsWith(resolve(uiPath, 'assets') + sep)
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
      };
    }
  }

  return undefined;
}
