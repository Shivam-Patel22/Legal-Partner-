import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { ApiResponse } from './types';
import { secureAuthStorage } from '../auth/secureStore';

export const PRODUCTION_API_URL = 'https://api.mylegalteam.cv/api/v1';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2', '::1']);
const LAN_IPV4_RE = /^(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;

function isLoopbackUrl(url: string): boolean {
  try {
    const match = url.match(/^https?:\/\/([^/:?#]+)/i);
    return match ? LOOPBACK_HOSTS.has(match[1].toLowerCase()) : false;
  } catch {
    return false;
  }
}

function getMetroLanHost(): string | null {
  try {
    const expoGoConfig = (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } })
      ?.expoGoConfig;
    const hostUri = Constants?.expoConfig?.hostUri || expoGoConfig?.debuggerHost;
    if (!hostUri) return null;
    const host = hostUri.split(':')[0]?.trim();
    if (!host || LOOPBACK_HOSTS.has(host)) return null;
    // Only auto-use LAN IPv4 addresses; ignore tunnel domains (*.exp.direct, ngrok)
    return LAN_IPV4_RE.test(host) ? host : null;
  } catch {
    return null;
  }
}

/**
 * Normalizes an API base URL by trimming whitespace/trailing slashes
 * and collapsing duplicate `/api/v1` path segments.
 */
export function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.replace(/(\/api\/v1)+$/i, '/api/v1');
}

export function getSanitizedApiHost(url = getApiBaseUrl()): string {
  const match = url.match(/^(https?:\/\/[^/]+)/i);
  return match ? match[1] : 'invalid-host';
}

export function getApiBaseUrl(): string {
  const isDevRuntime = typeof __DEV__ !== 'undefined' && __DEV__;
  const rawEnvUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  const envUrl = rawEnvUrl ? normalizeApiBaseUrl(rawEnvUrl) : '';

  // Explicit non-loopback URL (production HTTPS or explicit LAN IP in .env) always takes precedence
  if (envUrl && !isLoopbackUrl(envUrl)) {
    return envUrl;
  }

  // Fallback to Expo runtime extra.apiUrl (embedded in both EAS builds and EAS OTA updates)
  const rawExtraUrl = (
    Constants?.expoConfig?.extra as { apiUrl?: string } | undefined
  )?.apiUrl?.trim();
  const extraUrl = rawExtraUrl ? normalizeApiBaseUrl(rawExtraUrl) : '';

  // In non-dev (preview/production APK and OTA update) bundles, NEVER fall back to localhost/10.0.2.2
  if (!isDevRuntime) {
    if (extraUrl && !isLoopbackUrl(extraUrl) && extraUrl.startsWith('https://')) {
      return extraUrl;
    }
    return PRODUCTION_API_URL;
  }

  // In Expo Go development, resolve the Metro host machine's LAN IP when .env is unset or emulator-loopback
  const lanHost = getMetroLanHost();
  if (lanHost) {
    return `http://${lanHost}:5000/api/v1`;
  }

  if (envUrl) {
    return envUrl;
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
  const {
    timeoutMs: optTimeoutMs,
    skipAuth,
    retries,
    signal: externalSignal,
    headers: optHeaders,
    ...fetchOptions
  } = options;

  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;
  const method = (fetchOptions.method || 'GET').toUpperCase();

  const token = !skipAuth ? await secureAuthStorage.getToken() : null;
  const activeScope = !skipAuth ? await secureAuthStorage.getActiveScope() : null;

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

  const timeoutMs = optTimeoutMs ?? 15000;
  const maxAttempts = 1 + (retries ?? 0);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (externalSignal?.aborted) {
      return {
        success: false,
        error: { code: 'REQUEST_CANCELED', message: 'Request was canceled.' },
      };
    }

    const controller = new AbortController();
    let didTimeout = false;
    const timeoutId = setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers: {
          ...headers,
          ...optHeaders,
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
        if (!skipAuth && unauthorizedHandler) {
          unauthorizedHandler();
        }
        try {
          const errJson = (await response.json()) as ApiResponse<T>;
          if (errJson && errJson.error?.message) {
            return {
              ...errJson,
              success: false,
            };
          }
        } catch {
          // Fall through to default UNAUTHORIZED message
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

      const errorStr = err instanceof Error ? err.message : String(err);
      const errorName = err instanceof Error ? err.name : '';
      const isExternalCancel = Boolean(externalSignal?.aborted);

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

      const isTimeout =
        didTimeout ||
        /timed?\s*out|SocketTimeoutException|NSURLErrorTimedOut/i.test(errorStr);
      const isUnexpectedCancel =
        !isTimeout &&
        (errorName === 'AbortError' || /\b(abort(ed)?|cancel(ed|led)?)\b/i.test(errorStr));

      // Retry only transient connection errors (never re-wait on a full timeout or canceled request)
      if (attempt < maxAttempts && !isTimeout && !isUnexpectedCancel) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }

      if (__DEV__) {
        if (isTimeout) {
          console.warn(
            `[API] Request timed out after ${timeoutMs}ms (${method} ${url}) — ensure backend is running and reachable on LAN/firewall.`
          );
        } else if (isUnexpectedCancel) {
          console.warn(`[API] Request canceled (${method} ${url}): ${errorStr}`);
        } else {
          console.warn(`[API] Network error connecting to ${method} ${url}: ${errorStr}`);
        }
      }

      if (isUnexpectedCancel) {
        return {
          success: false,
          error: {
            code: 'REQUEST_CANCELED',
            message: 'Request was canceled before completing.',
            details: { url, error: errorStr },
          },
        };
      }

      return {
        success: false,
        error: {
          code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
          message: isTimeout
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
