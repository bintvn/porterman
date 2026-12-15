import BaseModule from '../../core/base.module.ts';
import type { Container } from '../../core/container.ts';
import { EventsController } from './events.controller.ts';
import { EventsService } from './events.service.ts';
import { eventsSchemas } from './events.schema.ts';
import createRouter from './events.router.ts';

export class EventsModule extends BaseModule {
  readonly name = 'events';
  override readonly schemas = eventsSchemas;
  override readonly service;
  override readonly controller;
  override readonly router;

  constructor(container: Container) {
    super();
    this.service = new EventsService(container);
    this.controller = new EventsController(this.service, container);
    this.router = createRouter(this.controller, this.schemas);
  }
}
