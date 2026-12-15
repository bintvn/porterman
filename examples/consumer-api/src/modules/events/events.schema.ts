import type { OpenapiOperation } from 'minahasa';

export const eventsSchemas = {
  listWebhooks: {
    tags: ['Platform Events & Audit'],
    summary: 'Daftar webhook terdaftar',
    description:
      'Mengambil seluruh konfigurasi endpoint webhook yang aktif pada organisasi pengguna.',
    operationId: 'listWebhooks',
    responses: {
      '200': {
        description: 'Daftar konfigurasi webhook terdaftar.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
        },
        content: {
          'application/json': {
            schema: {
              type: 'array',
              description: 'Array langganan webhook.',
              items: {
                $ref: '#/components/schemas/Webhook',
                description: 'Objek konfigurasi webhook.',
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
  createWebhook: {
    tags: ['Platform Events & Audit'],
    summary: 'Daftarkan endpoint webhook baru',
    description:
      'Mendaftarkan URL HTTPS baru untuk menerima notifikasi HTTP POST setiap kali event domain terjadi.',
    operationId: 'createWebhook',
    requestBody: {
      description: 'URL endpoint penerima dan daftar topik event.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/WebhookInput',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Langganan webhook berhasil didaftarkan.',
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
              $ref: '#/components/schemas/Webhook',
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
  streamRealtimeEvents: {
    tags: ['Platform Events & Audit', 'BetaFeatures'],
    summary: 'Stream event real-time (SSE itemSchema)',
    description:
      'Membuka koneksi streaming HTTP persisten (`text/event-stream`) yang memancarkan pembaruan pesanan dan stok secara real-time, dengan setiap item event divalidasi oleh `itemSchema`.',
    operationId: 'streamRealtimeEvents',
    responses: {
      '200': {
        description: 'Aliran Server-Sent Events (SSE) berkelanjutan.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
        },
        content: {
          'text/event-stream': {
            itemSchema: {
              $ref: '#/components/schemas/StreamServerEvent',
            },
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  exportTransactionsJsonl: {
    tags: ['Platform Events & Audit', 'BetaFeatures'],
    summary: 'Ekspor transaksi streaming (JSONL itemSchema)',
    description:
      'Mengalirkan catatan penyelesaian transaksi keuangan baris demi baris dalam format `application/jsonl` tanpa memuat seluruh dataset ke memori, dengan setiap baris dijelaskan oleh `itemSchema`.',
    operationId: 'exportTransactionsJsonl',
    responses: {
      '200': {
        description: 'Aliran baris objek JSON (JSON Lines) transaksi keuangan.',
        headers: {
          'X-Request-Id': {
            $ref: '#/components/headers/XRequestIdHeader',
          },
        },
        content: {
          'application/jsonl': {
            itemSchema: {
              $ref: '#/components/schemas/TransactionExportRecord',
            },
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
    },
  },
  listAuditLogs: {
    tags: ['Platform Events & Audit', 'BetaFeatures'],
    summary: 'Ambil log audit (in: querystring)',
    description:
      'Mengambil daftar rekaman jejak audit sistem dengan seluruh parameter query string yang dimodelkan sebagai satu skema terpadu menggunakan `in: querystring`.',
    operationId: 'listAuditLogs',
    parameters: [
      {
        $ref: '#/components/parameters/AuditQueryStringParam',
      },
    ],
    responses: {
      '200': {
        description: 'Daftar rekaman log audit',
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
              description: 'Amplop respons berhalaman untuk Daftar rekaman log audit.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/AuditLogEntry',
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
      '403': {
        $ref: '#/components/responses/Forbidden',
      },
    },
  },
} satisfies Record<string, OpenapiOperation>;
