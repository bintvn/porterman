import type { OpenapiOperation } from 'minahasa';

export const identitySchemas = {
  registerUser: {
    tags: ['Authentication'],
    summary: 'Registrasi akun baru & terbitkan JWT',
    description:
      'Mendaftarkan akun baru menggunakan email unik dan mengembalikan pasangan `access_token` JWT bertanda tangan RS256 beserta `refresh_token`.',
    operationId: 'registerUser',
    security: [],
    requestBody: {
      description: 'Data pendaftaran akun pengguna baru.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/RegisterRequest',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Akun pengguna berhasil dibuat dan pasangan token JWT diterbitkan.',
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
              $ref: '#/components/schemas/AuthTokenResponse',
            },
          },
        },
        links: {
          IntrospectToken: {
            $ref: '#/components/links/IntrospectIssuedTokenLink',
          },
        },
      },
      '400': {
        $ref: '#/components/responses/BadRequest',
      },
    },
  },
  loginUser: {
    tags: ['Authentication'],
    summary: 'Login & terbitkan pasangan token JWT',
    description:
      'Memverifikasi kredensial pengguna dan menerbitkan `access_token` JWT (berisi klaim `sub`, `role`, `org_id`, `jti`, `exp`) serta `refresh_token`.',
    operationId: 'loginUser',
    security: [],
    requestBody: {
      description: 'Kredensial login pengguna dan konteks organisasi opsional.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/LoginRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Autentikasi berhasil dan pasangan token JWT diterbitkan.',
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
              $ref: '#/components/schemas/AuthTokenResponse',
            },
            examples: {
              jwtExample: {
                $ref: '#/components/examples/JwtTokenResponseExample',
              },
            },
          },
        },
        links: {
          IntrospectToken: {
            $ref: '#/components/links/IntrospectIssuedTokenLink',
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  refreshAccessToken: {
    tags: ['Authentication'],
    summary: 'Rotasi & perbarui access token JWT',
    description:
      'Menukarkan `refresh_token` yang valid dengan `access_token` JWT baru dan mencabut `refresh_token` lama (one-time rotation).',
    operationId: 'refreshAccessToken',
    security: [],
    requestBody: {
      description: 'Refresh token aktif milik pengguna.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/RefreshTokenRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Token akses JWT baru berhasil diterbitkan.',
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
              $ref: '#/components/schemas/AuthTokenResponse',
            },
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  logoutUser: {
    tags: ['Authentication'],
    summary: 'Logout & cabut token JWT aktif',
    description:
      'Memasukkan klaim `jti` dari `access_token` JWT saat ini ke dalam daftar pencabutan (revocation blacklist) dan membatalkan refresh token terkait.',
    operationId: 'logoutUser',
    responses: {
      '200': {
        description: 'Token JWT berhasil dicabut dan sesi diakhiri.',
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
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  introspectJwtToken: {
    tags: ['Authentication'],
    summary: 'Inspeksi validitas & klaim token JWT',
    description:
      'Memeriksa tanda tangan kriptografis, masa berlaku `exp`, dan status pencabutan `jti` dari sebuah token JWT.',
    operationId: 'introspectJwtToken',
    requestBody: {
      description: 'Token JWT yang akan diinspeksi.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/JwtIntrospectionRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Hasil inspeksi status aktif dan klaim JWT.',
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
              $ref: '#/components/schemas/JwtIntrospectionResponse',
            },
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  getJwksPublicKeys: {
    tags: ['Authentication'],
    summary: 'Ambil kunci publik JWKS untuk verifikasi JWT',
    description:
      'Mengembalikan kumpulan kunci publik RSA/EC aktif yang digunakan untuk memverifikasi tanda tangan digital (`RS256`) pada setiap `access_token` JWT tanpa perlu menghubungi server autentikasi pada setiap request.',
    operationId: 'getJwksPublicKeys',
    security: [],
    responses: {
      '200': {
        description: 'Dokumen JSON Web Key Set (JWKS) berisi kunci publik aktif.',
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
              $ref: '#/components/schemas/JwksDocument',
            },
          },
        },
      },
    },
  },
  getCurrentUser: {
    tags: ['Users'],
    summary: 'Ambil profil pengguna dari subjek JWT',
    description:
      'Mengembalikan detail lengkap akun pengguna yang diidentifikasi oleh klaim `sub` pada Bearer JWT saat ini.',
    operationId: 'getCurrentUser',
    responses: {
      '200': {
        description: 'Profil lengkap pengguna saat ini.',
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
              $ref: '#/components/schemas/User',
            },
          },
        },
      },
      '401': {
        $ref: '#/components/responses/Unauthorized',
      },
    },
  },
  updateCurrentUser: {
    tags: ['Users'],
    summary: 'Perbarui profil pengguna aktif',
    description:
      'Memperbarui sebagian atribut profil seperti nama lengkap atau nomor telepon pengguna saat ini.',
    operationId: 'updateCurrentUser',
    requestBody: {
      description: 'Atribut profil yang ingin diperbarui.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/UpdateUserRequest',
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Profil pengguna berhasil diperbarui.',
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
              $ref: '#/components/schemas/User',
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
  listUsers: {
    tags: ['Users'],
    summary: 'Daftar seluruh pengguna (Admin)',
    description: 'Mengambil daftar berhalaman seluruh pengguna yang terdaftar di platform.',
    operationId: 'listUsers',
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
    ],
    responses: {
      '200': {
        description: 'Daftar pengguna terdaftar',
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
              description: 'Amplop respons berhalaman untuk Daftar pengguna terdaftar.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/User',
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
  getUserById: {
    tags: ['Users'],
    summary: 'Ambil detail pengguna berdasarkan ID',
    description:
      'Mengambil informasi profil lengkap satu pengguna berdasarkan parameter path `userId`.',
    operationId: 'getUserById',
    responses: {
      '200': {
        description: 'Detail lengkap pengguna.',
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
              $ref: '#/components/schemas/User',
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
        $ref: '#/components/parameters/UserIdParam',
      },
    ],
  },
  listOrganizations: {
    tags: ['Organizations'],
    summary: 'Daftar organisasi pengguna',
    description:
      'Mengambil daftar berhalaman seluruh organisasi tempat pengguna tergabung sebagai anggota.',
    operationId: 'listOrganizations',
    parameters: [
      {
        $ref: '#/components/parameters/PageParam',
      },
      {
        $ref: '#/components/parameters/LimitParam',
      },
    ],
    responses: {
      '200': {
        description: 'Daftar organisasi',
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
              description: 'Amplop respons berhalaman untuk Daftar organisasi.',
              properties: {
                data: {
                  type: 'array',
                  description: 'Daftar item data pada halaman ini.',
                  items: {
                    $ref: '#/components/schemas/Organization',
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
  createOrganization: {
    tags: ['Organizations'],
    summary: 'Buat organisasi baru',
    description:
      'Membuat entitas organisasi baru dan menetapkan subjek JWT pembuatnya sebagai pemilik (`owner`).',
    operationId: 'createOrganization',
    requestBody: {
      description: 'Data konfigurasi organisasi baru.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/OrganizationInput',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Organisasi baru berhasil dibuat.',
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
              $ref: '#/components/schemas/Organization',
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
  getOrganizationById: {
    tags: ['Organizations'],
    summary: 'Ambil detail organisasi',
    description:
      'Mengambil metadata lengkap organisasi termasuk paket langganan dan informasi pajak.',
    operationId: 'getOrganizationById',
    responses: {
      '200': {
        description: 'Detail lengkap organisasi.',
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
              $ref: '#/components/schemas/Organization',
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
        $ref: '#/components/parameters/OrgIdParam',
      },
    ],
  },
  inviteOrganizationMember: {
    tags: ['Organizations'],
    summary: 'Undang anggota ke organisasi',
    description:
      'Mengirimkan undangan bergabung ke alamat email calon anggota dengan peran hak akses tertentu.',
    operationId: 'inviteOrganizationMember',
    requestBody: {
      description: 'Email dan peran anggota yang diundang.',
      required: true,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/OrgMemberInvite',
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Undangan anggota organisasi berhasil dikirim.',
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
        $ref: '#/components/parameters/OrgIdParam',
      },
    ],
  },
} satisfies Record<string, OpenapiOperation>;
