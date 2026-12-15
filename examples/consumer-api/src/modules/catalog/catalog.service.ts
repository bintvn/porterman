import { BadRequestError, NotFoundError } from '../../errors.ts';
import { BaseService } from '../../core/base.service.ts';
import type { Claims, Model, StockReservation } from '../../core/models.ts';
import { now, uid } from '../../core/store.ts';
import { page, requireRole, sorted, type Query } from '../../core/http.ts';

export class CatalogService extends BaseService {
  readonly name = 'catalog';

  listCategories() {
    return this.container.database.list('category');
  }

  createCategory({ body: b, claims: c }: { body: Model<'CategoryInput'>; claims: Claims }) {
    requireRole(c, 'admin', 'merchant');
    if (b.parent_id) this.container.database.need('category', b.parent_id);
    if (this.container.database.list('category').some((x) => x.slug === b.slug))
      throw new BadRequestError('Slug already exists');
    return this.container.database.put('category', { id: uid(), ...b });
  }

  updateCategory({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'categoryId', string>;
    body: Model<'CategoryInput'>;
    claims: Claims;
  }) {
    requireRole(c, 'admin', 'merchant');
    this.container.database.need('category', p.categoryId);
    this.checkCategoryParent(p.categoryId, b.parent_id);
    if (
      this.container.database
        .list('category')
        .some((x) => x.id !== p.categoryId && x.slug === b.slug)
    )
      throw new BadRequestError('Slug already exists');
    return this.container.database.put('category', { id: p.categoryId, ...b });
  }

  listProducts({ query: q }: { query: Query }) {
    const products = this.container.database
      .list('product')
      .filter(
        (x) => x.status === 'active' && (!q['category_id'] || x.category_id === q['category_id']),
      );
    return page(sorted(products, q, ['created_at', 'name', 'sku', 'price']), q);
  }

  createProduct({ body: b, claims: c }: { body: Model<'ProductInput'>; claims: Claims }) {
    requireRole(c, 'admin', 'merchant');
    if (b.category_id) this.container.database.need('category', b.category_id);
    if (this.container.database.list('product').some((x) => x.sku === b.sku))
      throw new BadRequestError('SKU already exists');
    return this.container.database.put(
      'product',
      {
        id: uid(),
        ...b,
        status: b.status || 'active',
        tags: b.tags || [],
        images: b.images || [],
        created_at: now(),
      },
      c.sub,
    );
  }

  queryProducts({ body: b }: { body: Model<'ProductSearchQuery'> }) {
    const products = this.container.database
      .list('product')
      .filter(
        (x) =>
          x.status === 'active' &&
          (!b.keyword ||
            `${x.name} ${x.sku} ${x.description || ''}`
              .toLowerCase()
              .includes(b.keyword.toLowerCase())) &&
          (!b.category_ids?.length ||
            (x.category_id !== undefined && b.category_ids.includes(x.category_id))) &&
          (b.price_range?.min === undefined || x.price >= b.price_range.min) &&
          (b.price_range?.max === undefined || x.price <= b.price_range.max) &&
          (!b.in_stock_only || this.inventory(x.id).total_available > 0),
      );
    const sorting = b.sort_by;
    if (sorting?.length)
      products.sort((a, z) => {
        for (const { field, direction } of sorting) {
          const left: unknown = Reflect.get(a, field);
          const right: unknown = Reflect.get(z, field);
          const diff =
            typeof left === 'string'
              ? left.localeCompare(String(right))
              : Number(left || 0) - Number(right || 0);
          if (diff) return direction === 'desc' ? -diff : diff;
        }
        return 0;
      });
    return page(products, b);
  }

  getProductById({ params: p }: { params: Record<'productId', string> }) {
    const product = this.container.database.need('product', p.productId);
    if (product.status !== 'active') throw new NotFoundError('product not found');
    return product;
  }

  replaceProduct({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'productId', string>;
    body: Model<'ProductInput'>;
    claims: Claims;
  }) {
    requireRole(c, 'admin', 'merchant');
    return this.updateProduct(p.productId, b, true);
  }

  private updateProduct(
    id: string,
    body: Model<'ProductInput'> | Model<'ProductPatch'>,
    replace: boolean,
  ) {
    const old = this.container.database.need('product', id);
    const product = replace
      ? {
          id: old.id,
          created_at: old.created_at,
          status: 'active' as const,
          tags: [],
          images: [],
          ...(body as Model<'ProductInput'>),
        }
      : { ...old, ...body };
    if ('category_id' in body && body.category_id)
      this.container.database.need('category', body.category_id);
    if (
      'sku' in body &&
      body.sku &&
      this.container.database
        .list('product')
        .some((entry) => entry.id !== id && entry.sku === body.sku)
    ) {
      throw new BadRequestError('SKU already exists');
    }
    return this.container.database.put(
      'product',
      product,
      this.container.database.ownerOf('product', old.id),
    );
  }

