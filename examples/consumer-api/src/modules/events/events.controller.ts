import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { BaseController } from '../../core/base.controller.ts';
import { requireRole } from '../../core/http.ts';
import type { Claims } from '../../core/models.ts';
import { eventsSchemas as schema } from './events.schema.ts';
import type { EventsService } from './events.service.ts';

export class EventsController extends BaseController<EventsService> {
  readonly name = 'events';

  listWebhooks = this.handle(schema.listWebhooks, this.service.listWebhooks.bind(this.service));

  createWebhook = this.handle(schema.createWebhook, this.service.createWebhook.bind(this.service));

  listAuditLogs = this.handle(schema.listAuditLogs, this.service.listAuditLogs.bind(this.service));

  streamRealtimeEvents = this.handle(schema.streamRealtimeEvents, (_input, response) => {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    this.service.subscribe(response);
  });

  exportTransactionsJsonl = this.handle(
    schema.exportTransactionsJsonl,
    async ({ claims }: { claims: Claims }, response) => {
      requireRole(claims, 'admin', 'merchant');
      response.writeHead(200, { 'Content-Type': 'application/jsonl' });
      await pipeline(Readable.from(this.service.exportTransactions()), response);
    },
  );
}
