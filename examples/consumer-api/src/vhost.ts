import { VirtualHost, type OpenapiHttpOptions } from 'minahasa';
import { createContainer } from './core/container.ts';
import { sendProblem } from './core/http.ts';
import { loadConsumerResources } from './core/runtime.ts';
import { NotFoundError } from './errors.ts';
import { consumerHeaders } from './middlewares.ts';
import { components, webhooks } from './openapi-components.ts';
import { moduleRegistry } from './registry.ts';
import { generateHtml } from '@porterman-monorepo/porterman';
import { registerRouter } from '@porterman-monorepo/porterman/minahasa';
import { logger } from './utils/logger.ts';

const openapi: OpenapiHttpOptions & { webhooks: typeof webhooks } = {
  enabled: true,
  includeUndocumented: false,
  endpoint: '/v1/openapi.json',
  $self: 'http://localhost:3001/v1/openapi.json',
  jsonSchemaDialect: 'https://spec.openapis.org/oas/3.1/dialect/base',
  info: {
    title: 'Enterprise E-Commerce & Cloud Platform API (JWT Auth)',
    version: '3.0.0',
    description:
      'Dokumentasi kontrak REST API resmi berbasis **OpenAPI Specification v3.2.1** yang mengimplementasikan autentikasi terpusat menggunakan **JSON Web Token (JWT)** (`Authorization: Bearer <token>`). Mencakup penerbitan token bertanda tangan asimetris (`RS256`), rotasi refresh token, pencabutan token berbasis `jti` (JWT ID), endpoint publik `/.well-known/jwks.json` untuk verifikasi tanda tangan offline, introspeksi klaim token, manajemen pengguna & organisasi, katalog produk dengan pencarian kompleks via metode HTTP `QUERY`, invalidasi cache via `additionalOperations` (`PURGE`), inventaris multi-gudang, keranjang belanja, pesanan dengan `links` dan `callbacks`, pembayaran polimorfik dengan `discriminator.defaultMapping`, pengiriman logistik, streaming real-time (`text/event-stream` & `application/jsonl` dengan `itemSchema`), parameter `in: querystring`, serta top-level `webhooks`.',
    summary:
      'Spesifikasi lengkap OpenAPI 3.2.1 dengan 50 endpoint berbasis autentikasi JSON Web Token (JWT / RFC 7519 & RFC 6750), JWKS, token introspection, HTTP QUERY, streaming SSE/JSONL, serta deskripsi menyeluruh di setiap properti.',
    termsOfService: 'https://api.example.com/legal/terms',
    contact: {
      name: 'Tim Arsitektur API & Keamanan Identitas',
      email: 'api-security@example.com',
      url: 'https://developer.example.com/support',
    },
    license: {
      name: 'Apache License 2.0',
      identifier: 'Apache-2.0',
    },
  },
  externalDocs: {
    description: 'Panduan Lengkap Autentikasi JWT, Verifikasi JWKS, dan Spesifikasi OpenAPI 3.2.1',
    url: 'https://developer.example.com/docs/jwt-authentication',
  },
  servers: [
    {
      name: 'local',
      url: 'http://localhost:{port}',
      description: 'Server Pengembangan Lokal (Docker / Mock Server)',
      variables: {
        port: {
          default: '3000',
          enum: ['3000', '3001', '8000', '8080', '9000'],
          description: 'Nomor port TCP lokal tempat layanan backend dijalankan',
        },
      },
    },
    {
      name: 'production',
      url: 'https://api.example.com',
      description:
        'Server Produksi Utama dengan validasi JWT di API Gateway dan global CDN edge routing',
    },
    {
      name: 'staging',
      url: 'https://staging-api.example.com',
      description: 'Server Staging / Sandbox untuk pengujian integrasi dan simulasi token JWT',
    },
  ],
  security: [
    {
      BearerAuth: [],
    },
  ],
  tags: [
    {
      name: 'Identity & Access',
      summary: 'Identitas & Akses JWT',
      kind: 'nav',
      description:
        'Grup induk untuk seluruh operasi autentikasi JWT, kunci publik JWKS, manajemen akun pengguna, dan kontrol organisasi.',
      externalDocs: {
        description: 'Dokumentasi Arsitektur JWT & Keamanan IAM',
        url: 'https://developer.example.com/docs/iam-jwt',
      },
    },
    {
      name: 'Authentication',
      summary: 'Autentikasi & Siklus Token JWT',
      parent: 'Identity & Access',
      kind: 'nav',
      description:
        'Registrasi akun, login kredensial, penerbitan access/refresh token JWT, introspeksi klaim, pencabutan sesi, dan distribusi kunci publik JWKS.',
    },
    {
      name: 'Users',
      summary: 'Manajemen Pengguna',
      parent: 'Identity & Access',
      kind: 'nav',
      description:
        'Pengelolaan profil pengguna aktif berdasarkan klaim `sub` pada JWT maupun administrasi direktori pengguna.',
    },
    {
      name: 'Organizations',
      summary: 'Organisasi & Tim',
      parent: 'Identity & Access',
      kind: 'nav',
      description:
        'Pengelolaan entitas bisnis (tenant), paket langganan, dan undangan anggota tim.',
    },
    {
      name: 'Catalog & Stock',
      summary: 'Katalog & Inventaris',
      kind: 'nav',
      description:
        'Grup induk untuk taksonomi kategori, katalog produk, pencarian lanjutan, serta manajemen stok gudang.',
    },
    {
      name: 'Categories',
      summary: 'Kategori Produk',
      parent: 'Catalog & Stock',
      kind: 'nav',
      description: 'Pengelolaan hierarki kategori dan subkategori produk.',
    },
    {
      name: 'Products',
      summary: 'Katalog Produk',
      parent: 'Catalog & Stock',
      kind: 'nav',
      description:
        'Operasi CRUD produk, pencarian multi-kriteria melalui metode HTTP QUERY, serta invalidasi cache via PURGE.',
    },
    {
      name: 'Inventory',
      summary: 'Stok & Gudang',
      parent: 'Catalog & Stock',
      kind: 'nav',
      description:
        'Pemantauan ketersediaan stok lintas gudang dan pencatatan penyesuaian inventaris.',
    },
    {
      name: 'Commerce & Fulfillment',
      summary: 'Transaksi & Logistik',
      kind: 'nav',
      description:
        'Grup induk untuk alur belanja mulai dari keranjang, pembuatan pesanan, pembayaran, hingga pengiriman.',
    },
    {
      name: 'Cart',
      summary: 'Keranjang Belanja',
      parent: 'Commerce & Fulfillment',
      kind: 'nav',
      description: 'Manipulasi item keranjang belanja pengguna sebelum proses checkout.',
    },
    {
      name: 'Orders',
      summary: 'Manajemen Pesanan',
      parent: 'Commerce & Fulfillment',
      kind: 'nav',
      description:
        'Pembuatan pesanan, pencarian pesanan via QUERY, pembaruan status pemenuhan, dan pembatalan.',
    },
    {
      name: 'Payments',
      summary: 'Pembayaran',
      parent: 'Commerce & Fulfillment',
      kind: 'nav',
      description:
        'Pembuatan payment intent lintas kanal pembayaran dan pemeriksaan status pembayaran.',
    },
    {
      name: 'Refunds',
      summary: 'Pengembalian Dana',
      parent: 'Payments',
      kind: 'nav',
      description:
        'Sub-domain pembayaran untuk memproses pengembalian dana (refund) penuh maupun parsial.',
    },
    {
      name: 'Shipments',
      summary: 'Pengiriman & Resi',
      parent: 'Commerce & Fulfillment',
      kind: 'nav',
      description:
        'Pembuatan resi kurir logistik dan pelacakan status pengiriman paket secara real-time.',
    },
    {
      name: 'Reviews & Promotions',
      summary: 'Ulasan & Promosi',
      parent: 'Commerce & Fulfillment',
      kind: 'nav',
      description:
        'Penerbitan ulasan terverifikasi dari pembeli serta validasi kode kupon promosi.',
    },
    {
      name: 'Platform Events & Audit',
      summary: 'Webhook, Streaming & Audit',
      kind: 'nav',
      description:
        'Integrasi berbasis event: konfigurasi webhook, aliran data SSE/JSONL, dan penelusuran log audit.',
    },
    {
      name: 'BetaFeatures',
      summary: 'Fitur Eksperimental OAS 3.2',
      kind: 'badge',
      description:
        'Penanda operasi yang memanfaatkan kapabilitas terbaru OpenAPI 3.2.1 seperti HTTP QUERY, itemSchema, dan querystring.',
    },
  ],
  components,
  webhooks,
};

const container = createContainer(moduleRegistry, await loadConsumerResources());
const localhost = new VirtualHost({ default: true, openapi });
const html = await generateHtml({
  openapiSpecUrl: '/v1/openapi.json',
});
localhost.use(consumerHeaders);
localhost.use(
  registerRouter({
    path: '/docs',
    html,
  }),
);
localhost.use(logger);
localhost.router.add(container.identity.router, '/v1');
localhost.router.add(container.catalog.router, '/v1');
localhost.router.add(container.commerce.router, '/v1');
localhost.router.add(container.events.router, '/v1');

localhost.onNotFound((request, response) =>
  sendProblem(new NotFoundError('Route not found'), request, response),
);
localhost.onError(sendProblem);

export { localhost };
