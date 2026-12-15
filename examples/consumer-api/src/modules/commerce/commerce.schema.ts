import type { OpenapiOperation } from 'minahasa';

export const commerceSchemas = {
  getCart: {
    tags: ['Cart'],
    summary: 'Ambil isi keranjang belanja',
    description:
      'Mengambil daftar seluruh item, kuantitas, harga satuan, dan subtotal keranjang belanja pengguna saat ini.',
    operationId: 'getCart',
    responses: {
      '200': {
        description: 'Data keranjang belanja aktif pengguna.',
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
              $ref: '#/components/schemas/Cart',
            },
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  addCartItem: {
    tags: ['Cart'],
    summary: 'Tambah item ke keranjang belanja',
    description:
      'Menambahkan produk dengan jumlah tertentu ke dalam keranjang belanja pengguna (atau menambah kuantitas jika produk sudah ada).',
    operationId: 'addCartItem',
    requestBody: {
      description: 'ID produk dan kuantitas yang ditambahkan.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/AddCartItemRequest',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Item berhasil ditambahkan ke keranjang belanja.',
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
              $ref: '#/components/schemas/Cart',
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
  updateCartItemQuantity: {
    tags: ['Cart'],
    summary: 'Ubah kuantitas item keranjang',
    description: 'Memperbarui jumlah unit untuk baris item tertentu di dalam keranjang belanja.',
    operationId: 'updateCartItemQuantity',
    requestBody: {
      description: 'Kuantitas baru item keranjang.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/UpdateCartItemRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Kuantitas item keranjang berhasil diperbarui.',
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
              $ref: '#/components/schemas/Cart',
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
        $ref: '#/components/parameters/ItemIdParam',
      },
    ],
  },
  listOrders: {
    tags: ['Orders'],
    summary: 'Daftar riwayat pesanan',
    description:
      'Mengambil daftar berhalaman riwayat pesanan milik pengguna atau toko sesuai klaim JWT.',
    operationId: 'listOrders',
    parameters: [
      {
        $ref: '#/components/parameters/PageParam',
      },
      {
        $ref: '#/components/parameters/LimitParam',
      },
      {
        name: 'status',
        in: 'query',
        required: false,
        description: 'Filter daftar pesanan berdasarkan status pemrosesan tertentu.',
        schema: {
          type: 'string',
          enum: ['pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'],
          description: 'Nilai status siklus hidup pesanan.',
        },
      },
    ],
    responses: {
      '200': {
        description: 'Daftar riwayat pesanan',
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
              description: 'Amplop respons berhalaman untuk Daftar riwayat pesanan.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/Order',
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
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  createOrder: {
    tags: ['Orders'],
    summary: 'Buat pesanan baru (Checkout)',
    description:
      'Mengonversi keranjang belanja aktif menjadi pesanan resmi, mengunci stok inventaris, dan mendaftarkan callback notifikasi status opsional.',
    operationId: 'createOrder',
    requestBody: {
      description: 'Alamat pengiriman, layanan kurir, kode promo, dan URL callback.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/CreateOrderRequest',
          },
        },
      },
    },
    callbacks: {
      onOrderStatusChange: {
        $ref: '#/components/callbacks/OrderStatusCallback',
      },
    },
    responses: {
      '201': {
        description: 'Pesanan berhasil dibuat dan menunggu pembayaran.',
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
              $ref: '#/components/schemas/Order',
            },
          },
        },
        links: {
          GetOrderDetails: {
            $ref: '#/components/links/GetCreatedOrderLink',
          },
          CancelOrder: {
            $ref: '#/components/links/CancelCreatedOrderLink',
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
  queryOrders: {
    tags: ['Orders', 'BetaFeatures'],
    summary: 'Pencarian pesanan kompleks via HTTP QUERY',
    description:
      'Mencari transaksi pesanan berdasarkan kombinasi beberapa status, rentang tanggal, nomor pesanan, dan nilai minimum transaksi melalui body metode `QUERY`.',
    operationId: 'queryOrders',
    requestBody: {
      description: 'Kriteria filter pencarian pesanan terstruktur.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/OrderSearchQuery',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Daftar pesanan hasil pencarian',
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
              description: 'Amplop respons berhalaman untuk Daftar pesanan hasil pencarian.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/Order',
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
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  getOrderById: {
    tags: ['Orders'],
    summary: 'Ambil detail lengkap pesanan',
    description:
      'Mengambil rincian item, alamat tujuan pengiriman, total tagihan, dan status terkini pesanan.',
    operationId: 'getOrderById',
    responses: {
      '200': {
        description: 'Detail lengkap pesanan.',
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
              $ref: '#/components/schemas/Order',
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
        $ref: '#/components/parameters/OrderIdParam',
      },
    ],
  },
  updateOrderStatus: {
    tags: ['Orders'],
    summary: 'Perbarui status pemenuhan pesanan',
    description: 'Memajukan status pesanan dari `processing` ke `shipped` atau `delivered`.',
    operationId: 'updateOrderStatus',
    requestBody: {
      description: 'Status baru pesanan.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/UpdateOrderStatusRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Status pesanan berhasil diperbarui.',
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
              $ref: '#/components/schemas/Order',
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
        $ref: '#/components/parameters/OrderIdParam',
      },
    ],
  },
  cancelOrder: {
    tags: ['Orders'],
    summary: 'Batalkan pesanan',
    description:
      'Membatalkan pesanan yang belum dikirimkan dan mengembalikan alokasi stok ke gudang asal.',
    operationId: 'cancelOrder',
    responses: {
      '200': {
        description: 'Pesanan berhasil dibatalkan.',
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
              $ref: '#/components/schemas/Order',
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
        $ref: '#/components/parameters/OrderIdParam',
      },
    ],
  },
  createPaymentIntent: {
    tags: ['Payments'],
    summary: 'Buat payment intent pembayaran',
    description:
      'Menginisiasi transaksi pembayaran menggunakan skema polimorfik (`credit_card`, `virtual_account`, `qris`, atau fallback `defaultMapping`).',
    operationId: 'createPaymentIntent',
    requestBody: {
      description: 'ID pesanan dan detail instrumen pembayaran yang dipilih.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/PaymentIntentRequest',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Sesi pembayaran berhasil dibuat.',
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
              $ref: '#/components/schemas/Payment',
            },
          },
        },
        links: {
          CheckPaymentStatus: {
            $ref: '#/components/links/GetPaymentStatusLink',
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
  getPaymentStatus: {
    tags: ['Payments'],
    summary: 'Cek status transaksi pembayaran',
    description:
      'Mengambil status terkini transaksi pembayaran (`pending`, `succeeded`, `failed`, atau `refunded`).',
    operationId: 'getPaymentStatus',
    responses: {
      '200': {
        description: 'Detail status transaksi pembayaran.',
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
              $ref: '#/components/schemas/Payment',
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
        $ref: '#/components/parameters/PaymentIdParam',
      },
    ],
  },
  refundPayment: {
    tags: ['Refunds'],
    summary: 'Ajukan pengembalian dana (Refund)',
    description:
      'Memproses pengembalian dana penuh maupun sebagian atas pembayaran berstatus `succeeded`.',
    operationId: 'refundPayment',
    requestBody: {
      description: 'Nominal dan alasan pengembalian dana.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/RefundRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Pengembalian dana berhasil diproses.',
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
              $ref: '#/components/schemas/Payment',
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
        $ref: '#/components/parameters/PaymentIdParam',
      },
    ],
  },
  getShipmentTracking: {
    tags: ['Shipments'],
    summary: 'Lacak status pengiriman paket',
    description:
      'Mengambil status terkini, nomor resi kurir, dan estimasi tanggal tiba pengiriman.',
    operationId: 'getShipmentTracking',
    responses: {
      '200': {
        description: 'Informasi pelacakan pengiriman paket.',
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
              $ref: '#/components/schemas/Shipment',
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
        $ref: '#/components/parameters/ShipmentIdParam',
      },
    ],
  },
  createShipment: {
    tags: ['Shipments'],
    summary: 'Buat resi pengiriman pesanan',
    description:
      'Menerbitkan nomor resi kurir (AWB) dan menjadwalkan penjemputan paket untuk pesanan yang telah dibayar.',
    operationId: 'createShipment',
    requestBody: {
      description: 'ID pesanan, ekspedisi kurir, dan kode layanan.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/CreateShipmentRequest',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Resi pengiriman berhasil dibuat.',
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
              $ref: '#/components/schemas/Shipment',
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
  listProductReviews: {
    tags: ['Reviews & Promotions'],
    summary: 'Daftar ulasan produk',
    description:
      'Mengambil daftar berhalaman ulasan dan penilaian bintang dari pembeli untuk produk tertentu.',
    operationId: 'listProductReviews',
    security: [],
    parameters: [
      {
        $ref: '#/components/parameters/ProductIdParam',
      },
      {
        $ref: '#/components/parameters/PageParam',
      },
      {
        $ref: '#/components/parameters/LimitParam',
      },
    ],
    responses: {
      '200': {
        description: 'Daftar ulasan produk',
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
              description: 'Amplop respons berhalaman untuk Daftar ulasan produk.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/Review',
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
      '404': {
        $ref: '#/components/responses/NotFound',
      },
    },
  },
  createProductReview: {
    tags: ['Reviews & Promotions'],
    summary: 'Kirim ulasan produk',
    description:
      'Menerbitkan penilaian bintang dan komentar ulasan baru dari pembeli yang terautentikasi melalui JWT.',
    operationId: 'createProductReview',
    requestBody: {
      description: 'Skor rating bintang dan teks komentar ulasan.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ReviewInput',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Ulasan produk berhasil diterbitkan.',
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
              $ref: '#/components/schemas/Review',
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
  validatePromoCode: {
    tags: ['Reviews & Promotions'],
    summary: 'Validasi kode kupon promo',
    description:
      'Memeriksa masa berlaku serta syarat minimum transaksi kode kupon dan mengembalikan nominal potongan harga.',
    operationId: 'validatePromoCode',
    requestBody: {
      description: 'Kode promo dan subtotal keranjang belanja.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/PromoValidationRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Hasil validasi kode promo.',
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
              $ref: '#/components/schemas/PromoValidationResponse',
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
    },
  },
} satisfies Record<string, OpenapiOperation>;
