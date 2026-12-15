import { BaseController } from '../../core/base.controller.ts';
import { catalogSchemas as schema } from './catalog.schema.ts';
import type { CatalogService } from './catalog.service.ts';

export class CatalogController extends BaseController<CatalogService> {
  readonly name = 'catalog';

  listCategories = this.handle(
    schema.listCategories,
    this.service.listCategories.bind(this.service),
  );

  createCategory = this.handle(
    schema.createCategory,
    this.service.createCategory.bind(this.service),
  );

  updateCategory = this.handle(
    schema.updateCategory,
    this.service.updateCategory.bind(this.service),
  );

  listProducts = this.handle(schema.listProducts, this.service.listProducts.bind(this.service));

  createProduct = this.handle(schema.createProduct, this.service.createProduct.bind(this.service));

  queryProducts = this.handle(schema.queryProducts, this.service.queryProducts.bind(this.service));

  getProductById = this.handle(
    schema.getProductById,
    this.service.getProductById.bind(this.service),
  );

  replaceProduct = this.handle(
    schema.replaceProduct,
    this.service.replaceProduct.bind(this.service),
  );

  patchProduct = this.handle(schema.patchProduct, this.service.patchProduct.bind(this.service));

  purgeProductCache = this.handle(
    schema.purgeProductCache,
    this.service.purgeProductCache.bind(this.service),
  );

  listWarehouses = this.handle(
    schema.listWarehouses,
    this.service.listWarehouses.bind(this.service),
  );

  createWarehouse = this.handle(
    schema.createWarehouse,
    this.service.createWarehouse.bind(this.service),
  );

  getProductInventory = this.handle(
    schema.getProductInventory,
    this.service.getProductInventory.bind(this.service),
  );

  adjustProductInventory = this.handle(
    schema.adjustProductInventory,
    this.service.adjustProductInventory.bind(this.service),
  );
}
