import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { ApiResponse } from './types';
import { secureAuthStorage } from '../auth/secureStore';

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;

  // In development, dynamically resolve Metro host machine's LAN IP when available
  // unless an explicit non-local HTTPS URL was configured.
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    try {
      const hostUri = Constants?.expoConfig?.hostUri;
      if (hostUri && (!envUrl || envUrl.startsWith('http://'))) {
        const host = hostUri.split(':')[0];
        if (host) {
          return `http://${host}:5000/api/v1`;
        }
      }
    } catch {
      // Fallback if Constants is unavailable
    }
  }

  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  // Default loopback fallbacks for emulator/simulator environments
  if (Platform?.OS === 'android') {
    return 'http://10.0.2.2:5000/api/v1';
  }
  return 'http://localhost:5000/api/v1';
}

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuth?: boolean;
  retries?: number;
}

type UnauthorizedHandler = () => void;
type EffectiveRoleHandler = (effectiveRole: string) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let effectiveRoleHandler: EffectiveRoleHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler) {
  unauthorizedHandler = handler;
}

export function registerEffectiveRoleHandler(handler: EffectiveRoleHandler) {
  effectiveRoleHandler = handler;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;

  const token = !options.skipAuth ? await secureAuthStorage.getToken() : null;
  const activeScope = await secureAuthStorage.getActiveScope();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/csv, text/plain',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (activeScope) {
    headers['X-Active-Role'] = activeScope;
  }

  const timeoutMs = options.timeoutMs ?? 15000;
  const maxAttempts = 1 + (options.retries ?? 0);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    let didTimeout = false;
    const timeoutId = setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, timeoutMs);

    const externalSignal = options.signal;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timeoutId);
        return {
          success: false,
          error: { code: 'REQUEST_CANCELED', message: 'Request was canceled.' },
        };
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...headers,
          ...options.headers,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);

      // Track effective role response header
      const effectiveRole = response.headers.get('x-effective-role');
      if (effectiveRole && effectiveRoleHandler) {
        effectiveRoleHandler(effectiveRole);
      }

      // 401 Unauthorized Session Handling
      if (response.status === 401) {
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
        return {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Session expired or authentication invalid. Please sign in.',
          },
        };
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/csv') || contentType.includes('text/plain')) {
        const textData = await response.text();
        return { success: response.ok, data: textData as unknown as T };
      }

      let json: ApiResponse<T>;
      try {
        json = await response.json();
      } catch {
        return {
          success: response.ok,
          error: response.ok
            ? undefined
            : { code: 'HTTP_ERROR', message: `Server returned HTTP ${response.status}` },
        };
      }

      return json;
    } catch (err: unknown) {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);

      const errorStr = String(err);
      const isExternalCancel = Boolean(externalSignal?.aborted);
      const isAbort =
        didTimeout ||
        isExternalCancel ||
        errorStr.includes('AbortError') ||
        errorStr.includes('aborted') ||
        errorStr.toLowerCase().includes('canceled') ||
        errorStr.toLowerCase().includes('cancelled');

      if (isExternalCancel) {
        return {
          success: false,
          error: {
            code: 'REQUEST_CANCELED',
            message: 'Request was canceled.',
            details: { url, error: errorStr },
          },
        };
      }

      // Controlled single retry for transient GET network/timeout failures
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }

      if (__DEV__) {
        console.warn(`[API] Network error connecting to ${url}:`, err);
      }

      return {
        success: false,
        error: {
          code: didTimeout || isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
          message:
            didTimeout || isAbort
              ? `Request timed out after ${timeoutMs / 1000}s.`
              : 'Unable to connect to the server. Please check your internet connection or try again later.',
          details: { url, error: errorStr },
        },
      };
    }
  }

  return {
    success: false,
    error: {
      code: 'NETWORK_ERROR',
      message: 'Unable to connect to the server. Please check your internet connection or try again later.',
    },
  };
}

apiClient.get = function <T>(endpoint: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, { ...options, method: 'GET' });
};

apiClient.post = function <T>(
  endpoint: string,
  data?: unknown,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, {
    ...options,
    method: 'POST',
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
};

apiClient.put = function <T>(
  endpoint: string,
  data?: unknown,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, {
    ...options,
    method: 'PUT',
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
};

apiClient.patch = function <T>(
  endpoint: string,
  data?: unknown,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, {
    ...options,
    method: 'PATCH',
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
};

apiClient.delete = function <T>(endpoint: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, { ...options, method: 'DELETE' });
};
