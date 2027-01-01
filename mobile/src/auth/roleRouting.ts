/**
 * Pure, framework-free role-based routing & access guard helpers.
 * Aligned strictly with backend role definitions (server/src/middleware/auth.middleware.ts)
 * and mobile/src/shared/roles.ts.
 *
 * Unknown, missing, or malformed roles ALWAYS fail safely to public/unauthenticated routes
 * and are never granted access to any protected portal.
 */

export const ADMIN_ROLES = ['SUPER_ADMIN', 'PLATFORM_ADMIN'] as const;
export const PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER'] as const;
export const CUSTOMER_ROLES = ['CUSTOMER'] as const;
export const WORKSPACE_ROLES = [
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'CONSULTANT',
  'RESEARCH_ANALYST',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
  'CANDIDATE',
  'COMPLIANCE_OFFICER',
] as const;

export const PROTECTED_ROUTE_GROUPS = ['(customer)', '(provider)', '(admin)', '(app)'] as const;

export function normalizeRole(role?: string | null): string | null {
  if (typeof role !== 'string') return null;
  const trimmed = role.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : null;
}

export function isAdminRole(role?: string | null): boolean {
  const norm = normalizeRole(role);
  return norm !== null && (ADMIN_ROLES as readonly string[]).includes(norm);
}

export function isProviderRole(role?: string | null): boolean {
  const norm = normalizeRole(role);
  return norm !== null && (PROVIDER_ROLES as readonly string[]).includes(norm);
}

export function isCustomerRole(role?: string | null): boolean {
  const norm = normalizeRole(role);
  return norm !== null && (CUSTOMER_ROLES as readonly string[]).includes(norm);
}

export function isWorkspaceRole(role?: string | null): boolean {
  const norm = normalizeRole(role);
  return norm !== null && (WORKSPACE_ROLES as readonly string[]).includes(norm);
}

export function isKnownRole(role?: string | null): boolean {
  return (
    isCustomerRole(role) ||
    isProviderRole(role) ||
    isAdminRole(role) ||
    isWorkspaceRole(role)
  );
}

/**
 * Returns the canonical home route for a verified backend role.
 * Unknown or missing roles fail safely to '/(public)'.
 */
export function getHomeRouteForRole(role?: string | null): string {
  if (isCustomerRole(role)) return '/(customer)';
  if (isProviderRole(role)) return '/(provider)';
  if (isAdminRole(role)) return '/(admin)';
  if (isWorkspaceRole(role)) return '/(app)';
  return '/(public)';
}

/**
 * Strict portal access check matching backend authorization boundaries.
 * - (public) and (auth): accessible regardless of role
 * - (customer): CUSTOMER only
 * - (provider): PROVIDER, PROVIDER_ADMIN, PROVIDER_MEMBER only
 * - (admin): SUPER_ADMIN, PLATFORM_ADMIN only
 * - (app): platform workspace roles & admins only (blocks CUSTOMER and PROVIDER)
 */
export function canAccessRouteGroup(
  role: string | null | undefined,
  routeGroup: string | undefined
): boolean {
  if (!routeGroup || routeGroup === '(public)' || routeGroup === '(auth)') {
    return true;
  }

  if (routeGroup === '(customer)') return isCustomerRole(role);
  if (routeGroup === '(provider)') return isProviderRole(role);
  if (routeGroup === '(admin)') return isAdminRole(role);
  if (routeGroup === '(app)') return isAdminRole(role) || isWorkspaceRole(role);

  return false;
}

/**
 * Computes a safe redirect target when navigation violates authentication or role rules.
 * Returns null if the user is permitted to stay on the current route group.
 */
export function getUnauthorizedRedirect(
  role: string | null | undefined,
  routeGroup: string | undefined,
  isAuthenticated: boolean
): string | null {
  const inAuthGroup = routeGroup === '(auth)';
  const inPublicGroup = routeGroup === '(public)';

  if (!isAuthenticated) {
    if (!inAuthGroup && !inPublicGroup) {
      return '/(auth)/login';
    }
    return null;
  }

  const homeRoute = getHomeRouteForRole(role);

  if (inAuthGroup) {
    return homeRoute;
  }

  if (!canAccessRouteGroup(role, routeGroup)) {
    return homeRoute;
  }

  return null;
}
