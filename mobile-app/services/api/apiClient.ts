import { ENV, getSanitizedApiHost } from '@/config/env';
import { authStorage } from '@/services/storage/secureStorage';
import type { ApiResponse } from '@/types';

type SessionExpiredListener = () => void;
let onSessionExpired: SessionExpiredListener | null = null;

export function registerSessionExpiredHandler(listener: SessionExpiredListener) {
  onSessionExpired = listener;
}

export function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const keys = [
      'items',
      'users',
      'requests',
      'logs',
      'settings',
      'applications',
      'categories',
      'enquiries',
      'services',
      'companies',
      'bookings',
      'transactions',
    ];
    for (const k of keys) {
      if (Array.isArray(obj[k])) return obj[k] as T[];
    }
  }
  return [];
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuth?: boolean;
}

export async function apiClient<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<ApiResponse<T>> {
  const { timeoutMs = ENV.requestTimeoutMs, skipAuth = false, headers: customHeaders, ...init } =
    options;

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${ENV.apiBaseUrl}${cleanEndpoint}`;
  const token = skipAuth ? null : await authStorage.getToken();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...((customHeaders as Record<string, string>) || {}),
  };

  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      headers,
      signal: init.signal || controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const payload = isJson
      ? await response.json()
      : {
          success: response.ok,
          error: {
            code: `HTTP_${response.status}`,
            message:
              response.status === 404
                ? 'Authentication or API endpoint was not found. Please verify your API URL.'
                : response.status >= 500
                  ? 'The server encountered an error. Please try again shortly.'
                  : 'Unexpected response from server.',
          },
        };

    const isAuthEndpoint = cleanEndpoint.startsWith('/auth/');
    const logAuthDiag = (status: number | string, code: string) => {
      if (typeof __DEV__ !== 'undefined' && __DEV__ && isAuthEndpoint) {
        console.info(
          `[AUTH_DIAG] env=${ENV.environmentLabel} host=${getSanitizedApiHost()} path=${cleanEndpoint} status=${status} code=${code}`
        );
      }
    };

    if (response.status === 401 && !skipAuth) {
      logAuthDiag(401, payload?.error?.code || 'SESSION_EXPIRED');
      await authStorage.clearSession();
      onSessionExpired?.();
      return {
        success: false,
        error: {
          code: payload?.error?.code || 'SESSION_EXPIRED',
          message: payload?.error?.message || 'Your session has expired. Please sign in again.',
          status: 401,
        },
      };
    }

    if (!response.ok || payload?.success === false) {
      const errCode = payload?.error?.code || `HTTP_${response.status}`;
      logAuthDiag(response.status, errCode);
      const defaultMsg =
        response.status === 429
          ? 'Too many attempts. Please wait a few minutes before trying again.'
          : response.status >= 500
            ? 'The server encountered an error. Please try again shortly.'
            : 'Request failed. Please try again.';
      return {
        success: false,
        error: {
          code: payload?.error?.code || `HTTP_${response.status}`,
          message: payload?.error?.message || defaultMsg,
          status: response.status,
          details: payload?.error?.details,
        },
      };
    }

    logAuthDiag(response.status, 'OK');
    return {
      success: true,
      data: (payload?.data !== undefined ? payload.data : payload) as T,
      meta: payload?.meta,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      success: false,
      error: {
        code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: isAbort
          ? 'The request timed out. Please check your connection and try again.'
          : 'Unable to reach the server. Please check your network connection.',
      },
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
