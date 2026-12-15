import type { OpenapiComponents, OpenapiPathItem } from 'minahasa';

export const schemas = {
  ProblemDetails: {
    type: 'object',
    description:
      'Format standar respons error HTTP sesuai spesifikasi RFC 9457 (Problem Details for HTTP APIs).',
    properties: {
      type: {
        type: 'string',
        description: 'Referensi URI yang mengidentifikasi jenis masalah spesifik.',
        format: 'uri',
        example: 'https://api.example.com/errors/invalid-jwt',
      },
      title: {
        type: 'string',
        description: 'Ringkasan singkat yang mudah dibaca manusia mengenai jenis error.',
        example: 'Token JWT Tidak Valid atau Kedaluwarsa',
      },
      status: {
        type: 'integer',
        description: 'Kode status HTTP yang dihasilkan server untuk kejadian ini.',
        example: 401,
      },
      detail: {
        type: 'string',
        description: 'Penjelasan spesifik mengenai penyebab error pada permintaan ini.',
        example: "Klaim 'exp' pada JWT telah melewati waktu server saat ini.",
      },
      instance: {
        type: 'string',
        description: 'Referensi URI yang mengidentifikasi kejadian spesifik dari error ini.',
        format: 'uri',
        example: 'https://api.example.com/logs/req-9f8e7d6c',
      },
      errors: {
        type: 'array',
        description:
          'Daftar rincian kesalahan validasi per field apabila error disebabkan oleh input yang tidak valid.',
        items: {
          type: 'object',
          description: 'Detail kesalahan validasi pada tingkat field individual.',
          properties: {
            field: {
              type: 'string',
              description: 'Nama properti atau jalur JSON field yang bermasalah.',
              example: 'price',
            },
            code: {
              type: 'string',
              description: 'Kode kesalahan mesin untuk validasi field.',
              example: 'MIN_VALUE_VIOLATION',
            },
            message: {
              type: 'string',
              description: 'Pesan deskriptif kesalahan validasi pada field tersebut.',
              example: 'Harga tidak boleh negatif',
            },
          },
          required: ['field', 'code', 'message'],
        },
      },
    },
    required: ['type', 'title', 'status', 'detail'],
  },
  OperationStatusResponse: {
    type: 'object',
    description:
      'Respons standar untuk operasi aksi yang mengembalikan status keberhasilan dan pesan konfirmasi.',
    properties: {
      success: {
        type: 'boolean',
        description: 'Menandakan apakah operasi berhasil dieksekusi sepenuhnya.',
        example: true,
      },
      message: {
        type: 'string',
        description: 'Pesan konfirmasi yang menjelaskan hasil eksekusi operasi.',
        example: 'Token JWT berhasil dicabut dan sesi diakhiri.',
      },
      timestamp: {
        type: 'string',
        description: 'Waktu server saat operasi selesai diproses dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
    },
    required: ['success', 'message'],
  },
  PaginationMeta: {
    type: 'object',
    description: 'Metadata paginasi yang menyertai setiap daftar koleksi berhalaman.',
    properties: {
      page: {
        type: 'integer',
        description: 'Nomor halaman aktif saat ini (dimulai dari 1).',
        minimum: 1,
        example: 1,
      },
      limit: {
        type: 'integer',
        description: 'Jumlah maksimum item per halaman yang diterapkan.',
        minimum: 1,
        maximum: 100,
        example: 20,
      },
      total_items: {
        type: 'integer',
        description: 'Total keseluruhan rekaman data yang cocok dengan kriteria kueri.',
        minimum: 0,
        example: 240,
      },
      total_pages: {
        type: 'integer',
        description: 'Total halaman yang tersedia berdasarkan `total_items` dan `limit`.',
        minimum: 0,
        example: 12,
      },
      has_next: {
        type: 'boolean',
        description: 'Bernilai `true` apabila masih terdapat halaman berikutnya.',
        example: true,
      },
      has_prev: {
        type: 'boolean',
        description: 'Bernilai `true` apabila terdapat halaman sebelumnya.',
        example: false,
      },
    },
    required: ['page', 'limit', 'total_items', 'total_pages', 'has_next', 'has_prev'],
  },
  JwtClaims: {
    type: 'object',
    description:
      'Struktur payload klaim standar (RFC 7519) dan klaim otorisasi kustom yang tertanam di dalam JSON Web Token.',
    properties: {
      iss: {
        type: 'string',
        description: 'Issuer: pengidentifikasi penerbit resmi token JWT.',
        format: 'uri',
        example: 'https://api.example.com',
      },
      sub: {
        type: 'string',
        description: 'Subject: UUID v4 unik pengguna pemilik token.',
        format: 'uuid',
      },
      aud: {
        type: 'string',
        description: 'Audience: target layanan atau penerima yang berhak memproses token.',
        example: 'ecommerce-api',
      },
      exp: {
        type: 'integer',
        description: 'Expiration Time: stempel waktu Unix Epoch (detik) saat token kedaluwarsa.',
        example: 1797174000,
      },
      iat: {
        type: 'integer',
        description: 'Issued At: stempel waktu Unix Epoch (detik) saat token diterbitkan.',
        example: 1797170400,
      },
      jti: {
        type: 'string',
        description:
          'JWT ID: pengidentifikasi unik token (UUID v4) untuk keperluan pencabutan dan pencegahan replay attack.',
        format: 'uuid',
      },
      role: {
        type: 'string',
        description: 'Peran otorisasi utama pengguna yang disematkan ke dalam token.',
        enum: ['customer', 'merchant', 'admin'],
      },
      org_id: {
        type: ['string', 'null'],
        description:
          'UUID organisasi aktif yang sedang diakses pengguna atau `null` jika konteks personal.',
        format: 'uuid',
      },
      permissions: {
        type: 'array',
        description: 'Daftar izin granular yang dimiliki sesi token ini.',
        items: {
          type: 'string',
          description: 'Kode izin granular pada resource API.',
        },
        example: ['products:write', 'orders:read'],
      },
    },
    required: ['iss', 'sub', 'aud', 'exp', 'iat', 'jti', 'role', 'permissions'],
  },
  RegisterRequest: {
    type: 'object',
    description: 'Payload permintaan pendaftaran akun pengguna baru.',
    properties: {
      email: {
        type: 'string',
        description: 'Alamat email unik pengguna yang akan digunakan untuk login dan notifikasi.',
        format: 'email',
        example: 'siti.rahma@example.com',
      },
      password: {
        type: 'string',
        description:
          'Kata sandi akun (minimal 8 karakter, disarankan kombinasi huruf besar, kecil, angka, dan simbol).',
        format: 'password',
        minLength: 8,
      },
      full_name: {
        type: 'string',
        description: 'Nama lengkap pengguna sesuai identitas resmi.',
        minLength: 2,
        maxLength: 120,
        example: 'Siti Rahmawati',
      },
      phone: {
        type: 'string',
        description: 'Nomor telepon seluler dalam format internasional E.164.',
        pattern: '^\\+[1-9]\\d{7,14}$',
        example: '+6281234567890',
      },
    },
    required: ['email', 'password', 'full_name'],
  },
  LoginRequest: {
    type: 'object',
    description: 'Payload kredensial untuk memperoleh pasangan JWT access token dan refresh token.',
    properties: {
      email: {
        type: 'string',
        description: 'Alamat email terdaftar milik pengguna.',
        format: 'email',
        example: 'siti.rahma@example.com',
      },
      password: {
        type: 'string',
        description: 'Kata sandi akun pengguna.',
        format: 'password',
      },
      org_id: {
        type: 'string',
        description:
          'UUID organisasi opsional untuk langsung menyematkan konteks tenant ke dalam klaim `org_id` JWT.',
        format: 'uuid',
      },
      device_name: {
        type: 'string',
        description: 'Nama perangkat klien opsional untuk pencatatan sesi aktif.',
        example: 'Chrome on macOS',
      },
    },
    required: ['email', 'password'],
  },
  RefreshTokenRequest: {
    type: 'object',
    description:
      'Payload permintaan rotasi access token JWT menggunakan refresh token yang masih berlaku.',
    properties: {
      refresh_token: {
        type: 'string',
        description:
          'Token penyegar (refresh token) buram yang diterima saat autentikasi terakhir.',
      },
    },
    required: ['refresh_token'],
  },
  AuthTokenResponse: {
    type: 'object',
    description:
      'Respons autentikasi yang berisi token akses JWT, refresh token, masa berlaku, klaim terdekode, dan profil pengguna.',
    properties: {
      access_token: {
        type: 'string',
        description:
          'Token akses JWT bertanda tangan RS256 (format `header.payload.signature`) untuk header `Authorization: Bearer <token>`.',
      },
      refresh_token: {
        type: 'string',
        description:
          'Token penyegar berumur panjang (single-use rotation) untuk memperoleh pasangan JWT baru.',
      },
      token_type: {
        type: 'string',
        description: 'Jenis skema token autentikasi (selalu `Bearer`).',
        example: 'Bearer',
      },
      expires_in: {
        type: 'integer',
        description: 'Durasi masa berlaku `access_token` dalam satuan detik.',
        example: 3600,
      },
      claims: {
        $ref: '#/components/schemas/JwtClaims',
        description: 'Ringkasan klaim standar dan kustom yang dikodekan di dalam `access_token`.',
      },
      user: {
        $ref: '#/components/schemas/User',
        description: 'Objek profil lengkap pengguna yang berhasil terautentikasi.',
      },
    },
    required: ['access_token', 'refresh_token', 'token_type', 'expires_in', 'claims', 'user'],
  },
  JwtIntrospectionRequest: {
    type: 'object',
    description: 'Payload permintaan introspeksi status aktif dan klaim token JWT (RFC 7662).',
    properties: {
      token: {
        type: 'string',
        description:
          'String token JWT yang akan diperiksa validitas, masa berlaku, dan status pencabutannya.',
      },
    },
    required: ['token'],
  },
  JwtIntrospectionResponse: {
    type: 'object',
    description: 'Hasil pemeriksaan status aktif dan metadata klaim dari sebuah token JWT.',
    properties: {
      active: {
        type: 'boolean',
        description:
          'Bernilai `true` apabila tanda tangan JWT sah, belum kedaluwarsa, dan `jti` belum dicabut.',
      },
      claims: {
        $ref: '#/components/schemas/JwtClaims',
        description:
          'Klaim lengkap yang terkandung di dalam token apabila `active` bernilai `true`.',
      },
    },
    required: ['active'],
  },
  JwkKey: {
    type: 'object',
    description:
      'Representasi satu kunci publik kriptografis dalam format JSON Web Key (RFC 7517).',
    properties: {
      kty: {
        type: 'string',
        description: 'Key Type: jenis algoritma kriptografi kunci (misalnya `RSA` atau `EC`).',
        example: 'RSA',
      },
      use: {
        type: 'string',
        description: 'Public Key Use: peruntukan kunci (`sig` untuk verifikasi tanda tangan JWT).',
        example: 'sig',
      },
      alg: {
        type: 'string',
        description: 'Algorithm: algoritma penandatanganan JWT yang digunakan dengan kunci ini.',
        example: 'RS256',
      },
      kid: {
        type: 'string',
        description:
          'Key ID: pengidentifikasi unik versi kunci yang cocok dengan header `kid` pada JWT.',
        example: 'key-2026-01',
      },
      n: {
        type: 'string',
        description: 'Modulus kunci publik RSA yang dikodekan dalam Base64url.',
      },
      e: {
        type: 'string',
        description: 'Eksponen publik RSA yang dikodekan dalam Base64url.',
        example: 'AQAB',
      },
    },
    required: ['kty', 'use', 'alg', 'kid', 'n', 'e'],
  },
  JwksDocument: {
    type: 'object',
    description:
      'Dokumen JSON Web Key Set (JWKS - RFC 7517) berisi daftar kunci publik aktif untuk memverifikasi tanda tangan JWT secara lokal.',
    properties: {
      keys: {
        type: 'array',
        description:
          'Daftar kunci publik aktif dan kunci rotasi terbaru yang sah memverifikasi JWT.',
        items: {
          $ref: '#/components/schemas/JwkKey',
          description: 'Objek kunci publik JSON Web Key.',
        },
      },
    },
    required: ['keys'],
  },
  User: {
    type: 'object',
    description: 'Representasi lengkap entitas akun pengguna di dalam platform.',
    properties: {
      id: {
        type: 'string',
        description:
          'Pengidentifikasi unik permanen pengguna (UUID v4) yang dipetakan ke klaim `sub` JWT.',
        format: 'uuid',
      },
      email: {
        type: 'string',
        description: 'Alamat email terverifikasi milik pengguna.',
        format: 'email',
      },
      full_name: {
        type: 'string',
        description: 'Nama lengkap tampilan pengguna.',
        example: 'Siti Rahmawati',
      },
      phone: {
        type: ['string', 'null'],
        description: 'Nomor telepon seluler E.164 atau `null` jika belum diisi.',
        example: '+6281234567890',
      },
      role: {
        type: 'string',
        description: 'Peran otorisasi utama pengguna di tingkat platform.',
        enum: ['customer', 'merchant', 'admin'],
        example: 'merchant',
      },
      is_active: {
        type: 'boolean',
        description:
          'Status keaktifan akun; akun dengan nilai `false` tidak dapat menerbitkan JWT baru.',
        default: true,
      },
      created_at: {
        type: 'string',
        description: 'Stempel waktu pembuatan akun dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
      updated_at: {
        type: 'string',
        description: 'Stempel waktu pembaruan terakhir data akun dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
    },
    required: ['id', 'email', 'full_name', 'role', 'is_active', 'created_at'],
  },
  UpdateUserRequest: {
    type: 'object',
    description: 'Payload pembaruan sebagian (PATCH) untuk atribut profil pengguna saat ini.',
    properties: {
      full_name: {
        type: 'string',
        description: 'Nama lengkap baru pengguna.',
        minLength: 2,
        maxLength: 120,
      },
      phone: {
        type: 'string',
        description: 'Nomor telepon baru dalam format E.164.',
        pattern: '^\\+[1-9]\\d{7,14}$',
      },
    },
  },
  Organization: {
    type: 'object',
    description: 'Representasi entitas organisasi atau perusahaan (multi-tenant workspace).',
    properties: {
      id: {
        type: 'string',
        description:
          'Pengidentifikasi unik organisasi (UUID v4) yang dipetakan ke klaim `org_id` JWT.',
        format: 'uuid',
      },
      name: {
        type: 'string',
        description: 'Nama resmi badan usaha atau organisasi.',
        example: 'PT Nusantara Cloud Teknologi',
      },
      slug: {
        type: 'string',
        description: 'Pengidentifikasi URL-friendly yang unik secara global untuk organisasi.',
        pattern: '^[a-z0-9-]+$',
        example: 'nusantara-cloud',
      },
      plan: {
        type: 'string',
        description: 'Tingkat paket langganan komersial yang aktif pada organisasi.',
        enum: ['starter', 'growth', 'enterprise'],
        example: 'enterprise',
      },
      tax_id: {
        type: ['string', 'null'],
        description: 'Nomor Pokok Wajib Pajak (NPWP) atau identitas pajak perusahaan.',
        example: '01.234.567.8-901.000',
      },
      created_at: {
        type: 'string',
        description: 'Waktu pendaftaran organisasi dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
    },
    required: ['id', 'name', 'slug', 'plan', 'created_at'],
  },
  OrganizationInput: {
    type: 'object',
    description: 'Payload pembuatan atau pembaruan data organisasi.',
    properties: {
      name: {
        type: 'string',
        description: 'Nama organisasi yang akan ditampilkan di seluruh workspace.',
        minLength: 3,
        maxLength: 150,
      },
      slug: {
        type: 'string',
        description: 'Slug unik huruf kecil dan tanda hubung untuk sub-alamat organisasi.',
        pattern: '^[a-z0-9-]+$',
      },
      plan: {
        type: 'string',
        description: 'Pilihan paket langganan organisasi.',
        enum: ['starter', 'growth', 'enterprise'],
        default: 'starter',
      },
      tax_id: {
        type: 'string',
        description: 'Nomor registrasi pajak perusahaan opsional.',
      },
    },
    required: ['name', 'slug'],
  },
  OrgMemberInvite: {
    type: 'object',
    description: 'Payload undangan anggota baru untuk bergabung ke dalam organisasi.',
    properties: {
      email: {
        type: 'string',
        description: 'Alamat email calon anggota yang akan menerima tautan undangan.',
        format: 'email',
      },
      role: {
        type: 'string',
        description: 'Peran hak akses yang diberikan kepada anggota di dalam organisasi.',
        enum: ['owner', 'admin', 'member', 'viewer'],
        default: 'member',
      },
    },
    required: ['email', 'role'],
  },
  Category: {
    type: 'object',
    description: 'Node kategori dalam pohon taksonomi katalog produk.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik kategori (UUID v4).',
        format: 'uuid',
      },
      name: {
        type: 'string',
        description: 'Nama kategori produk yang ditampilkan kepada pembeli.',
        example: 'Komputer & Laptop',
      },
      slug: {
        type: 'string',
        description: 'Slug URL SEO-friendly untuk halaman kategori.',
        example: 'komputer-laptop',
      },
      parent_id: {
        type: ['string', 'null'],
        description:
          'UUID kategori induk apabila merupakan subkategori, atau `null` jika kategori akar.',
        format: 'uuid',
      },
      description: {
        type: ['string', 'null'],
        description: 'Penjelasan singkat mengenai cakupan produk di dalam kategori ini.',
      },
    },
    required: ['id', 'name', 'slug'],
  },
  CategoryInput: {
    type: 'object',
    description: 'Payload pembuatan atau pembaruan kategori produk.',
    properties: {
      name: {
        type: 'string',
        description: 'Nama kategori produk.',
        minLength: 2,
        maxLength: 100,
      },
      slug: {
        type: 'string',
        description: 'Slug unik kategori.',
        pattern: '^[a-z0-9-]+$',
      },
      parent_id: {
        type: ['string', 'null'],
        description: 'UUID kategori induk opsional.',
        format: 'uuid',
      },
      description: {
        type: 'string',
        description: 'Deskripsi kategori produk.',
      },
    },
    required: ['name', 'slug'],
  },
  Product: {
    type: 'object',
    description: 'Representasi lengkap item produk di dalam katalog e-commerce.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik produk (UUID v4).',
        format: 'uuid',
      },
      sku: {
        type: 'string',
        description: 'Stock Keeping Unit (kode unik inventaris produk).',
        example: 'SKU-MBP14-2026',
      },
      name: {
        type: 'string',
        description: 'Judul atau nama produk komersial.',
        example: 'MacBook Pro 14 M5',
      },
      description: {
        type: 'string',
        description: 'Deskripsi terperinci spesifikasi, fitur, dan kelengkapan produk.',
      },
      category_id: {
        type: 'string',
        description: 'UUID kategori tempat produk ini diklasifikasikan.',
        format: 'uuid',
      },
      price: {
        type: 'number',
        description: 'Harga jual satuan produk dalam mata uang yang ditentukan.',
        format: 'double',
        minimum: 0,
        example: 32999000,
      },
      currency: {
        type: 'string',
        description: 'Kode mata uang ISO 4217 tiga huruf.',
        minLength: 3,
        maxLength: 3,
        example: 'IDR',
      },
      status: {
        type: 'string',
        description: 'Status siklus hidup publikasi produk.',
        enum: ['draft', 'active', 'archived'],
        example: 'active',
      },
      tags: {
        type: 'array',
        description: 'Daftar kata kunci untuk pengindeksan pencarian dan rekomendasi.',
        items: {
          type: 'string',
          description: 'Label kata kunci pencarian produk.',
        },
      },
      images: {
        type: 'array',
        description: 'Daftar URL foto produk dari berbagai sudut.',
        items: {
          type: 'string',
          description: 'URL gambar produk beresolusi tinggi.',
          format: 'uri',
        },
      },
      created_at: {
        type: 'string',
        description: 'Stempel waktu pembuatan entitas produk.',
        format: 'date-time',
      },
    },
    required: ['id', 'sku', 'name', 'price', 'currency', 'status', 'created_at'],
  },
  ProductInput: {
    type: 'object',
    description: 'Payload penuh untuk membuat atau mengganti seluruh atribut produk.',
    properties: {
      sku: {
        type: 'string',
        description: 'Kode SKU unik produk.',
        minLength: 3,
        maxLength: 64,
      },
      name: {
        type: 'string',
        description: 'Nama produk.',
        minLength: 3,
        maxLength: 200,
      },
      description: {
        type: 'string',
        description: 'Deskripsi lengkap produk.',
      },
      category_id: {
        type: 'string',
        description: 'UUID kategori produk.',
        format: 'uuid',
      },
      price: {
        type: 'number',
        description: 'Harga satuan produk (tidak boleh negatif).',
        minimum: 0,
      },
      currency: {
        type: 'string',
        description: 'Kode mata uang ISO 4217.',
        default: 'IDR',
        minLength: 3,
        maxLength: 3,
      },
      status: {
        type: 'string',
        description: 'Status awal publikasi produk.',
        enum: ['draft', 'active', 'archived'],
        default: 'active',
      },
      tags: {
        type: 'array',
        description: 'Daftar tag opsional untuk produk.',
        items: {
          type: 'string',
          description: 'Tag kata kunci produk.',
        },
      },
      images: {
        type: 'array',
        description: 'Daftar URI gambar produk.',
        items: {
          type: 'string',
          description: 'URI gambar produk.',
          format: 'uri',
        },
      },
    },
    required: ['sku', 'name', 'price', 'currency'],
  },
  ProductPatch: {
    type: 'object',
    description:
      'Payload pembaruan parsial untuk mengubah harga, nama, atau status publikasi produk.',
    properties: {
      name: {
        type: 'string',
        description: 'Nama produk baru opsional.',
      },
      description: {
        type: 'string',
        description: 'Deskripsi produk baru opsional.',
      },
      price: {
        type: 'number',
        description: 'Harga satuan baru opsional.',
        minimum: 0,
      },
      status: {
        type: 'string',
        description: 'Status siklus hidup baru opsional.',
        enum: ['draft', 'active', 'archived'],
      },
    },
  },
  ProductSearchQuery: {
    type: 'object',
    description:
      'Payload pencarian produk terstruktur untuk metode HTTP QUERY (RFC 10008 / OpenAPI 3.2).',
    properties: {
      keyword: {
        type: 'string',
        description: 'Kata kunci pencarian teks bebas pada nama, SKU, dan deskripsi produk.',
        example: 'laptop',
      },
      category_ids: {
        type: 'array',
        description: 'Daftar UUID kategori untuk membatasi ruang lingkup pencarian.',
        items: {
          type: 'string',
          description: 'UUID kategori yang disertakan dalam filter.',
          format: 'uuid',
        },
      },
      price_range: {
        type: 'object',
        description: 'Rentang batas harga minimum dan maksimum dalam pencarian produk.',
        properties: {
          min: {
            type: 'number',
            description: 'Batas harga terendah (inklusif).',
            minimum: 0,
            example: 5000000,
          },
          max: {
            type: 'number',
            description: 'Batas harga tertinggi (inklusif).',
            minimum: 0,
            example: 35000000,
          },
        },
      },
      in_stock_only: {
        type: 'boolean',
        description: 'Jika `true`, hanya mengembalikan produk yang memiliki stok tersedia > 0.',
        default: false,
      },
      sort_by: {
        type: 'array',
        description: 'Daftar kriteria pengurutan berjenjang.',
        items: {
          type: 'object',
          description: 'Aturan pengurutan multi-kolom untuk hasil pencarian.',
          properties: {
            field: {
              type: 'string',
              description: 'Nama field yang menjadi dasar pengurutan.',
              enum: ['price', 'created_at', 'name', 'relevance'],
            },
            direction: {
              type: 'string',
              description: 'Arah pengurutan naik atau turun.',
              enum: ['asc', 'desc'],
            },
          },
          required: ['field', 'direction'],
        },
      },
      page: {
        type: 'integer',
        description: 'Nomor halaman hasil pencarian.',
        minimum: 1,
        default: 1,
      },
      limit: {
        type: 'integer',
        description: 'Jumlah maksimum item per halaman.',
        minimum: 1,
        maximum: 100,
        default: 20,
      },
    },
  },
  Warehouse: {
    type: 'object',
    description: 'Representasi fasilitas gudang fisik penyimpanan barang.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik gudang (UUID v4).',
        format: 'uuid',
      },
      code: {
        type: 'string',
        description: 'Kode pendek operasional gudang.',
        example: 'WH-JKT-01',
      },
      name: {
        type: 'string',
        description: 'Nama lengkap fasilitas gudang.',
        example: 'Pusat Distribusi Jakarta Utara',
      },
      city: {
        type: 'string',
        description: 'Kota lokasi gudang berada.',
        example: 'Jakarta',
      },
      is_active: {
        type: 'boolean',
        description: 'Menandakan apakah gudang aktif melayani pemenuhan pesanan.',
        default: true,
      },
    },
    required: ['id', 'code', 'name', 'city', 'is_active'],
  },
  WarehouseInput: {
    type: 'object',
    description: 'Payload pendaftaran gudang distribusi baru.',
    properties: {
      code: {
        type: 'string',
        description: 'Kode unik gudang.',
        minLength: 3,
        maxLength: 32,
      },
      name: {
        type: 'string',
        description: 'Nama gudang.',
        minLength: 3,
        maxLength: 120,
      },
      city: {
        type: 'string',
        description: 'Kota lokasi gudang.',
      },
      is_active: {
        type: 'boolean',
        description: 'Status operasional awal gudang.',
        default: true,
      },
    },
    required: ['code', 'name', 'city'],
  },
  InventoryStatus: {
    type: 'object',
    description: 'Ringkasan ketersediaan stok produk secara agregat maupun terperinci per gudang.',
    properties: {
      product_id: {
        type: 'string',
        description: 'UUID produk yang diperiksa status stoknya.',
        format: 'uuid',
      },
      total_available: {
        type: 'integer',
        description:
          'Total unit stok siap jual di seluruh gudang aktif (dikurangi stok tereservasi).',
        minimum: 0,
      },
      warehouses: {
        type: 'array',
        description: 'Daftar rincian stok per lokasi gudang.',
        items: {
          type: 'object',
          description: 'Rincian kuantitas stok produk pada satu gudang spesifik.',
          properties: {
            warehouse_id: {
              type: 'string',
              description: 'UUID gudang penyimpanan.',
              format: 'uuid',
            },
            warehouse_code: {
              type: 'string',
              description: 'Kode operasional gudang.',
              example: 'WH-JKT-01',
            },
            quantity: {
              type: 'integer',
              description: 'Jumlah fisik total unit di gudang tersebut.',
              minimum: 0,
            },
            reserved: {
              type: 'integer',
              description:
                'Jumlah unit yang sedang dikunci untuk pesanan yang menunggu pembayaran/pengiriman.',
              minimum: 0,
            },
          },
          required: ['warehouse_id', 'warehouse_code', 'quantity', 'reserved'],
        },
      },
    },
    required: ['product_id', 'total_available', 'warehouses'],
  },
  InventoryAdjustment: {
    type: 'object',
    description: 'Payload pencatatan mutasi atau penyesuaian kuantitas stok gudang.',
    properties: {
      warehouse_id: {
        type: 'string',
        description: 'UUID gudang tempat penyesuaian stok dilakukan.',
        format: 'uuid',
      },
      delta: {
        type: 'integer',
        description:
          'Selisih perubahan jumlah stok (positif untuk penambahan, negatif untuk pengurangan).',
        example: 50,
      },
      reason: {
        type: 'string',
        description: 'Kategori alasan mutasi stok untuk jejak audit.',
        enum: ['restock', 'damage', 'audit', 'return'],
      },
      notes: {
        type: 'string',
        description: 'Catatan tambahan atau nomor referensi dokumen gudang.',
      },
    },
    required: ['warehouse_id', 'delta', 'reason'],
  },
  CartItem: {
    type: 'object',
    description: 'Satu baris item produk di dalam keranjang belanja atau pesanan.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik baris item (UUID v4).',
        format: 'uuid',
      },
      product_id: {
        type: 'string',
        description: 'UUID produk yang dibeli.',
        format: 'uuid',
      },
      product_name: {
        type: 'string',
        description: 'Snapshot nama produk saat ditambahkan.',
        example: 'MacBook Pro 14 M5',
      },
      quantity: {
        type: 'integer',
        description: 'Jumlah unit produk yang dipesan.',
        minimum: 1,
        example: 1,
      },
      unit_price: {
        type: 'number',
        description: 'Harga satuan produk pada saat transaksi.',
        minimum: 0,
        example: 32999000,
      },
    },
    required: ['id', 'product_id', 'product_name', 'quantity', 'unit_price'],
  },
  Cart: {
    type: 'object',
    description:
      'Representasi keranjang belanja aktif milik pengguna yang terikat pada klaim `sub` JWT.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik keranjang belanja (UUID v4).',
        format: 'uuid',
      },
      items: {
        type: 'array',
        description: 'Daftar seluruh item yang berada di dalam keranjang belanja.',
        items: {
          $ref: '#/components/schemas/CartItem',
          description: 'Item individual di dalam keranjang.',
        },
      },
      subtotal: {
        type: 'number',
        description: 'Total nilai belanja sebelum ongkos kirim, pajak, dan potongan kupon.',
        minimum: 0,
      },
      currency: {
        type: 'string',
        description: 'Kode mata uang ISO 4217 keranjang belanja.',
        example: 'IDR',
      },
    },
    required: ['id', 'items', 'subtotal', 'currency'],
  },
  AddCartItemRequest: {
    type: 'object',
    description: 'Payload penambahan produk ke keranjang belanja.',
    properties: {
      product_id: {
        type: 'string',
        description: 'UUID produk yang akan ditambahkan ke keranjang.',
        format: 'uuid',
      },
      quantity: {
        type: 'integer',
        description: 'Jumlah unit yang ingin ditambahkan.',
        minimum: 1,
        default: 1,
      },
    },
    required: ['product_id', 'quantity'],
  },
  UpdateCartItemRequest: {
    type: 'object',
    description: 'Payload pembaruan kuantitas item di dalam keranjang belanja.',
    properties: {
      quantity: {
        type: 'integer',
        description: 'Kuantitas baru item keranjang (minimal 1).',
        minimum: 1,
      },
    },
    required: ['quantity'],
  },
  Address: {
    type: 'object',
    description: 'Struktur alamat fisik pengiriman maupun penagihan.',
    properties: {
      recipient_name: {
        type: 'string',
        description: 'Nama lengkap penerima paket di alamat tujuan.',
        example: 'Budi Santoso',
      },
      phone: {
        type: 'string',
        description: 'Nomor telepon penerima yang dapat dihubungi kurir.',
        example: '+6281298765432',
      },
      street: {
        type: 'string',
        description: 'Nama jalan, nomor bangunan, RT/RW, dan patokan lokasi.',
        example: 'Jl. Jend. Sudirman Kav. 52-53',
      },
      city: {
        type: 'string',
        description: 'Nama kota atau kabupaten tujuan.',
        example: 'Jakarta Selatan',
      },
      province: {
        type: 'string',
        description: 'Nama provinsi tujuan.',
        example: 'DKI Jakarta',
      },
      postal_code: {
        type: 'string',
        description: 'Kode pos 5 digit wilayah tujuan.',
        example: '12190',
      },
      country: {
        type: 'string',
        description: 'Kode negara dua huruf ISO 3166-1 alpha-2.',
        minLength: 2,
        maxLength: 2,
        default: 'ID',
        example: 'ID',
      },
    },
    required: ['recipient_name', 'phone', 'street', 'city', 'postal_code', 'country'],
  },
  Order: {
    type: 'object',
    description: 'Representasi lengkap transaksi pesanan pelanggan.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik pesanan (UUID v4).',
        format: 'uuid',
      },
      order_number: {
        type: 'string',
        description: 'Nomor referensi pesanan yang mudah dibaca manusia.',
        example: 'ORD-2026-009481',
      },
      status: {
        type: 'string',
        description: 'Status siklus pemrosesan pesanan saat ini.',
        enum: ['pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'],
      },
      items: {
        type: 'array',
        description: 'Daftar item produk beserta harga terkunci dalam pesanan.',
        items: {
          $ref: '#/components/schemas/CartItem',
          description: 'Baris item produk yang dibeli.',
        },
      },
      shipping_address: {
        $ref: '#/components/schemas/Address',
        description: 'Alamat tujuan pengiriman paket untuk pesanan ini.',
      },
      total_amount: {
        type: 'number',
        description: 'Nilai total akhir yang harus dibayar termasuk ongkos kirim dan diskon.',
        minimum: 0,
      },
      currency: {
        type: 'string',
        description: 'Kode mata uang ISO 4217 pesanan.',
        example: 'IDR',
      },
      created_at: {
        type: 'string',
        description: 'Stempel waktu pembuatan pesanan dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
    },
    required: [
      'id',
      'order_number',
      'status',
      'items',
      'shipping_address',
      'total_amount',
      'currency',
      'created_at',
    ],
  },
  CreateOrderRequest: {
    type: 'object',
    description: 'Payload pembuatan pesanan baru dari keranjang belanja aktif pengguna.',
    properties: {
      shipping_address: {
        $ref: '#/components/schemas/Address',
        description: 'Alamat pengiriman tujuan untuk pesanan baru.',
      },
      shipping_service: {
        type: 'string',
        description: 'Kode layanan kurir pengiriman yang dipilih.',
        example: 'JNE-REG',
      },
      promo_code: {
        type: 'string',
        description: 'Kode kupon promosi opsional untuk mendapatkan potongan harga.',
        example: 'HEMAT2026',
      },
      callback_url: {
        type: 'string',
        description:
          'URL webhook opsional milik klien untuk menerima notifikasi perubahan status pesanan secara asinkron.',
        format: 'uri',
        example: 'https://client.example.com/callbacks/orders',
      },
      notes: {
        type: 'string',
        description: 'Catatan instruksi khusus untuk penjual atau kurir.',
      },
    },
    required: ['shipping_address', 'shipping_service'],
  },
  OrderSearchQuery: {
    type: 'object',
    description: 'Payload pencarian pesanan lanjutan menggunakan metode HTTP QUERY.',
    properties: {
      statuses: {
        type: 'array',
        description: 'Daftar status pesanan yang ingin dicari.',
        items: {
          type: 'string',
          description: 'Status pesanan yang difilter.',
        },
      },
      order_number: {
        type: 'string',
        description: 'Pencarian parsial atau tepat berdasarkan nomor pesanan.',
      },
      date_from: {
        type: 'string',
        description: 'Batas awal tanggal pembuatan pesanan (ISO 8601).',
        format: 'date-time',
      },
      date_to: {
        type: 'string',
        description: 'Batas akhir tanggal pembuatan pesanan (ISO 8601).',
        format: 'date-time',
      },
      min_total: {
        type: 'number',
        description: 'Nilai minimum total transaksi pesanan.',
        minimum: 0,
      },
      page: {
        type: 'integer',
        description: 'Nomor halaman paginasi.',
        minimum: 1,
        default: 1,
      },
      limit: {
        type: 'integer',
        description: 'Jumlah maksimum pesanan per halaman.',
        minimum: 1,
        maximum: 100,
        default: 20,
      },
    },
  },
  UpdateOrderStatusRequest: {
    type: 'object',
    description: 'Payload pembaruan status pemenuhan pesanan oleh merchant atau sistem gudang.',
    properties: {
      status: {
        type: 'string',
        description: 'Status tahapan pemrosesan pesanan berikutnya.',
        enum: ['processing', 'shipped', 'delivered'],
      },
    },
    required: ['status'],
  },
  CreditCardDetails: {
    type: 'object',
    description: 'Detail instrumen pembayaran kartu kredit atau debit ter-tokenisasi.',
    properties: {
      method_type: {
        type: 'string',
        description: 'Discriminator tipe metode pembayaran (bernilai `credit_card`).',
        const: 'credit_card',
      },
      card_token: {
        type: 'string',
        description: 'Token kartu aman hasil enkripsi PCI-DSS dari payment gateway.',
      },
      installment_months: {
        type: 'integer',
        description: 'Tenor cicilan dalam bulan (0 untuk pembayaran penuh).',
        enum: [0, 3, 6, 12],
        default: 0,
      },
    },
    required: ['method_type', 'card_token'],
  },
  VirtualAccountDetails: {
    type: 'object',
    description: 'Detail instrumen pembayaran transfer bank Virtual Account.',
    properties: {
      method_type: {
        type: 'string',
        description: 'Discriminator tipe metode pembayaran (bernilai `virtual_account`).',
        const: 'virtual_account',
      },
      bank_code: {
        type: 'string',
        description: 'Kode bank penerbit nomor Virtual Account.',
        enum: ['BCA', 'MANDIRI', 'BNI', 'BRI', 'PERMATA'],
      },
    },
    required: ['method_type', 'bank_code'],
  },
  QrisDetails: {
    type: 'object',
    description: 'Detail instrumen pembayaran kode QR standar nasional (QRIS).',
    properties: {
      method_type: {
        type: 'string',
        description: 'Discriminator tipe metode pembayaran (bernilai `qris`).',
        const: 'qris',
      },
      acquirer: {
        type: 'string',
        description: 'Penyedia jasa sistem pembayaran penyelenggara QRIS.',
        default: 'GOPAY',
      },
    },
    required: ['method_type'],
  },
  GenericWalletDetails: {
    type: 'object',
    description:
      'Skema fallback bawaan (defaultMapping) untuk kanal pembayaran dompet digital lainnya.',
    properties: {
      method_type: {
        type: 'string',
        description: 'Nama kanal pembayaran alternatif.',
        example: 'ewallet',
      },
      provider: {
        type: 'string',
        description: 'Nama penyedia layanan dompet digital.',
        example: 'OVO',
      },
      redirect_url: {
        type: 'string',
        description: 'URL pengalihan kembali setelah otorisasi pembayaran selesai.',
        format: 'uri',
      },
    },
    required: ['method_type', 'provider'],
  },
  PaymentMethodSelection: {
    description:
      'Skema polimorfik pemilihan instrumen pembayaran menggunakan `discriminator` dan `defaultMapping` OpenAPI 3.2.1.',
    oneOf: [
      {
        $ref: '#/components/schemas/CreditCardDetails',
      },
      {
        $ref: '#/components/schemas/VirtualAccountDetails',
      },
      {
        $ref: '#/components/schemas/QrisDetails',
      },
      {
        $ref: '#/components/schemas/GenericWalletDetails',
      },
    ],
    discriminator: {
      propertyName: 'method_type',
      mapping: {
        credit_card: '#/components/schemas/CreditCardDetails',
        virtual_account: '#/components/schemas/VirtualAccountDetails',
        qris: '#/components/schemas/QrisDetails',
      },
      defaultMapping: '#/components/schemas/GenericWalletDetails',
    },
  },
  PaymentIntentRequest: {
    type: 'object',
    description: 'Payload pembuatan sesi niat pembayaran (Payment Intent) untuk suatu pesanan.',
    properties: {
      order_id: {
        type: 'string',
        description: 'UUID pesanan yang akan dibayar.',
        format: 'uuid',
      },
      payment_details: {
        $ref: '#/components/schemas/PaymentMethodSelection',
        description: 'Konfigurasi spesifik instrumen pembayaran yang dipilih pengguna.',
      },
    },
    required: ['order_id', 'payment_details'],
  },
  Payment: {
    type: 'object',
    description: 'Representasi transaksi pembayaran beserta status penyelesaiannya.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik transaksi pembayaran (UUID v4).',
        format: 'uuid',
      },
      order_id: {
        type: 'string',
        description: 'UUID pesanan yang terkait dengan pembayaran ini.',
        format: 'uuid',
      },
      amount: {
        type: 'number',
        description: 'Nominal uang yang ditagihkan pada transaksi ini.',
        minimum: 0,
      },
      currency: {
        type: 'string',
        description: 'Kode mata uang ISO 4217 transaksi.',
        example: 'IDR',
      },
      status: {
        type: 'string',
        description: 'Status pemrosesan pembayaran saat ini.',
        enum: ['pending', 'succeeded', 'failed', 'refunded'],
      },
      method: {
        type: 'string',
        description: 'Jenis metode pembayaran yang digunakan.',
        example: 'virtual_account',
      },
      checkout_url: {
        type: ['string', 'null'],
        description: 'URL halaman pembayaran interaktif atau `null` jika pembayaran non-redirect.',
        format: 'uri',
      },
    },
    required: ['id', 'order_id', 'amount', 'currency', 'status', 'method'],
  },
  RefundRequest: {
    type: 'object',
    description: 'Payload pengajuan pengembalian dana (refund) penuh maupun sebagian.',
    properties: {
      amount: {
        type: 'number',
        description: 'Nominal dana yang akan dikembalikan kepada pembeli.',
        minimum: 1,
      },
      reason: {
        type: 'string',
        description: 'Alasan resmi pengajuan pengembalian dana.',
        minLength: 5,
        maxLength: 500,
      },
    },
    required: ['amount', 'reason'],
  },
  Shipment: {
    type: 'object',
    description: 'Representasi pengiriman paket logistik beserta nomor resi pelacakan.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik pengiriman (UUID v4).',
        format: 'uuid',
      },
      order_id: {
        type: 'string',
        description: 'UUID pesanan yang dikirim.',
        format: 'uuid',
      },
      carrier: {
        type: 'string',
        description: 'Nama perusahaan jasa kurir pengiriman.',
        example: 'JNE',
      },
      tracking_number: {
        type: 'string',
        description: 'Nomor resi atau Air Waybill (AWB) dari pihak kurir.',
        example: 'JNE882910029',
      },
      status: {
        type: 'string',
        description: 'Status terkini perjalanan paket logistik.',
        enum: ['label_created', 'in_transit', 'out_for_delivery', 'delivered'],
      },
      estimated_delivery: {
        type: 'string',
        description: 'Perkiraan tanggal paket tiba di alamat tujuan (ISO 8601 date).',
        format: 'date',
      },
    },
    required: ['id', 'order_id', 'carrier', 'tracking_number', 'status'],
  },
  CreateShipmentRequest: {
    type: 'object',
    description: 'Payload pembuatan resi pengiriman baru untuk pesanan yang siap dikirim.',
    properties: {
      order_id: {
        type: 'string',
        description: 'UUID pesanan yang akan dibuatkan pengiriman.',
        format: 'uuid',
      },
      carrier: {
        type: 'string',
        description: 'Kode ekspedisi kurir pengiriman.',
        example: 'JNE',
      },
      service_code: {
        type: 'string',
        description: 'Kode jenis layanan pengiriman kurir.',
        example: 'REG',
      },
    },
    required: ['order_id', 'carrier', 'service_code'],
  },
  Review: {
    type: 'object',
    description: 'Representasi ulasan dan penilaian bintang dari pembeli terhadap suatu produk.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik ulasan (UUID v4).',
        format: 'uuid',
      },
      product_id: {
        type: 'string',
        description: 'UUID produk yang diulas.',
        format: 'uuid',
      },
      user_id: {
        type: 'string',
        description: 'UUID pengguna yang menulis ulasan.',
        format: 'uuid',
      },
      rating: {
        type: 'integer',
        description: 'Skor penilaian kualitas produk dari skala 1 hingga 5 bintang.',
        minimum: 1,
        maximum: 5,
      },
      comment: {
        type: 'string',
        description: 'Teks komentar ulasan pengalaman penggunaan produk.',
      },
      created_at: {
        type: 'string',
        description: 'Stempel waktu penerbitan ulasan dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
    },
    required: ['id', 'product_id', 'user_id', 'rating', 'created_at'],
  },
  ReviewInput: {
    type: 'object',
    description: 'Payload pengiriman ulasan dan rating produk baru.',
    properties: {
      rating: {
        type: 'integer',
        description: 'Nilai rating bintang (1 = sangat buruk, 5 = sangat memuaskan).',
        minimum: 1,
        maximum: 5,
      },
      comment: {
        type: 'string',
        description: 'Isi komentar ulasan opsional maksimal 1000 karakter.',
        maxLength: 1000,
      },
    },
    required: ['rating'],
  },
  PromoValidationRequest: {
    type: 'object',
    description: 'Payload pengecekan kelayakan dan perhitungan nilai potongan kode kupon promo.',
    properties: {
      code: {
        type: 'string',
        description: 'Kode kupon promosi yang dimasukkan pengguna.',
        example: 'HEMAT2026',
      },
      cart_subtotal: {
        type: 'number',
        description: 'Nilai subtotal belanja saat ini untuk mengevaluasi syarat minimum transaksi.',
        minimum: 0,
      },
    },
    required: ['code', 'cart_subtotal'],
  },
  PromoValidationResponse: {
    type: 'object',
    description: 'Hasil evaluasi validasi kode kupon promosi.',
    properties: {
      valid: {
        type: 'boolean',
        description: 'Bernilai `true` apabila kode promo sah dan memenuhi seluruh syarat.',
      },
      code: {
        type: 'string',
        description: 'Kode kupon promosi yang divalidasi.',
      },
      discount_amount: {
        type: 'number',
        description: 'Nominal potongan harga yang berhak diperoleh pengguna.',
        minimum: 0,
      },
      message: {
        type: 'string',
        description: 'Keterangan tambahan mengenai status validasi atau alasan penolakan promo.',
      },
    },
    required: ['valid', 'code', 'discount_amount', 'message'],
  },
  Webhook: {
    type: 'object',
    description:
      'Konfigurasi langganan webhook keluar untuk menerima notifikasi event secara real-time.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik langganan webhook (UUID v4).',
        format: 'uuid',
      },
      url: {
        type: 'string',
        description: 'Endpoint HTTPS tujuan tempat payload event akan dikirimkan via HTTP POST.',
        format: 'uri',
      },
      events: {
        type: 'array',
        description: 'Daftar topik event yang memicu pengiriman webhook.',
        items: {
          type: 'string',
          description: 'Nama jenis event yang dilanggan.',
        },
      },
      is_active: {
        type: 'boolean',
        description: 'Menandakan apakah pengiriman webhook sedang aktif.',
        default: true,
      },
    },
    required: ['id', 'url', 'events', 'is_active'],
  },
  WebhookInput: {
    type: 'object',
    description: 'Payload pendaftaran endpoint webhook baru.',
    properties: {
      url: {
        type: 'string',
        description: 'URL HTTPS publik penerima webhook.',
        format: 'uri',
        example: 'https://merchant.example.com/webhooks/platform',
      },
      events: {
        type: 'array',
        description: 'Daftar event yang ingin diterima.',
        items: {
          type: 'string',
          description: 'Nama event domain.',
        },
        example: ['order.created', 'payment.succeeded', 'inventory.low_stock'],
      },
    },
    required: ['url', 'events'],
  },
  WebhookEventEnvelope: {
    type: 'object',
    description:
      'Amplop standar payload event yang dikirimkan pada top-level webhooks maupun callbacks.',
    properties: {
      event_id: {
        type: 'string',
        description:
          'Pengidentifikasi unik pengiriman event untuk menjamin idempotensi di sisi penerima.',
        format: 'uuid',
      },
      event_type: {
        type: 'string',
        description: 'Nama jenis event domain yang terjadi.',
        example: 'order.created',
      },
      occurred_at: {
        type: 'string',
        description: 'Waktu terjadinya peristiwa di server sumber dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
      data: {
        type: 'object',
        description: 'Muatan data spesifik sesuai dengan `event_type` yang dipicu.',
        properties: {
          resource_id: {
            type: 'string',
            description: 'UUID entitas utama yang mengalami perubahan.',
            format: 'uuid',
          },
          resource_type: {
            type: 'string',
            description: 'Jenis entitas domain (misalnya `order`, `payment`, `product`).',
            example: 'order',
          },
          status: {
            type: 'string',
            description: 'Status terkini entitas setelah peristiwa terjadi.',
            example: 'paid',
          },
        },
        required: ['resource_id', 'resource_type', 'status'],
      },
    },
    required: ['event_id', 'event_type', 'occurred_at', 'data'],
  },
  StreamServerEvent: {
    type: 'object',
    description:
      'Skema setiap item event dalam aliran Server-Sent Events (`text/event-stream`) menggunakan `itemSchema` OpenAPI 3.2.',
    properties: {
      id: {
        type: 'string',
        description:
          'Nomor urut atau ID event SSE untuk mendukung fitur `Last-Event-ID` reconnect.',
      },
      event: {
        type: 'string',
        description: 'Nama tipe event SSE.',
        enum: ['order.updated', 'inventory.changed', 'heartbeat'],
      },
      data: {
        type: 'string',
        description: 'String JSON berserialisasi yang memuat detail payload event real-time.',
      },
      retry: {
        type: 'integer',
        description: 'Saran waktu tunggu koneksi ulang otomatis dalam milidetik.',
        example: 3000,
      },
    },
    required: ['id', 'event', 'data'],
  },
  TransactionExportRecord: {
    type: 'object',
    description:
      'Skema setiap baris objek JSON dalam aliran ekspor JSON Lines (`application/jsonl`) menggunakan `itemSchema` OpenAPI 3.2.',
    properties: {
      transaction_id: {
        type: 'string',
        description: 'UUID transaksi keuangan yang diekspor.',
        format: 'uuid',
      },
      order_number: {
        type: 'string',
        description: 'Nomor referensi pesanan terkait.',
        example: 'ORD-2026-009481',
      },
      gross_amount: {
        type: 'number',
        description: 'Nilai bruto transaksi sebelum biaya layanan.',
      },
      net_amount: {
        type: 'number',
        description: 'Nilai bersih yang diterima merchant.',
      },
      currency: {
        type: 'string',
        description: 'Kode mata uang ISO 4217.',
        example: 'IDR',
      },
      settled_at: {
        type: 'string',
        description: 'Waktu penyelesaian dana dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
    },
    required: [
      'transaction_id',
      'order_number',
      'gross_amount',
      'net_amount',
      'currency',
      'settled_at',
    ],
  },
  AuditLogEntry: {
    type: 'object',
    description:
      'Rekaman jejak audit keamanan atas setiap tindakan perubahan data di dalam sistem.',
    properties: {
      id: {
        type: 'string',
        description: 'Pengidentifikasi unik entri log audit (UUID v4).',
        format: 'uuid',
      },
      actor_id: {
        type: 'string',
        description: 'UUID pengguna atau subjek JWT (`sub`) yang melakukan tindakan.',
        format: 'uuid',
      },
      action: {
        type: 'string',
        description: 'Nama aksi yang dieksekusi (misalnya `product.price.updated`).',
        example: 'product.price.updated',
      },
      target_resource: {
        type: 'string',
        description: 'Jenis dan ID sumber daya yang menjadi sasaran aksi.',
        example: 'product:550e8400-e29b-41d4-a716-446655440010',
      },
      ip_address: {
        type: 'string',
        description: 'Alamat IPv4 atau IPv6 sumber permintaan.',
        example: '203.0.113.42',
      },
      created_at: {
        type: 'string',
        description: 'Stempel waktu pencatatan log audit dalam format ISO 8601 UTC.',
        format: 'date-time',
      },
    },
    required: ['id', 'actor_id', 'action', 'target_resource', 'created_at'],
  },
  AuditLogFilterQuery: {
    type: 'object',
    description:
      'Skema terstruktur untuk parameter `in: querystring` pada endpoint penelusuran log audit.',
    properties: {
      actor_id: {
        type: 'string',
        description: 'Filter log berdasarkan UUID aktor pelaksana.',
        format: 'uuid',
      },
      action: {
        type: 'string',
        description: 'Filter log berdasarkan nama aksi spesifik.',
        example: 'order.cancelled',
      },
      from: {
        type: 'string',
        description: 'Batas awal waktu pencarian log audit (ISO 8601).',
        format: 'date-time',
      },
      to: {
        type: 'string',
        description: 'Batas akhir waktu pencarian log audit (ISO 8601).',
        format: 'date-time',
      },
      page: {
        type: 'integer',
        minimum: 1,
        default: 1,
        description: 'Indeks halaman data yang diminta oleh klien.',
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 20,
        description: 'Batas ukuran halaman (page size) untuk pengendalian beban payload.',
      },
    },
  },
} as const;

export const components = {
  schemas,
  securitySchemes: {
    BearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description:
        'Autentikasi tunggal berbasis JSON Web Token (JWT - RFC 7519) bertanda tangan asimetris RS256. Klien wajib menyertakan header `Authorization: Bearer <access_token>` pada setiap permintaan terproteksi. Payload JWT memuat klaim standar (`iss`, `sub`, `aud`, `exp`, `iat`, `jti`) serta klaim otorisasi (`role`, `org_id`, `permissions`).',
    },
  },
  headers: {
    XRequestIdHeader: {
      description:
        'ID korelasi unik (UUID v4) untuk melacak permintaan di seluruh layanan terdistribusi dan log audit.',
      required: true,
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'Nilai UUID v4 yang dihasilkan oleh API Gateway untuk setiap permintaan HTTP.',
      },
    },
    XRateLimitRemainingHeader: {
      description:
        'Jumlah sisa kuota permintaan API yang masih tersedia dalam jendela waktu saat ini berdasarkan klaim subjek JWT.',
      required: false,
      schema: {
        type: 'integer',
        minimum: 0,
        description:
          'Angka bulat non-negatif yang menunjukkan sisa kuota request sebelum terkena HTTP 429.',
      },
    },
    LocationHeader: {
      description: 'URI kanonik dari sumber daya baru yang berhasil dibuat pada server.',
      required: false,
      schema: {
        type: 'string',
        format: 'uri',
        description: 'Alamat URL lengkap untuk mengakses detail resource yang baru dibuat.',
      },
    },
    WWWAuthenticateHeader: {
      description:
        'Header tantangan autentikasi RFC 6750 yang menjelaskan alasan penolakan token Bearer JWT (misalnya `invalid_token` atau `expired_token`).',
      required: true,
      schema: {
        type: 'string',
        example:
          'Bearer realm="api.example.com", error="invalid_token", error_description="The JWT access token has expired"',
        description: 'String tantangan autentikasi Bearer sesuai standar RFC 6750.',
      },
    },
  },
  parameters: {
    PageParam: {
      name: 'page',
      in: 'query',
      description: 'Nomor halaman hasil paginasi (berbasis 1, default adalah halaman 1).',
      required: false,
      schema: {
        type: 'integer',
        minimum: 1,
        default: 1,
        description: 'Indeks halaman data yang diminta oleh klien.',
      },
    },
    LimitParam: {
      name: 'limit',
      in: 'query',
      description:
        'Jumlah maksimum item yang dikembalikan dalam satu halaman respons (1 hingga 100).',
      required: false,
      schema: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 20,
        description: 'Batas ukuran halaman (page size) untuk pengendalian beban payload.',
      },
    },
    SortParam: {
      name: 'sort',
      in: 'query',
      description:
        'Kriteria pengurutan hasil. Gunakan awalan tanda minus (`-`) untuk urutan menurun (descending), misalnya `-created_at`. Produk: created_at, name, sku, price. Pengguna: created_at, updated_at, email, full_name, role.',
      required: false,
      schema: {
        type: 'string',
        default: '-created_at',
        description: 'Nama kolom pengurutan beserta arah pengurutannya.',
      },
    },
    UserIdParam: {
      name: 'userId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik akun pengguna yang dituju.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 pengguna dalam sistem.',
      },
    },
    OrgIdParam: {
      name: 'orgId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik organisasi atau tenant bisnis.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 organisasi.',
      },
    },
    CategoryIdParam: {
      name: 'categoryId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik kategori produk.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 kategori.',
      },
    },
    ProductIdParam: {
      name: 'productId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik produk di dalam katalog.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 produk.',
      },
    },
    ItemIdParam: {
      name: 'itemId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik baris item di dalam keranjang belanja.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 item keranjang.',
      },
    },
    OrderIdParam: {
      name: 'orderId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik transaksi pesanan.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 pesanan.',
      },
    },
    PaymentIdParam: {
      name: 'paymentId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik transaksi pembayaran.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 pembayaran.',
      },
    },
    ShipmentIdParam: {
      name: 'shipmentId',
      in: 'path',
      required: true,
      description: 'Pengidentifikasi unik (UUID v4) milik pengiriman paket logistik.',
      schema: {
        type: 'string',
        format: 'uuid',
        description: 'UUID v4 pengiriman.',
      },
    },
    AuditQueryStringParam: {
      name: 'filter',
      in: 'querystring',
      required: false,
      description:
        'Parameter querystring penuh (fitur OpenAPI 3.2) yang memodelkan seluruh query string pencarian log audit sebagai satu skema terstruktur.',
      content: {
        'application/x-www-form-urlencoded': {
          schema: {
            $ref: '#/components/schemas/AuditLogFilterQuery',
          },
        },
      },
    },
  },
  examples: {
    JwtTokenResponseExample: {
      summary: 'Contoh Respons Token JWT Lengkap',
      description:
        'Contoh representasi objek (`dataValue`) dari respons penerbitan JWT beserta klaim terdekode.',
      dataValue: {
        access_token:
          'eyJhbGciOiJSUzI1NiIsImtpZCI6ImtleS0yMDI2LTAxIiwidHlwIjoiSldUIn0.eyJpc3MiOiJodHRwczovL2FwaS5leGFtcGxlLmNvbSIsInN1YiI6IjU1MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMCIsImF1ZCI6ImVjb21tZXJjZS1hcGkiLCJleHAiOjE3OTcxNzQwMDAsImlhdCI6MTc5NzE3MDQwMCwianRpIjoiOTg3NmZlNDMtMjFhYi00M2NkLTg5ZWYtMTIzNDU2Nzg5MGFiIiwicm9sZSI6Im1lcmNoYW50In0.signature',
        refresh_token: 'rt_live_8f9a2c4e6b1d3f5a7c9e0b2d4f6a8c0e',
        token_type: 'Bearer',
        expires_in: 3600,
        claims: {
          iss: 'https://api.example.com',
          sub: '550e8400-e29b-41d4-a716-446655440000',
          aud: 'ecommerce-api',
          exp: 1797174000,
          iat: 1797170400,
          jti: '9876fe43-21ab-43cd-89ef-1234567890ab',
          role: 'merchant',
          org_id: '550e8400-e29b-41d4-a716-446655440099',
          permissions: ['products:write', 'orders:read', 'inventory:write'],
        },
      },
    },
    ProductCreationExample: {
      summary: 'Contoh Payload Pembuatan Produk Laptop',
      description:
        'Contoh representasi terstruktur (`dataValue`) dan bentuk serialisasi JSON (`serializedValue`) untuk pembuatan produk baru.',
      dataValue: {
        sku: 'SKU-MBP14-2026',
        name: 'MacBook Pro 14 M5 32GB/1TB',
        description: 'Laptop profesional dengan chip generasi terbaru dan layar Liquid Retina XDR.',
        category_id: '550e8400-e29b-41d4-a716-446655440010',
        price: 32999000,
        currency: 'IDR',
        status: 'active',
        tags: ['laptop', 'workstation', 'apple'],
        images: ['https://cdn.example.com/products/mbp14-front.webp'],
      },
      serializedValue:
        '{"sku":"SKU-MBP14-2026","name":"MacBook Pro 14 M5 32GB/1TB","price":32999000,"currency":"IDR","status":"active"}',
    },
    ComplexProductSearchExample: {
      summary: 'Contoh Kriteria Pencarian Kompleks via HTTP QUERY',
      description: 'Contoh body pencarian pada metode HTTP QUERY yang tidak terbatas panjang URL.',
      dataValue: {
        keyword: 'laptop workstation',
        category_ids: ['550e8400-e29b-41d4-a716-446655440010'],
        price_range: {
          min: 15000000,
          max: 40000000,
        },
        in_stock_only: true,
        sort_by: [
          {
            field: 'price',
            direction: 'asc',
          },
        ],
        page: 1,
        limit: 25,
      },
    },
  },
  links: {
    GetCreatedOrderLink: {
      operationId: 'getOrderById',
      description:
        'Tautan langsung untuk mengambil detail pesanan yang baru dibuat menggunakan nilai `id` dari respons pembuatan pesanan.',
      parameters: {
        orderId: '$response.body#/id',
      },
    },
    CancelCreatedOrderLink: {
      operationId: 'cancelOrder',
      description:
        'Tautan untuk membatalkan pesanan yang baru dibuat selama statusnya masih `pending_payment` atau `paid`.',
      parameters: {
        orderId: '$response.body#/id',
      },
    },
    GetPaymentStatusLink: {
      operationId: 'getPaymentStatus',
      description:
        'Tautan untuk memeriksa status pembayaran menggunakan `id` dari respons pembuatan payment intent.',
      parameters: {
        paymentId: '$response.body#/id',
      },
    },
    IntrospectIssuedTokenLink: {
      operationId: 'introspectJwtToken',
      description:
        'Tautan untuk memverifikasi status aktif dan klaim dari `access_token` JWT yang baru saja diterbitkan.',
      requestBody: {
        token: '$response.body#/access_token',
      },
    },
  },
  callbacks: {
    OrderStatusCallback: {
      '{$request.body#/callback_url}': {
        description:
          'Callback asinkron yang dikirim oleh server ke `callback_url` milik klien setiap kali status pesanan berubah.',
        post: {
          summary: 'Notifikasi Perubahan Status Pesanan (Callback)',
          description:
            'Payload webhook yang dikirimkan ke URL callback yang didaftarkan saat pembuatan pesanan.',
          requestBody: {
            description: 'Data event perubahan status pesanan.',
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/WebhookEventEnvelope',
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Klien mengonfirmasi penerimaan callback dengan sukses.',
            },
          },
        },
      },
    },
  },
  mediaTypes: {
    JsonProblemDetail: {
      schema: {
        $ref: '#/components/schemas/ProblemDetails',
      },
    },
  },
  requestBodies: {
    ProductInputBody: {
      description:
        'Payload lengkap berisi atribut wajib dan opsional untuk membuat atau mengganti data produk.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ProductInput',
          },
          examples: {
            laptop: {
              $ref: '#/components/examples/ProductCreationExample',
            },
          },
        },
      },
    },
  },
  responses: {
    BadRequest: {
      description:
        'Permintaan ditolak karena kesalahan sintaks atau validasi skema input (RFC 9457 Problem Details).',
      headers: {
        'X-Request-Id': {
          $ref: '#/components/headers/XRequestIdHeader',
        },
      },
      content: {
        'application/problem+json': {
          $ref: '#/components/mediaTypes/JsonProblemDetail',
        },
      },
    },
    Unauthorized: {
      description:
        'Header Authorization Bearer JWT tidak ditemukan, tanda tangan tidak valid, telah kedaluwarsa (`exp`), atau `jti` telah dicabut.',
      headers: {
        'X-Request-Id': {
          $ref: '#/components/headers/XRequestIdHeader',
        },
        'WWW-Authenticate': {
          $ref: '#/components/headers/WWWAuthenticateHeader',
        },
      },
      content: {
        'application/problem+json': {
          $ref: '#/components/mediaTypes/JsonProblemDetail',
        },
      },
    },
    Forbidden: {
      description:
        'Token JWT valid, tetapi klaim `role` atau `permissions` di dalam payload JWT tidak mencukupi untuk operasi ini.',
      headers: {
        'X-Request-Id': {
          $ref: '#/components/headers/XRequestIdHeader',
        },
      },
      content: {
        'application/problem+json': {
          $ref: '#/components/mediaTypes/JsonProblemDetail',
        },
      },
    },
    NotFound: {
      description: 'Sumber daya (resource) dengan pengidentifikasi yang diminta tidak ditemukan.',
      headers: {
        'X-Request-Id': {
          $ref: '#/components/headers/XRequestIdHeader',
        },
      },
      content: {
        'application/problem+json': {
          $ref: '#/components/mediaTypes/JsonProblemDetail',
        },
      },
    },
  },
} satisfies OpenapiComponents;

