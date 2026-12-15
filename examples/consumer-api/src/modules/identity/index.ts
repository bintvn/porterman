import BaseModule from '../../core/base.module.ts';
import type { Container } from '../../core/container.ts';
import { IdentityController } from './identity.controller.ts';
import { IdentityService } from './identity.service.ts';
import { identitySchemas } from './identity.schema.ts';
import createRouter from './identity.router.ts';

export class IdentityModule extends BaseModule {
  readonly name = 'identity';
  override readonly schemas = identitySchemas;
  override readonly service;
  override readonly controller;
  override readonly router;

  constructor(container: Container) {
    super();
    this.service = new IdentityService(container);
    this.controller = new IdentityController(this.service, container);
    this.router = createRouter(this.controller, this.schemas);
  }
}
