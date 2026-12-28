import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import type { ApiResponse, AuthUser, LoginResult } from '@/types';

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  role: 'CUSTOMER' | 'PROVIDER';
  companyName?: string;
  location?: string;
  phone?: string;
}

export interface DemoAccount {
  role: string;
  label: string;
  email: string;
  password: string;
  description: string;
}

export const authService = {
  login(email: string, password: string): Promise<ApiResponse<LoginResult>> {
    return apiClient<LoginResult>(ENDPOINTS.LOGIN, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
  },

  signup(payload: SignupPayload): Promise<ApiResponse<LoginResult>> {
    return apiClient<LoginResult>(ENDPOINTS.REGISTER, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({
        ...payload,
        email: payload.email.trim().toLowerCase(),
      }),
    });
  },

  verifyOtp(challengeId: string, otp: string): Promise<ApiResponse<LoginResult>> {
    return apiClient<LoginResult>(ENDPOINTS.VERIFY_OTP, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ challengeId, otp: otp.trim() }),
    });
  },

  resendOtp(challengeId: string): Promise<ApiResponse<{ message?: string }>> {
    return apiClient<{ message?: string }>(ENDPOINTS.RESEND_OTP, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ challengeId }),
    });
  },

  forgotPassword(email: string): Promise<ApiResponse<{ message?: string }>> {
    return apiClient<{ message?: string }>(ENDPOINTS.FORGOT_PASSWORD, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  },

  resetPassword(token: string, newPassword: string): Promise<ApiResponse<{ message?: string }>> {
    return apiClient<{ message?: string }>(ENDPOINTS.RESET_PASSWORD, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ token: token.trim(), newPassword }),
    });
  },

  getMe(): Promise<ApiResponse<{ user: AuthUser } | AuthUser>> {
    return apiClient<{ user: AuthUser } | AuthUser>(ENDPOINTS.ME);
  },

  updateProfile(data: Partial<Pick<AuthUser, 'fullName' | 'phone' | 'location'>>) {
    return apiClient<AuthUser>(ENDPOINTS.UPDATE_PROFILE, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getDemoAccounts(): Promise<ApiResponse<DemoAccount[]>> {
    return apiClient<DemoAccount[]>(ENDPOINTS.DEMO_ACCOUNTS, { skipAuth: true });
  },

  logout(): Promise<ApiResponse<{ message?: string }>> {
    return apiClient<{ message?: string }>(ENDPOINTS.LOGOUT, { method: 'POST' });
  },
};
