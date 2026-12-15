import { Router } from 'minahasa';
import { validatePathEncoding } from '../../middlewares.ts';
import type { EventsController } from './events.controller.ts';
import type { EventsModule } from './index.ts';

export default function createRouter(
  controller: EventsController,
  schema: EventsModule['schemas'],
) {
  const router = new Router();

  router.get('/webhooks', {
    openapi: schema.listWebhooks,
    middleware: [validatePathEncoding],
    handler: controller.listWebhooks,
  });

  router.post('/webhooks', {
    openapi: schema.createWebhook,
    middleware: [validatePathEncoding],
    handler: controller.createWebhook,
  });

  router.get('/events/stream', {
    openapi: schema.streamRealtimeEvents,
    middleware: [validatePathEncoding],
    handler: controller.streamRealtimeEvents,
  });

  router.get('/reports/transactions/export', {
    openapi: schema.exportTransactionsJsonl,
    middleware: [validatePathEncoding],
    handler: controller.exportTransactionsJsonl,
  });

  router.get('/audit-logs', {
    openapi: schema.listAuditLogs,
    middleware: [validatePathEncoding],
    handler: controller.listAuditLogs,
  });

  return router;
}
