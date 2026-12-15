import BaseModule from '../../core/base.module.ts';
import type { Container } from '../../core/container.ts';
import { CatalogController } from './catalog.controller.ts';
import { CatalogService } from './catalog.service.ts';
import { catalogSchemas } from './catalog.schema.ts';
import createRouter from './catalog.router.ts';

export class CatalogModule extends BaseModule {
  readonly name = 'catalog';
  override readonly schemas = catalogSchemas;
  override readonly service;
  override readonly controller;
  override readonly router;

  constructor(container: Container) {
    super();
    this.service = new CatalogService(container);
    this.controller = new CatalogController(this.service, container);
    this.router = createRouter(this.controller, this.schemas);
  }
}
