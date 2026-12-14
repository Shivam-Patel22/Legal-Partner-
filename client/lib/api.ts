export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    if (!isLocalhost) {
      if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
        return envUrl.replace(/\/+$/, '');
      }
      // In local LAN dev access (e.g. http://192.168.1.7:3000), route API calls to port 5000 on the same host
      if (/^(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(hostname)) {
        return `http://${hostname}:5000/api/v1`;
      }
      console.error(
        'Configuration Error: NEXT_PUBLIC_API_URL is missing or improperly configured in production environment.'
      );
      return (envUrl || '').replace(/\/+$/, '');
    }
  }
  return (envUrl || 'http://localhost:5000/api/v1').replace(/\/+$/, '');
}

export const API_BASE_URL = getApiBaseUrl();

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

const inflightGetRequests = new Map<string, Promise<ApiResponse<unknown>>>();
const publicGetCache = new Map<string, { expiresAt: number; value: ApiResponse<unknown> }>();
const PUBLIC_CACHEABLE_PREFIXES = ['/categories', '/catalogue', '/companies', '/services'];

function isPublicCacheableEndpoint(cleanEndpoint: string): boolean {
  if (
    cleanEndpoint.includes('/admin') ||
    cleanEndpoint.startsWith('/companies/me') ||
    cleanEndpoint.startsWith('/services/my')
  ) {
    return false;
  }
  return PUBLIC_CACHEABLE_PREFIXES.some(
    (p) => cleanEndpoint === p || cleanEndpoint.startsWith(`${p}?`) || cleanEndpoint.startsWith(`${p}/`)
  );
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;
  const method = (options.method || 'GET').toUpperCase();

  if (method !== 'GET') {
    publicGetCache.clear();
  }

  let token: string | null = null;
  let activeScope: string | null = null;
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('lp_token');
    activeScope = sessionStorage.getItem('lp_active_scope');
  }

  const isDedupableGet = method === 'GET' && !options.signal && typeof window !== 'undefined';
  if (isDedupableGet && isPublicCacheableEndpoint(cleanEndpoint)) {
    const cached = publicGetCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as ApiResponse<T>;
    }
  }

  const dedupeKey = `${url}::${token || ''}::${activeScope || ''}`;
  if (isDedupableGet) {
    const existing = inflightGetRequests.get(dedupeKey);
    if (existing) {
      return existing as Promise<ApiResponse<T>>;
    }
  }

  const runRequest = async (): Promise<ApiResponse<T>> => {

  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  if (activeScope) {
    defaultHeaders['X-Active-Role'] = activeScope;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      credentials: 'include', // Automatically send and receive httpOnly auth cookies
      signal: options.signal ?? controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('lp_user');
        localStorage.removeItem('lp_token');
        sessionStorage.removeItem('lp_active_scope');
        if (!window.location.pathname.includes('/login') && window.location.pathname !== '/') {
          const redirect = encodeURIComponent(window.location.pathname + window.location.search);
          const isCurrentAdmin = window.location.pathname.startsWith('/admin');
          const loginTarget = isCurrentAdmin ? '/admin/login' : `/auth/login?redirect=${redirect}`;
          window.location.href = loginTarget;
        }
      }
    }

    // Check if effective role header differs
    const effectiveRole = response.headers.get('x-effective-role');
    if (typeof window !== 'undefined' && effectiveRole && activeScope && effectiveRole !== activeScope) {
      sessionStorage.setItem('lp_active_scope', effectiveRole);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && (contentType.includes('text/csv') || contentType.includes('text/plain'))) {
      const textData = await response.text();
      return { success: response.ok, data: textData as unknown as T };
    }

    try {
      const json = (await response.json()) as ApiResponse<T>;
      if (isDedupableGet && json.success && isPublicCacheableEndpoint(cleanEndpoint)) {
        publicGetCache.set(url, { expiresAt: Date.now() + 30000, value: json });
      }
      return json;
    } catch {
      return {
        success: response.ok,
        error: response.ok
          ? undefined
          : { code: 'HTTP_ERROR', message: `Server returned HTTP ${response.status}` },
      };
    }
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const errorStr = String(err);
    const isAbort = errorStr.includes('AbortError') || errorStr.includes('aborted');
    console.error('[API] Request failed:', { url, error: errorStr });
    let userMsg = 'Network connection failure. Please verify network connectivity and try again.';
    if (isAbort) {
      userMsg = 'Request timed out while connecting to the server. Please try again.';
    } else if (errorStr.includes('Failed to fetch') || errorStr.includes('NetworkError')) {
      userMsg = 'Unable to connect to the server. Please check your internet connection or try again later.';
    }
    return {
      success: false,
      error: {
        code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: userMsg,
        details: { url, error: errorStr },
      },
    };
  }
  };

  if (isDedupableGet) {
    const pending = runRequest().finally(() => {
      inflightGetRequests.delete(dedupeKey);
    });
    inflightGetRequests.set(dedupeKey, pending);
    return pending;
  }

  return runRequest();
}

apiClient.get = function <T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, { ...options, method: 'GET' });
};

apiClient.post = function <T>(
  endpoint: string,
  data?: unknown,
  options: RequestInit = {}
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
  options: RequestInit = {}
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
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, {
    ...options,
    method: 'PATCH',
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
};

apiClient.delete = function <T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  return apiClient<T>(endpoint, { ...options, method: 'DELETE' });
};