export const webhooks = {
  'order.created': {
    description:
      'Webhook keluar yang dikirim oleh platform ke sistem merchant setiap kali pesanan baru berhasil dibuat.',
    post: {
      tags: ['Platform Events & Audit'],
      summary: 'Event Webhook: Pesanan Baru Dibuat',
      description:
        'Platform mengirimkan permintaan HTTP POST ke URL webhook merchant ketika pelanggan menyelesaikan checkout pesanan baru.',
      operationId: 'webhookOrderCreated',
      requestBody: {
        description: 'Amplop payload event `order.created`.',
        required: true,
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/WebhookEventEnvelope',
            },
          },
        },
      },
      responses: {
        '200': {
          description:
            'Server penerima mengonfirmasi penerimaan event webhook dengan kode HTTP 200.',
        },
      },
    },
  },
  'payment.succeeded': {
    description:
      'Webhook keluar yang dikirim ketika dana pembayaran pesanan telah terverifikasi lunas.',
    post: {
      tags: ['Platform Events & Audit'],
      summary: 'Event Webhook: Pembayaran Berhasil',
      description:
        'Platform mengirimkan notifikasi asinkron kepada merchant bahwa pembayaran telah berhasil diselesaikan sehingga pesanan siap diproses.',
      operationId: 'webhookPaymentSucceeded',
      requestBody: {
        description: 'Amplop payload event `payment.succeeded`.',
        required: true,
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/WebhookEventEnvelope',
            },
          },
        },
      },
      responses: {
        '200': {
          description:
            'Server penerima mengonfirmasi penerimaan event webhook dengan kode HTTP 200.',
        },
      },
    },
  },
  'inventory.low_stock': {
    description:
      'Webhook keluar peringatan dini ketika stok tersedia suatu produk turun di bawah ambang batas minimum gudang.',
    post: {
      tags: ['Platform Events & Audit'],
      summary: 'Event Webhook: Peringatan Stok Menipis',
      description:
        'Platform memicu peringatan otomatis agar tim pengadaan segera melakukan restock pada gudang terkait.',
      operationId: 'webhookInventoryLowStock',
      requestBody: {
        description: 'Amplop payload event `inventory.low_stock`.',
        required: true,
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/WebhookEventEnvelope',
            },
          },
        },
      },
      responses: {
        '200': {
          description:
            'Server penerima mengonfirmasi penerimaan event webhook dengan kode HTTP 200.',
        },
      },
    },
  },
} satisfies Record<string, OpenapiPathItem>;
