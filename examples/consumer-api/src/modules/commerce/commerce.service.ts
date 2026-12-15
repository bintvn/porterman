import { BadRequestError, NotFoundError } from '../../errors.ts';
import { randomBytes } from 'node:crypto';
import { BaseService } from '../../core/base.service.ts';
import type { Claims, Model } from '../../core/models.ts';
import { now, uid } from '../../core/store.ts';
import { page, requireRole, type Query } from '../../core/http.ts';

export class CommerceService extends BaseService {
  readonly name = 'commerce';

  getCart({ claims: c }: { claims: Claims }) {
    return this.cart(c.sub);
  }

  addCartItem({ body: b, claims: c }: { body: Model<'AddCartItemRequest'>; claims: Claims }) {
    const product = this.container.database.need('product', b.product_id);
    const current = this.cart(c.sub);
    if (current.items.length && current.currency !== product.currency)
      throw new BadRequestError('Mixed currencies are not supported');
    const item = current.items.find((x) => x.product_id === product.id);
    if (item) item.quantity += b.quantity;
    else
      current.items.push({
        id: uid(),
        product_id: product.id,
        product_name: product.name,
        quantity: b.quantity,
        unit_price: product.price,
      });
    current.currency = product.currency;
    return this.saveCart(current, c.sub);
  }

  updateCartItemQuantity({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'itemId', string>;
    body: Model<'UpdateCartItemRequest'>;
    claims: Claims;
  }) {
    const current = this.cart(c.sub),
      item = current.items.find((x) => x.id === p.itemId);
    if (!item) throw new NotFoundError('Cart item not found');
    if (b.quantity === 0) current.items = current.items.filter((x) => x.id !== p.itemId);
    else item.quantity = b.quantity;
    return this.saveCart(current, c.sub);
  }

  listOrders({ query: q, claims: c }: { query: Query; claims: Claims }) {
    return page(
      (c.role === 'admin'
        ? this.container.database.list('order')
        : this.container.database.list('order', c.sub)
      ).filter((x) => !q['status'] || x.status === q['status']),
      q,
    );
  }

  createOrder({ body: b, claims: c }: { body: Model<'CreateOrderRequest'>; claims: Claims }) {
    if (b.callback_url && !this.container.database.deliveries.allows(b.callback_url))
      throw new BadRequestError('Callback URL is not configured for delivery');
    const order = this.container.database.atomic(() => {
      const current = this.cart(c.sub);
      if (!current.items.length) throw new BadRequestError('Cart is empty');
      const reservations = this.container.catalog.service.reserveOrderStock(current.items);
      const created: Model<'Order'> = {
        id: uid(),
        order_number: 'ORD-' + Date.now() + '-' + randomBytes(3).toString('hex'),
        status: 'pending_payment',
        items: current.items,
        shipping_address: b.shipping_address,
        total_amount:
          current.subtotal - (b.promo_code === 'DEMO10' ? Math.round(current.subtotal * 0.1) : 0),
        currency: current.currency,
        created_at: now(),
      };
      this.container.database.put('order', created, c.sub);
      this.container.database.put('order_delivery', {
        id: created.id,
        reservations,
        callback_url: b.callback_url,
      });
      this.saveCart({ ...current, items: [] }, c.sub);
      this.container.events.service.notification('order.created', 'order', created, created.status);
      return created;
    });
    this.container.events.service.publish('order.updated', order);
    return order;
  }

  queryOrders({ body: b, claims: c }: { body: Model<'OrderSearchQuery'>; claims: Claims }) {
    return page(
      (c.role === 'admin'
        ? this.container.database.list('order')
        : this.container.database.list('order', c.sub)
      ).filter(
        (x) =>
          (!b.statuses?.length || b.statuses.includes(x.status)) &&
          (!b.order_number || x.order_number.includes(b.order_number)) &&
          (!b.date_from || x.created_at >= b.date_from) &&
          (!b.date_to || x.created_at <= b.date_to) &&
          (b.min_total === undefined || x.total_amount >= b.min_total),
      ),
      b,
    );
  }

  getOrderById({ params: p, claims: c }: { params: Record<'orderId', string>; claims: Claims }) {
    return this.container.database.own('order', p.orderId, c);
  }

  updateOrderStatus({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'orderId', string>;
    body: Model<'UpdateOrderStatusRequest'>;
    claims: Claims;
  }) {
    requireRole(c, 'admin', 'merchant');
    const order = this.container.database.atomic(() =>
      this.changeOrderStatus(this.container.database.need('order', p.orderId), b.status),
    );
    this.container.events.service.publish('order.updated', order);
    return order;
  }

  cancelOrder({ params: p, claims: c }: { params: Record<'orderId', string>; claims: Claims }) {
    const order = this.container.database.atomic(() => {
      const current = this.container.database.own('order', p.orderId, c);
      if (current.status === 'cancelled') throw new BadRequestError('Order cannot be cancelled');
      return this.changeOrderStatus(current, 'cancelled');
    });
    this.container.events.service.publish('order.updated', order);
    return order;
  }

