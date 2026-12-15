import type { Plugin, PreviewServer, ViteDevServer } from 'vite';
import pkg from '../porterman/package.json' with { type: 'json' };
import { createLocalRunner } from '../porterman/src/utils/local-runner.ts';

const defaultOrigins = [3000, 3001, 8000, 8080, 9000].flatMap((port) =>
  ['localhost', '127.0.0.1', '[::1]'].map((host) => `http://${host}:${port}`),
);

export function localRunner(): Plugin {
  const configured = process.env.PORTERMAN_TEST_ORIGINS?.split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const runner = createLocalRunner('/', {
    allowedOrigins: configured?.length ? configured : defaultOrigins,
  });
  const install = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use((request, response, next) => {
      if (!request.url?.split('?')[0]?.endsWith(runner.endpoint)) return next();
      void runner.handle(request, response, pkg.version);
    });
  };

  return {
    name: 'porterman-docs-local-runner',
    configureServer: install,
    configurePreviewServer: install,
  };
}
