import { PlatformRole } from '../shared/roles';

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface UserSession {
  id: string;
  email: string;
  role: PlatformRole;
  fullName: string;
  firmId?: string;
  firmName?: string;
  candidateId?: string;
  candidateRef?: string;
}

export interface AuthLoginResponse {
  user: UserSession;
  token?: string;
}

export interface AuthMeResponse {
  user: UserSession;
  actualRole: PlatformRole;
  allowedRoleScopes: PlatformRole[];
}

export interface DemoAccount {
  role: PlatformRole;
  label: string;
  email: string;
  password: string;
  description: string;
  isAdmin?: boolean;
}
