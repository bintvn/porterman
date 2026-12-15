import { BadRequestError } from '../../errors.ts';
import type { MinahasaResponse } from 'minahasa';
import { BaseService } from '../../core/base.service.ts';
import type { Claims, Entities, Model } from '../../core/models.ts';
import { now, uid } from '../../core/store.ts';
import { page, requireRole, type Query } from '../../core/http.ts';
import { webhooks } from '../../openapi-components.ts';

export class EventsService extends BaseService {
  readonly name = 'events';

  subscribe(response: MinahasaResponse) {
    if (this.container.draining) {
      response.end();
      return;
    }
    const heartbeat = () => response.write(`id: ${uid()}\nevent: heartbeat\ndata: {}\n\n`);
    const timer = setInterval(heartbeat, 15_000);
    this.container.streams.add(response);
    response.once('close', () => {
      clearInterval(timer);
      this.container.streams.delete(response);
    });
    heartbeat();
  }

  publish(name: string, data: unknown) {
    const message = `id: ${uid()}\nevent: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const response of this.container.streams) response.write(message);
  }

  notification(
    type: string,
    ...[kind, resource, status, callbackUrl]:
      | [kind: 'order', resource: Entities['order'], status: string, callbackUrl?: string]
      | [kind: 'payment', resource: Entities['payment'], status: string]
      | [kind: 'product', resource: Entities['product'], status: string]
  ) {
    const payload = {
      event_id: uid(),
      event_type: type,
      occurred_at: now(),
      data: { resource_id: resource.id, resource_type: kind, status },
    };
    if (callbackUrl) this.container.database.deliveries.enqueue(callbackUrl, payload);
    const owners = new Set([this.container.database.ownerOf(kind, resource.id)]);
    const order =
      kind === 'order'
        ? resource
        : kind === 'payment'
          ? this.container.database.get('order', resource.order_id)
          : null;
    for (const item of order?.items ?? [])
      owners.add(this.container.database.ownerOf('product', item.product_id));
    for (const { owner, value: hook } of this.container.database.entries('webhook')) {
      if (
        hook.is_active &&
        hook.events.some((event) => event === type) &&
        (owners.has(owner) ||
          (owner && this.container.database.get('user', owner)?.role === 'admin'))
      )
        this.container.database.deliveries.enqueue(hook.url, payload);
    }
  }

  audit(claims: Claims | null, action: string, target: string, ip: string | undefined) {
    if (!claims) return;
    this.container.database.put('audit', {
      id: uid(),
      actor_id: claims.sub,
      action,
      target_resource: target,
      ip_address: ip || '',
      created_at: now(),
    });
  }

  *exportTransactions() {
    for (const payment of this.container.database.list('payment')) {
      if (payment.status !== 'succeeded') continue;
      const order = this.container.database.get('order', payment.order_id);
      if (order) {
        yield (
          JSON.stringify({
            transaction_id: payment.id,
            order_number: order.order_number,
            gross_amount: payment.amount,
            net_amount: payment.amount,
            currency: payment.currency,
            settled_at: order.created_at,
          }) + '\n'
        );
      }
    }
  }

  listWebhooks({ claims: c }: { claims: Claims }) {
    return c.role === 'admin'
      ? this.container.database.list('webhook')
      : this.container.database.list('webhook', c.sub);
  }

  createWebhook({ body: b, claims: c }: { body: Model<'WebhookInput'>; claims: Claims }) {
    requireRole(c, 'admin', 'merchant');
    if (!this.container.database.deliveries.allows(b.url))
      throw new BadRequestError('Webhook URL is not configured for delivery');
    if (!b.events.length || b.events.some((event) => !Object.hasOwn(webhooks, event)))
      throw new BadRequestError('Unknown webhook event');
    return this.container.database.put('webhook', { id: uid(), ...b, is_active: true }, c.sub);
  }

  listAuditLogs({ query: q, claims: c }: { query: Query; claims: Claims }) {
    requireRole(c, 'admin');
    return page(
      this.container.database
        .list('audit')
        .filter(
          (x) =>
            (!q['actor_id'] || x.actor_id === q['actor_id']) &&
            (!q['action'] || x.action === q['action']) &&
            (!q['from'] || x.created_at >= q['from']) &&
            (!q['to'] || x.created_at <= q['to']),
        ),
      q,
    );
  }
}
