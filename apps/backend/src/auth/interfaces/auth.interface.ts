import type { Request } from 'express';
import type { UserRole } from '../../users/models/user.model.js';

export interface LoginResponse {
  user: CurrentUserResponse;
}

export interface CurrentUserResponse {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
}

export interface LoginResult extends LoginResponse {
  accessToken: string;
}

export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: UserRole;
  };
}