  patchProduct({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'productId', string>;
    body: Model<'ProductPatch'>;
    claims: Claims;
  }) {
    requireRole(c, 'admin', 'merchant');
    return this.updateProduct(p.productId, b, false);
  }

  purgeProductCache({
    params: p,
    claims: c,
  }: {
    params: Record<'productId', string>;
    claims: Claims;
  }) {
    requireRole(c, 'admin', 'merchant');
    this.container.database.need('product', p.productId);
    return { success: true, message: 'Cache purge simulated', timestamp: now() };
  }

  listWarehouses() {
    return this.container.database.list('warehouse');
  }

  createWarehouse({ body: b, claims: c }: { body: Model<'WarehouseInput'>; claims: Claims }) {
    requireRole(c, 'admin', 'merchant');
    if (this.container.database.list('warehouse').some((x) => x.code === b.code))
      throw new BadRequestError('Warehouse code already exists');
    return this.container.database.put('warehouse', {
      id: uid(),
      ...b,
      is_active: b.is_active ?? true,
    });
  }

  getProductInventory({ params: p }: { params: Record<'productId', string> }) {
    return this.inventory(p.productId);
  }

  adjustProductInventory({
    params: p,
    body: b,
    claims: c,
  }: {
    params: Record<'productId', string>;
    body: Model<'InventoryAdjustment'>;
    claims: Claims;
  }) {
    requireRole(c, 'admin', 'merchant');
    this.container.database.need('warehouse', b.warehouse_id);
    const result = this.container.database.atomic(() => {
      const before = this.inventory(p.productId).total_available;
      const key = p.productId + ':' + b.warehouse_id;
      const stock = this.container.database.get('inventory', key) || {
        id: key,
        product_id: p.productId,
        warehouse_id: b.warehouse_id,
        quantity: 0,
        reserved: 0,
      };
      if (stock.quantity + b.delta < stock.reserved)
        throw new BadRequestError('Insufficient inventory');
      stock.quantity += b.delta;
      this.container.database.put('inventory', stock);
      this.checkLowStock(p.productId, before);
      return this.inventory(p.productId);
    });
    this.container.events.service.publish('inventory.changed', result);
    return result;
  }

  private checkCategoryParent(id: string, parent?: string | null) {
    const visited = new Set([id]);
    while (parent) {
      if (visited.has(parent)) throw new BadRequestError('Category hierarchy contains a cycle');
      visited.add(parent);
      parent = this.container.database.need('category', parent).parent_id;
    }
  }
  private checkLowStock(productId: string, previous: number) {
    if (previous > 5 && this.inventory(productId).total_available <= 5) {
      this.container.events.service.notification(
        'inventory.low_stock',
        'product',
        this.container.database.need('product', productId),
        'low_stock',
      );
    }
  }
  reserveOrderStock(items: Model<'CartItem'>[]) {
    const reservations: StockReservation[] = [];
    for (const item of items) {
      if (this.container.database.need('product', item.product_id).status !== 'active')
        throw new BadRequestError('Product is not active');
      const before = this.inventory(item.product_id).total_available;
      let remaining = item.quantity;
      for (const stock of this.container.database
        .list('inventory')
        .filter((entry) => entry.product_id === item.product_id)) {
        if (!remaining) break;
        if (!this.container.database.need('warehouse', stock.warehouse_id).is_active) continue;
        const quantity = Math.min(remaining, stock.quantity - stock.reserved);
        if (quantity <= 0) continue;
        stock.reserved += quantity;
        this.container.database.put('inventory', stock);
        reservations.push({ id: stock.id, quantity });
        remaining -= quantity;
      }
      if (remaining) throw new BadRequestError('Insufficient inventory');
      this.checkLowStock(item.product_id, before);
    }
    return reservations;
  }
  private inventory(id: string) {
    this.container.database.need('product', id);
    const warehouses = this.container.database
      .list('inventory')
      .filter((x) => x.product_id === id)
      .map((x) => ({
        warehouse_id: x.warehouse_id,
        warehouse_code: this.container.database.need('warehouse', x.warehouse_id).code,
        quantity: x.quantity,
        reserved: x.reserved,
      }));
    return {
      product_id: id,
      total_available: warehouses.reduce((sum, x) => sum + x.quantity - x.reserved, 0),
      warehouses,
    };
  }
}
