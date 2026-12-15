import type { schemas } from '../openapi-components.ts';

type Models = typeof schemas;
type SchemaValue<Type> = Type extends 'integer' | 'number'
  ? number
  : Type extends 'string'
    ? string
    : Type extends 'boolean'
      ? boolean
      : Type extends 'null'
        ? null
        : unknown;
type RequiredKeys<Schema> = Schema extends { required: readonly (infer Key)[] } ? Key : never;
type ModelProperties<Schema, Fields> = {
  -readonly [Key in keyof Fields as Key extends RequiredKeys<Schema> ? Key : never]: Value<
    Fields[Key]
  >;
} & {
  -readonly [Key in keyof Fields as Key extends RequiredKeys<Schema> ? never : Key]?: Value<
    Fields[Key]
  >;
};
type Value<Schema> = Schema extends {
  $ref: `#/components/schemas/${infer Name extends keyof Models}`;
}
  ? Model<Name>
  : Schema extends { const: infer Constant }
    ? Constant
    : Schema extends { enum: readonly (infer Option)[] }
      ? Option
      : Schema extends { oneOf: readonly (infer Option)[] }
        ? Value<Option>
        : Schema extends { type: 'object'; properties: infer Fields }
          ? ModelProperties<Schema, Fields>
          : Schema extends { type: 'array'; items: infer Item }
            ? Value<Item>[]
            : Schema extends { type: readonly (infer Type)[] }
              ? SchemaValue<Type>
              : Schema extends { type: infer Type }
                ? SchemaValue<Type>
                : unknown;

export type Model<Name extends keyof Models> = Value<Models[Name]>;
export type Claims = Model<'JwtClaims'>;
export type Role = Claims['role'];
export type StockReservation = { id: string; quantity: number };
export type Entities = {
  user: Model<'User'>;
  organization: Model<'Organization'>;
  invite: Model<'OrgMemberInvite'> & { id: string; organization_id: string; created_at: string };
  category: Model<'Category'>;
  product: Model<'Product'>;
  warehouse: Model<'Warehouse'>;
  inventory: {
    id: string;
    product_id: string;
    warehouse_id: string;
    quantity: number;
    reserved: number;
  };
  cart: Model<'Cart'>;
  order: Model<'Order'>;
  order_delivery: { id: string; reservations: StockReservation[]; callback_url?: string };
  payment: Model<'Payment'>;
  refund_total: { id: string; cents: number };
  shipment: Model<'Shipment'>;
  review: Model<'Review'>;
  webhook: Model<'Webhook'>;
  audit: Model<'AuditLogEntry'>;
};
