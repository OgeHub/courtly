export class RolesDecorator {}
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../users/models/user.model.js';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
