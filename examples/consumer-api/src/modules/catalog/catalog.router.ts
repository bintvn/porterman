import { Router } from 'minahasa';
import { validatePathEncoding } from '../../middlewares.ts';
import type { CatalogController } from './catalog.controller.ts';
import type { CatalogModule } from './index.ts';

export default function createRouter(
  controller: CatalogController,
  schema: CatalogModule['schemas'],
) {
  const router = new Router();

  router.get('/categories', {
    openapi: schema.listCategories,
    middleware: [validatePathEncoding],
    handler: controller.listCategories,
  });

  router.post('/categories', {
    openapi: schema.createCategory,
    middleware: [validatePathEncoding],
    handler: controller.createCategory,
  });

  router.put('/categories/:categoryId', {
    openapi: schema.updateCategory,
    middleware: [validatePathEncoding],
    handler: controller.updateCategory,
  });

  router.get('/products', {
    openapi: schema.listProducts,
    middleware: [validatePathEncoding],
    handler: controller.listProducts,
  });

  router.post('/products', {
    openapi: schema.createProduct,
    middleware: [validatePathEncoding],
    handler: controller.createProduct,
  });

  router.query('/products/search', {
    openapi: schema.queryProducts,
    middleware: [validatePathEncoding],
    handler: controller.queryProducts,
  });

  router.get('/products/:productId', {
    openapi: schema.getProductById,
    middleware: [validatePathEncoding],
    handler: controller.getProductById,
  });

  router.put('/products/:productId', {
    openapi: schema.replaceProduct,
    middleware: [validatePathEncoding],
    handler: controller.replaceProduct,
  });

  router.patch('/products/:productId', {
    openapi: schema.patchProduct,
    middleware: [validatePathEncoding],
    handler: controller.patchProduct,
  });

  router.route('PURGE', '/products/:productId/cache', {
    openapi: schema.purgeProductCache,
    middleware: [validatePathEncoding],
    handler: controller.purgeProductCache,
  });

  router.get('/warehouses', {
    openapi: schema.listWarehouses,
    middleware: [validatePathEncoding],
    handler: controller.listWarehouses,
  });

  router.post('/warehouses', {
    openapi: schema.createWarehouse,
    middleware: [validatePathEncoding],
    handler: controller.createWarehouse,
  });

  router.get('/inventory/:productId', {
    openapi: schema.getProductInventory,
    middleware: [validatePathEncoding],
    handler: controller.getProductInventory,
  });

  router.post('/inventory/:productId/adjust', {
    openapi: schema.adjustProductInventory,
    middleware: [validatePathEncoding],
    handler: controller.adjustProductInventory,
  });

  return router;
}
