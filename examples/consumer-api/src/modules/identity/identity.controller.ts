import { BaseController } from '../../core/base.controller.ts';
import { identitySchemas as schema } from './identity.schema.ts';
import type { IdentityService } from './identity.service.ts';

export class IdentityController extends BaseController<IdentityService> {
  readonly name = 'identity';

  registerUser = this.handle(schema.registerUser, this.service.registerUser.bind(this.service));

  loginUser = this.handle(schema.loginUser, this.service.loginUser.bind(this.service));

  refreshAccessToken = this.handle(
    schema.refreshAccessToken,
    this.service.refreshAccessToken.bind(this.service),
  );

  logoutUser = this.handle(schema.logoutUser, this.service.logoutUser.bind(this.service));

  introspectJwtToken = this.handle(
    schema.introspectJwtToken,
    this.service.introspectJwtToken.bind(this.service),
  );

  getJwksPublicKeys = this.handle(
    schema.getJwksPublicKeys,
    this.service.getJwksPublicKeys.bind(this.service),
  );

  getCurrentUser = this.handle(
    schema.getCurrentUser,
    this.service.getCurrentUser.bind(this.service),
  );

  updateCurrentUser = this.handle(
    schema.updateCurrentUser,
    this.service.updateCurrentUser.bind(this.service),
  );

  listUsers = this.handle(schema.listUsers, this.service.listUsers.bind(this.service));

  getUserById = this.handle(schema.getUserById, this.service.getUserById.bind(this.service));

  listOrganizations = this.handle(
    schema.listOrganizations,
    this.service.listOrganizations.bind(this.service),
  );

  createOrganization = this.handle(
    schema.createOrganization,
    this.service.createOrganization.bind(this.service),
  );

  getOrganizationById = this.handle(
    schema.getOrganizationById,
    this.service.getOrganizationById.bind(this.service),
  );

  inviteOrganizationMember = this.handle(
    schema.inviteOrganizationMember,
    this.service.inviteOrganizationMember.bind(this.service),
  );
}
