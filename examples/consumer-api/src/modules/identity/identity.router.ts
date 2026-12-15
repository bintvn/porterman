import { Router } from 'minahasa';
import { validatePathEncoding } from '../../middlewares.ts';
import type { IdentityController } from './identity.controller.ts';
import type { IdentityModule } from './index.ts';

export default function createRouter(
  controller: IdentityController,
  schema: IdentityModule['schemas'],
) {
  const router = new Router();

  router.post('/auth/register', {
    openapi: schema.registerUser,
    middleware: [validatePathEncoding],
    handler: controller.registerUser,
  });

  router.post('/auth/login', {
    openapi: schema.loginUser,
    middleware: [validatePathEncoding],
    handler: controller.loginUser,
  });

  router.post('/auth/refresh', {
    openapi: schema.refreshAccessToken,
    middleware: [validatePathEncoding],
    handler: controller.refreshAccessToken,
  });

  router.post('/auth/logout', {
    openapi: schema.logoutUser,
    middleware: [validatePathEncoding],
    handler: controller.logoutUser,
  });

  router.post('/auth/introspect', {
    openapi: schema.introspectJwtToken,
    middleware: [validatePathEncoding],
    handler: controller.introspectJwtToken,
  });

  router.get('/.well-known/jwks.json', {
    openapi: schema.getJwksPublicKeys,
    middleware: [validatePathEncoding],
    handler: controller.getJwksPublicKeys,
  });

  router.get('/users/me', {
    openapi: schema.getCurrentUser,
    middleware: [validatePathEncoding],
    handler: controller.getCurrentUser,
  });

  router.patch('/users/me', {
    openapi: schema.updateCurrentUser,
    middleware: [validatePathEncoding],
    handler: controller.updateCurrentUser,
  });

  router.get('/users', {
    openapi: schema.listUsers,
    middleware: [validatePathEncoding],
    handler: controller.listUsers,
  });

  router.get('/users/:userId', {
    openapi: schema.getUserById,
    middleware: [validatePathEncoding],
    handler: controller.getUserById,
  });

  router.get('/organizations', {
    openapi: schema.listOrganizations,
    middleware: [validatePathEncoding],
    handler: controller.listOrganizations,
  });

  router.post('/organizations', {
    openapi: schema.createOrganization,
    middleware: [validatePathEncoding],
    handler: controller.createOrganization,
  });

  router.get('/organizations/:orgId', {
    openapi: schema.getOrganizationById,
    middleware: [validatePathEncoding],
    handler: controller.getOrganizationById,
  });

  router.post('/organizations/:orgId/members', {
    openapi: schema.inviteOrganizationMember,
    middleware: [validatePathEncoding],
    handler: controller.inviteOrganizationMember,
  });

  return router;
}
