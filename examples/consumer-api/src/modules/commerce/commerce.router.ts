import { Router } from 'minahasa';
import { validatePathEncoding } from '../../middlewares.ts';
import type { CommerceController } from './commerce.controller.ts';
import type { CommerceModule } from './index.ts';

export default function createRouter(
  controller: CommerceController,
  schema: CommerceModule['schemas'],
) {
  const router = new Router();

  router.get('/cart', {
    openapi: schema.getCart,
    middleware: [validatePathEncoding],
    handler: controller.getCart,
  });

  router.post('/cart/items', {
    openapi: schema.addCartItem,
    middleware: [validatePathEncoding],
    handler: controller.addCartItem,
  });

  router.patch('/cart/items/:itemId', {
    openapi: schema.updateCartItemQuantity,
    middleware: [validatePathEncoding],
    handler: controller.updateCartItemQuantity,
  });

  router.get('/orders', {
    openapi: schema.listOrders,
    middleware: [validatePathEncoding],
    handler: controller.listOrders,
  });

  router.post('/orders', {
    openapi: schema.createOrder,
    middleware: [validatePathEncoding],
    handler: controller.createOrder,
  });

  router.query('/orders/search', {
    openapi: schema.queryOrders,
    middleware: [validatePathEncoding],
    handler: controller.queryOrders,
  });

  router.get('/orders/:orderId', {
    openapi: schema.getOrderById,
    middleware: [validatePathEncoding],
    handler: controller.getOrderById,
  });

  router.patch('/orders/:orderId/status', {
    openapi: schema.updateOrderStatus,
    middleware: [validatePathEncoding],
    handler: controller.updateOrderStatus,
  });

  router.post('/orders/:orderId/cancel', {
    openapi: schema.cancelOrder,
    middleware: [validatePathEncoding],
    handler: controller.cancelOrder,
  });

  router.post('/payments/intent', {
    openapi: schema.createPaymentIntent,
    middleware: [validatePathEncoding],
    handler: controller.createPaymentIntent,
  });

  router.get('/payments/:paymentId', {
    openapi: schema.getPaymentStatus,
    middleware: [validatePathEncoding],
    handler: controller.getPaymentStatus,
  });

  router.post('/payments/:paymentId/refund', {
    openapi: schema.refundPayment,
    middleware: [validatePathEncoding],
    handler: controller.refundPayment,
  });

  router.get('/shipments/:shipmentId', {
    openapi: schema.getShipmentTracking,
    middleware: [validatePathEncoding],
    handler: controller.getShipmentTracking,
  });

  router.post('/shipments', {
    openapi: schema.createShipment,
    middleware: [validatePathEncoding],
    handler: controller.createShipment,
  });

  router.get('/products/:productId/reviews', {
    openapi: schema.listProductReviews,
    middleware: [validatePathEncoding],
    handler: controller.listProductReviews,
  });

  router.post('/products/:productId/reviews', {
    openapi: schema.createProductReview,
    middleware: [validatePathEncoding],
    handler: controller.createProductReview,
  });

  router.post('/promotions/validate', {
    openapi: schema.validatePromoCode,
    middleware: [validatePathEncoding],
    handler: controller.validatePromoCode,
  });

  return router;
}
