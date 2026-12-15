import BaseModule from '../../core/base.module.ts';
import type { Container } from '../../core/container.ts';
import { CommerceController } from './commerce.controller.ts';
import { CommerceService } from './commerce.service.ts';
import { commerceSchemas } from './commerce.schema.ts';
import createRouter from './commerce.router.ts';

export class CommerceModule extends BaseModule {
  readonly name = 'commerce';
  override readonly schemas = commerceSchemas;
  override readonly service;
  override readonly controller;
  override readonly router;

  constructor(container: Container) {
    super();
    this.service = new CommerceService(container);
    this.controller = new CommerceController(this.service, container);
    this.router = createRouter(this.controller, this.schemas);
  }
}
