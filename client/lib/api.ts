export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isLocalhost) {
      if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
        return envUrl.replace(/\/+$/, '');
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

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;

  let token: string | null = null;
  let activeScope: string | null = null;
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('lp_token');
    activeScope = sessionStorage.getItem('lp_active_scope');
  }

  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  if (activeScope) {
    defaultHeaders['X-Active-Role'] = activeScope;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      credentials: 'include', // Automatically send and receive httpOnly auth cookies
    });

    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('lp_user');
        localStorage.removeItem('lp_token');
        sessionStorage.removeItem('lp_active_scope');
        if (!window.location.pathname.includes('/login')) {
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

    const json = (await response.json()) as ApiResponse<T>;
    return json;
  } catch (err: unknown) {
    const errorStr = String(err);
    let userMsg = 'Network connection failure. Please verify network connectivity and try again.';
    if (errorStr.includes('Failed to fetch') || errorStr.includes('NetworkError')) {
      userMsg = 'Unable to connect to the server. Please check your internet connection or try again later.';
    }
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: userMsg,
        details: { url, error: errorStr },
      },
    };
  }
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
