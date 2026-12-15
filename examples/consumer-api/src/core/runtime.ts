import { fileURLToPath } from 'node:url';
import { createResources } from './container.ts';
import { prepareDataDirectory } from './data-directory.ts';

type Resources = ReturnType<typeof createResources>;
const runtimeKey = Symbol.for('@porterman-monorepo/api-consumer/runtime');
const runtimeCache = globalThis as typeof globalThis & { [runtimeKey]?: Resources };

export async function loadConsumerResources() {
  const production = process.env['MINAHASA_PRODUCTION'] === 'true';
  const development = process.env['MINAHASA_DEV'] === 'true';

  if (!production && !development) return;

  const cached = runtimeCache[runtimeKey];
  if (cached) return cached;
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const resources = createResources(await prepareDataDirectory(root));
  runtimeCache[runtimeKey] = resources;
  registerShutdown(resources);
  return resources;
}

function registerShutdown(resources: Resources) {
  const shutdown = () => {
    process.off('SIGINT', shutdown);
    process.off('SIGTERM', shutdown);
    resources.closeStreams();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  process.once('beforeExit', () => {
    void resources.close().catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
  });
}