  createPaymentIntent({
    body: b,
    claims: c,
  }: {
    body: Model<'PaymentIntentRequest'>;
    claims: Claims;
  }) {
    const { order, payment } = this.container.database.atomic(() => {
      const order = this.container.database.own('order', b.order_id, c);
      if (order.status !== 'pending_payment')
        throw new BadRequestError('Order is not awaiting payment');
      const payment = this.container.database.put(
        'payment',
        {
          id: uid(),
          order_id: order.id,
          amount: order.total_amount,
          currency: order.currency,
          status: 'succeeded',
          method: b.payment_details.method_type,
          checkout_url: null,
        },
        this.container.database.ownerOf('order', order.id),
      );
      this.changeOrderStatus(order, 'paid');
      this.container.events.service.notification(
        'payment.succeeded',
        'payment',
        payment,
        payment.status,
      );
      return { order, payment };
    });
    this.container.events.service.publish('order.updated', order);
    return payment;
  }

  getPaymentStatus({
    params: p,
    claims: c,
  }: {
    params: Record<'paymentId', string>;
    claims: Claims;
  }) {
    return this.container.database.own('payment', p.paymentId, c);
  }

  refundPayment({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'paymentId', string>;
    body: Model<'RefundRequest'>;
    claims: Claims;
  }) {
    requireRole(c, 'admin', 'merchant');
    return this.container.database.atomic(() => {
      const payment = this.container.database.need('payment', p.paymentId);
      const cents = Math.round(b.amount * 100);
      const total = Math.round(payment.amount * 100);
      const refunded =
        (this.container.database.get('refund_total', payment.id)?.cents ?? 0) + cents;
      if (payment.status !== 'succeeded' || cents <= 0 || refunded > total)
        throw new BadRequestError('Invalid refund');
      this.container.database.put('refund_total', { id: payment.id, cents: refunded });
      if (refunded === total) payment.status = 'refunded';
      return this.container.database.put(
        'payment',
        payment,
        this.container.database.ownerOf('payment', payment.id),
      );
    });
  }

  getShipmentTracking({
    params: p,
    claims: c,
  }: {
    params: Record<'shipmentId', string>;
    claims: Claims;
  }) {
    return this.container.database.own('shipment', p.shipmentId, c);
  }

  createShipment({ body: b, claims: c }: { body: Model<'CreateShipmentRequest'>; claims: Claims }) {
    requireRole(c, 'admin', 'merchant');
    const order = this.container.database.need('order', b.order_id);
    return this.container.database.put(
      'shipment',
      {
        id: uid(),
        order_id: order.id,
        carrier: b.carrier,
        tracking_number: `DEMO${randomBytes(6).toString('hex').toUpperCase()}`,
        status: 'label_created',
      },
      this.container.database.ownerOf('order', order.id),
    );
  }

  listProductReviews({
    params: p,
    query: q,
  }: {
    params: Record<'productId', string>;
    query: Query;
  }) {
    this.container.database.need('product', p.productId);
    return page(
      this.container.database.list('review').filter((x) => x.product_id === p.productId),
      q,
    );
  }

  createProductReview({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'productId', string>;
    body: Model<'ReviewInput'>;
    claims: Claims;
  }) {
    this.container.database.need('product', p.productId);
    return this.container.database.put(
      'review',
      { id: uid(), product_id: p.productId, user_id: c.sub, ...b, created_at: now() },
      c.sub,
    );
  }

  validatePromoCode({ body: b }: { body: Model<'PromoValidationRequest'> }) {
    const valid = b.code === 'DEMO10';
    return {
      valid,
      code: b.code,
      discount_amount: valid ? Math.round(b.cart_subtotal * 0.1) : 0,
      message: valid ? 'Promo applied' : 'Unknown promo code',
    };
  }

  private changeOrderStatus(order: Model<'Order'>, status: Model<'Order'>['status']) {
    if (order.status === status) return order;
    if (['cancelled', 'delivered'].includes(order.status))
      throw new BadRequestError('Order status is final');
    const details = this.container.database.get('order_delivery', order.id);
    if (['cancelled', 'delivered'].includes(status) && details) {
      for (const reservation of details.reservations) {
        const stock = this.container.database.need('inventory', reservation.id);
        stock.reserved -= reservation.quantity;
        if (status === 'delivered') stock.quantity -= reservation.quantity;
        this.container.database.put('inventory', stock);
      }
      this.container.database.put('order_delivery', { ...details, reservations: [] });
    }
    order.status = status;
    this.container.database.put('order', order, this.container.database.ownerOf('order', order.id));
    if (details?.callback_url)
      this.container.events.service.notification(
        'order.updated',
        'order',
        order,
        status,
        details.callback_url,
      );
    return order;
  }
  private cart(userId: string) {
    let c = this.container.database.list('cart', userId)[0];
    if (!c)
      c = this.container.database.put(
        'cart',
        { id: uid(), items: [], subtotal: 0, currency: 'IDR' },
        userId,
      );
    return c;
  }
  private saveCart(c: Model<'Cart'>, userId: string) {
    c.subtotal = c.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
    return this.container.database.put('cart', c, userId);
  }
}
