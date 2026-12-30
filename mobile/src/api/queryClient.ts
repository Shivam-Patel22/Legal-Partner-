import { QueryClient } from '@tanstack/react-query';

export const QUERY_STALE_TIMES = {
  PUBLIC_CMS: 1000 * 60 * 10, // 10 min for public static/CMS content
  DASHBOARD: 1000 * 60 * 2, // 2 min default for dashboards
  SENSITIVE: 1000 * 30, // 30 sec for financial, notification, and auth-adjacent views
} as const;

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error || '').toLowerCase();
  // Never retry authorization, missing-resource, or expired-session errors
  if (
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('404') ||
    msg.includes('unauthorized') ||
    msg.includes('forbidden') ||
    msg.includes('session expired')
  ) {
    return false;
  }
  return true;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
      staleTime: QUERY_STALE_TIMES.DASHBOARD,
      gcTime: 1000 * 60 * 10, // 10 minutes cache garbage collection
      refetchOnWindowFocus: false, // Prevents burst refetches on app resume; screens opt in where needed
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0, // Never auto-retry non-idempotent financial/legal mutations
    },
  },
});

export function clearQueryCache(): void {
  queryClient.clear();
}
