import { BaseController } from '../../core/base.controller.ts';
import { commerceSchemas as schema } from './commerce.schema.ts';
import type { CommerceService } from './commerce.service.ts';

export class CommerceController extends BaseController<CommerceService> {
  readonly name = 'commerce';

  getCart = this.handle(schema.getCart, this.service.getCart.bind(this.service));

  addCartItem = this.handle(schema.addCartItem, this.service.addCartItem.bind(this.service));

  updateCartItemQuantity = this.handle(
    schema.updateCartItemQuantity,
    this.service.updateCartItemQuantity.bind(this.service),
  );

  listOrders = this.handle(schema.listOrders, this.service.listOrders.bind(this.service));

  createOrder = this.handle(schema.createOrder, this.service.createOrder.bind(this.service));

  queryOrders = this.handle(schema.queryOrders, this.service.queryOrders.bind(this.service));

  getOrderById = this.handle(schema.getOrderById, this.service.getOrderById.bind(this.service));

  updateOrderStatus = this.handle(
    schema.updateOrderStatus,
    this.service.updateOrderStatus.bind(this.service),
  );

  cancelOrder = this.handle(schema.cancelOrder, this.service.cancelOrder.bind(this.service));

  createPaymentIntent = this.handle(
    schema.createPaymentIntent,
    this.service.createPaymentIntent.bind(this.service),
  );

  getPaymentStatus = this.handle(
    schema.getPaymentStatus,
    this.service.getPaymentStatus.bind(this.service),
  );

  refundPayment = this.handle(schema.refundPayment, this.service.refundPayment.bind(this.service));

  getShipmentTracking = this.handle(
    schema.getShipmentTracking,
    this.service.getShipmentTracking.bind(this.service),
  );

  createShipment = this.handle(
    schema.createShipment,
    this.service.createShipment.bind(this.service),
  );

  listProductReviews = this.handle(
    schema.listProductReviews,
    this.service.listProductReviews.bind(this.service),
  );

  createProductReview = this.handle(
    schema.createProductReview,
    this.service.createProductReview.bind(this.service),
  );

  validatePromoCode = this.handle(
    schema.validatePromoCode,
    this.service.validatePromoCode.bind(this.service),
  );
}
