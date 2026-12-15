import { CatalogModule, CommerceModule, EventsModule, IdentityModule } from './modules/index.ts';

export const moduleRegistry = {
  identity: IdentityModule,
  catalog: CatalogModule,
  commerce: CommerceModule,
  events: EventsModule,
};

export type ModuleRegistry = typeof moduleRegistry;
