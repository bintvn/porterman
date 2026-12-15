import type { MinahasaResponse } from 'minahasa';
import type BaseModule from './base.module.ts';
import type { ModuleRegistry } from '../registry.ts';
import { Store } from './store.ts';

export type Container = {
  [K in keyof ModuleRegistry]: InstanceType<ModuleRegistry[K]>;
} & ReturnType<typeof createResources>;

export function createResources(directory?: string) {
  const database = directory === undefined ? undefined : new Store(directory);
  const streams = new Set<MinahasaResponse>();
  let draining = false;

  return {
    get database() {
      if (!database) throw new Error('Consumer database requires a data directory.');
      return database;
    },
    streams,
    get draining() {
      return draining;
    },
    closeStreams() {
      draining = true;
      for (const response of streams) response.end();
    },
    async close() {
      await database?.close();
    },
  };
}

export function createContainer(moduleRegistry: ModuleRegistry, resources = createResources()) {
  const instances = new Map<keyof ModuleRegistry, BaseModule>();
  const initializing = new Set<keyof ModuleRegistry>();
  const container = Object.create(resources) as Container;

  for (const key of Object.keys(moduleRegistry) as (keyof ModuleRegistry)[]) {
    Object.defineProperty(container, key, {
      enumerable: true,
      get() {
        const cached = instances.get(key);
        if (cached) return cached;
        if (initializing.has(key)) {
          throw new Error(
            `Circular dependency terdeteksi saat inisialisasi module "${key}". ` +
              `Akses module lain di dalam method, bukan di dalam constructor.`,
          );
        }
        const ModuleClass = moduleRegistry[key];
        initializing.add(key);
        try {
          const instance = new ModuleClass(container);
          instances.set(key, instance);
          return instance;
        } finally {
          initializing.delete(key);
        }
      },
    });
  }

  return container;
}
