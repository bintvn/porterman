import type { OpenapiOperation } from 'minahasa';

export const catalogSchemas = {
  listCategories: {
    tags: ['Categories'],
    summary: 'Daftar seluruh kategori produk',
    description:
      'Mengambil seluruh daftar kategori dan subkategori produk yang tersedia secara publik tanpa memerlukan token JWT.',
    operationId: 'listCategories',
    security: [],
    responses: {
      '200': {
        description: 'Daftar lengkap kategori produk.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              type: 'array',
              description: 'Array seluruh kategori produk.',
              items: {
                $ref: '#/components/schemas/Category',
                description: 'Objek kategori produk.',
              },
            },
          },
        },
      },
    },
  },
  createCategory: {
    tags: ['Categories'],
    summary: 'Buat kategori produk baru',
    description:
      'Menambahkan node kategori baru ke dalam taksonomi katalog produk (memerlukan token JWT dengan izin tulis).',
    operationId: 'createCategory',
    requestBody: {
      description: 'Data kategori baru yang akan dibuat.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/CategoryInput',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Kategori produk berhasil dibuat.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
          Location: {
            $ref: '#/components/headers/LocationHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/Category',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
  },
  updateCategory: {
    tags: ['Categories'],
    summary: 'Perbarui kategori produk',
    description: 'Mengganti atribut nama, slug, induk, dan deskripsi pada kategori yang sudah ada.',
    operationId: 'updateCategory',
    requestBody: {
      description: 'Data pembaruan lengkap kategori.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/CategoryInput',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Kategori berhasil diperbarui.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/Category',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
    parameters: [
      {
        $ref: '#/components/parameters/CategoryIdParam',
      },
    ],
  },
  listProducts: {
    tags: ['Products'],
    summary: 'Daftar dan filter katalog produk',
    description:
      'Mengambil daftar berhalaman produk aktif secara publik tanpa memerlukan token JWT.',
    operationId: 'listProducts',
    security: [],
    parameters: [
      {
        $ref: '#/components/parameters/PageParam',
      },
      {
        $ref: '#/components/parameters/LimitParam',
      },
      {
        $ref: '#/components/parameters/SortParam',
      },
      {
        name: 'category_id',
        in: 'query',
        required: false,
        description: 'Filter daftar produk berdasarkan UUID kategori tertentu.',
        schema: {
          type: 'string',
          format: 'uuid',
          description: 'UUID kategori target.',
        },
      },
    ],
    responses: {
      '200': {
        description: 'Daftar katalog produk',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              type: 'object',
              description: 'Amplop respons berhalaman untuk Daftar katalog produk.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/Product',
                    description: 'Item data dalam halaman aktif.',
                  },
                },
                meta: {
                  $ref: '#/components/schemas/PaginationMeta',
                  description: 'Informasi navigasi paginasi.',
                },
              },
              required: ['data', 'meta'],
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
    },
  },
  createProduct: {
    tags: ['Products'],
    summary: 'Tambah produk baru ke katalog',
    description:
      'Membuat entitas produk baru beserta harga, SKU, kategori, dan daftar gambar (memerlukan token JWT merchant/admin).',
    operationId: 'createProduct',
    requestBody: {
      $ref: '#/components/requestBodies/ProductInputBody',
    },
    responses: {
      '201': {
        description: 'Produk baru berhasil ditambahkan ke katalog.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
          Location: {
            $ref: '#/components/headers/LocationHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/Product',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
  },
  queryProducts: {
    tags: ['Products', 'BetaFeatures'],
    summary: 'Pencarian produk kompleks via HTTP QUERY',
    description:
      'Menjalankan kueri pencarian produk yang aman dan idempoten dengan payload filter JSON kompleks di dalam request body menggunakan metode HTTP `QUERY` standar OpenAPI 3.2.1.',
    operationId: 'queryProducts',
    security: [],
    requestBody: {
      description:
        'Kriteria filter, rentang harga, dan pengurutan multi-kolom untuk pencarian produk.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ProductSearchQuery',
          },
          examples: {
            complexSearch: {
              $ref: '#/components/examples/ComplexProductSearchExample',
            },
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Hasil pencarian produk sesuai kriteria kueri',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              type: 'object',
              description:
                'Amplop respons berhalaman untuk Hasil pencarian produk sesuai kriteria kueri.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/Product',
                    description: 'Item data dalam halaman aktif.',
                  },
                },
                meta: {
                  $ref: '#/components/schemas/PaginationMeta',
                  description: 'Informasi navigasi paginasi.',
                },
              },
              required: ['data', 'meta'],
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
    },
  },
  getProductById: {
    tags: ['Products'],
    summary: 'Ambil detail lengkap produk',
    description:
      'Mengambil informasi rinci satu produk termasuk harga, status, tag, dan galeri gambar.',
    operationId: 'getProductById',
    security: [],
    responses: {
      '200': {
        description: 'Detail lengkap produk.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/Product',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
    parameters: [
      {
        $ref: '#/components/parameters/ProductIdParam',
      },
    ],
  },
  replaceProduct: {
    tags: ['Products'],
    summary: 'Ganti seluruh data produk',
    description:
      'Mengganti secara menyeluruh seluruh atribut produk yang ditentukan oleh `productId`.',
    operationId: 'replaceProduct',
    requestBody: {
      $ref: '#/components/requestBodies/ProductInputBody',
    },
    responses: {
      '200': {
        description: 'Seluruh data produk berhasil diperbarui.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/Product',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
    parameters: [
      {
        $ref: '#/components/parameters/ProductIdParam',
      },
    ],
  },
  patchProduct: {
    tags: ['Products'],
    summary: 'Perbarui sebagian atribut produk',
    description:
      'Memperbarui sebagian field produk seperti perubahan harga atau status publikasi tanpa mengirim ulang seluruh objek.',
    operationId: 'patchProduct',
    requestBody: {
      description: 'Atribut parsial produk yang akan diubah.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ProductPatch',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Atribut produk berhasil diperbarui sebagian.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/Product',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
    parameters: [
      {
        $ref: '#/components/parameters/ProductIdParam',
      },
    ],
  },
  purgeProductCache: {
    tags: ['Products', 'BetaFeatures'],
    summary: 'Bersihkan cache CDN produk (HTTP PURGE)',
    description:
      'Mengirimkan metode HTTP kustom `PURGE` melalui fitur `additionalOperations` OpenAPI 3.2.1 untuk segera menginvalidasi cache edge CDN produk.',
    operationId: 'purgeProductCache',
    responses: {
      '200': {
        description: 'Cache edge CDN untuk produk berhasil dibersihkan.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/OperationStatusResponse',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
    parameters: [
      {
        $ref: '#/components/parameters/ProductIdParam',
      },
    ],
  },
  listWarehouses: {
    tags: ['Inventory'],
    summary: 'Daftar seluruh gudang aktif',
    description:
      'Mengambil daftar seluruh lokasi gudang fisik yang terdaftar di dalam jaringan logistik.',
    operationId: 'listWarehouses',
    responses: {
      '200': {
        description: 'Daftar fasilitas gudang.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              type: 'array',
              description: 'Array seluruh gudang terdaftar.',
              items: {
                $ref: '#/components/schemas/Warehouse',
                description: 'Objek fasilitas gudang.',
              },
            },
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  createWarehouse: {
    tags: ['Inventory'],
    summary: 'Daftarkan gudang baru',
    description:
      'Menambahkan fasilitas gudang penyimpanan baru ke dalam sistem manajemen inventaris.',
    operationId: 'createWarehouse',
    requestBody: {
      description: 'Data pendaftaran gudang baru.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/WarehouseInput',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Gudang baru berhasil didaftarkan.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
          Location: {
            $ref: '#/components/headers/LocationHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/Warehouse',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
  },
  getProductInventory: {
    tags: ['Inventory'],
    summary: 'Cek ketersediaan stok produk',
    description:
      'Mengembalikan jumlah stok fisik, stok tereservasi, dan stok siap jual untuk produk di setiap gudang.',
    operationId: 'getProductInventory',
    responses: {
      '200': {
        description: 'Status ketersediaan stok produk lintas gudang.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/InventoryStatus',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
    parameters: [
      {
        $ref: '#/components/parameters/ProductIdParam',
      },
    ],
  },
  adjustProductInventory: {
    tags: ['Inventory'],
    summary: 'Sesuaikan jumlah stok produk',
    description:
      'Mencatat penambahan (restock/return) atau pengurangan (damage/audit) jumlah stok pada gudang tertentu.',
    operationId: 'adjustProductInventory',
    requestBody: {
      description: 'Rincian selisih dan alasan penyesuaian stok.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/InventoryAdjustment',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Kuantitas stok produk berhasil disesuaikan.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
          'X-RateLimit-Remaining': {
            $ref: '#/components/headers/XRateLimitRemainingHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/InventoryStatus',
            },
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
    parameters: [
      {
        $ref: '#/components/parameters/ProductIdParam',
      },
    ],
  },
} satisfies Record<string, OpenapiOperation>;
