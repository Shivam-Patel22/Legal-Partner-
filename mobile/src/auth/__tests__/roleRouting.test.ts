import { describe, it, expect } from 'vitest';
import {
  ADMIN_ROLES,
  PROVIDER_ROLES,
  WORKSPACE_ROLES,
  canAccessRouteGroup,
  getHomeRouteForRole,
  getUnauthorizedRedirect,
  isAdminRole,
  isCustomerRole,
  isKnownRole,
  isProviderRole,
  normalizeRole,
} from '../roleRouting';

describe('Role-Based Navigation & Protected Route Guards (Phase 9.3.1.2)', () => {
  it('redirects CUSTOMER exclusively to Customer Portal', () => {
    expect(getHomeRouteForRole('CUSTOMER')).toBe('/(customer)');
    expect(getHomeRouteForRole('customer')).toBe('/(customer)');
    expect(isCustomerRole('CUSTOMER')).toBe(true);
    expect(isAdminRole('CUSTOMER')).toBe(false);
    expect(isProviderRole('CUSTOMER')).toBe(false);
  });

  it('redirects authorized provider roles exclusively to Provider Console', () => {
    for (const role of PROVIDER_ROLES) {
      expect(getHomeRouteForRole(role)).toBe('/(provider)');
      expect(isProviderRole(role)).toBe(true);
      expect(isAdminRole(role)).toBe(false);
    }
  });

  it('redirects authorized admin roles exclusively to Admin Panel', () => {
    for (const role of ADMIN_ROLES) {
      expect(getHomeRouteForRole(role)).toBe('/(admin)');
      expect(isAdminRole(role)).toBe(true);
    }
  });

  it('redirects platform workspace roles to /(app) and blocks Admin Panel', () => {
    for (const role of WORKSPACE_ROLES) {
      expect(getHomeRouteForRole(role)).toBe('/(app)');
      expect(canAccessRouteGroup(role, '(app)')).toBe(true);
      expect(canAccessRouteGroup(role, '(admin)')).toBe(false);
      expect(getUnauthorizedRedirect(role, '(admin)', true)).toBe('/(app)');
    }
  });

  it('blocks CUSTOMER from accessing (admin), (provider), and (app) routes', () => {
    expect(canAccessRouteGroup('CUSTOMER', '(customer)')).toBe(true);
    expect(canAccessRouteGroup('CUSTOMER', '(admin)')).toBe(false);
    expect(canAccessRouteGroup('CUSTOMER', '(provider)')).toBe(false);
    expect(canAccessRouteGroup('CUSTOMER', '(app)')).toBe(false);

    // Direct navigation / deep links redirect safely to Customer Portal
    expect(getUnauthorizedRedirect('CUSTOMER', '(admin)', true)).toBe('/(customer)');
    expect(getUnauthorizedRedirect('CUSTOMER', '(provider)', true)).toBe('/(customer)');
    expect(getUnauthorizedRedirect('CUSTOMER', '(app)', true)).toBe('/(customer)');
    expect(getUnauthorizedRedirect('CUSTOMER', '(customer)', true)).toBeNull();
  });

  it('blocks PROVIDER roles from accessing (admin) and (customer) routes', () => {
    for (const role of PROVIDER_ROLES) {
      expect(canAccessRouteGroup(role, '(provider)')).toBe(true);
      expect(canAccessRouteGroup(role, '(admin)')).toBe(false);
      expect(canAccessRouteGroup(role, '(customer)')).toBe(false);
      expect(canAccessRouteGroup(role, '(app)')).toBe(false);
      expect(getUnauthorizedRedirect(role, '(admin)', true)).toBe('/(provider)');
      expect(getUnauthorizedRedirect(role, '(provider)', true)).toBeNull();
    }
  });

  it('blocks unauthenticated users from every protected route group and redirects to Sign In', () => {
    for (const group of ['(customer)', '(provider)', '(admin)', '(app)']) {
      expect(getUnauthorizedRedirect('CUSTOMER', group, false)).toBe('/(auth)/login');
      expect(getUnauthorizedRedirect('SUPER_ADMIN', group, false)).toBe('/(auth)/login');
      expect(getUnauthorizedRedirect(null, group, false)).toBe('/(auth)/login');
    }
    expect(getUnauthorizedRedirect(null, '(public)', false)).toBeNull();
    expect(getUnauthorizedRedirect(null, '(auth)', false)).toBeNull();
  });

  it('redirects authenticated users away from (auth) to their verified portal', () => {
    expect(getUnauthorizedRedirect('CUSTOMER', '(auth)', true)).toBe('/(customer)');
    expect(getUnauthorizedRedirect('PROVIDER', '(auth)', true)).toBe('/(provider)');
    expect(getUnauthorizedRedirect('SUPER_ADMIN', '(auth)', true)).toBe('/(admin)');
    expect(getUnauthorizedRedirect('PLATFORM_ADMIN', '(auth)', true)).toBe('/(admin)');
  });

  it('fails safely for unknown, empty, or missing roles (never defaults to Admin or Workspace)', () => {
    for (const invalid of [null, undefined, '', '   ', 'UNKNOWN_ROLE', 'ADMIN']) {
      expect(isKnownRole(invalid)).toBe(false);
      expect(getHomeRouteForRole(invalid)).toBe('/(public)');
      expect(canAccessRouteGroup(invalid, '(admin)')).toBe(false);
      expect(canAccessRouteGroup(invalid, '(provider)')).toBe(false);
      expect(canAccessRouteGroup(invalid, '(customer)')).toBe(false);
      expect(canAccessRouteGroup(invalid, '(app)')).toBe(false);
      expect(getUnauthorizedRedirect(invalid, '(admin)', true)).toBe('/(public)');
    }
  });

  it('normalizes whitespace and casing consistently', () => {
    expect(normalizeRole('  customer ')).toBe('CUSTOMER');
    expect(normalizeRole('super_admin')).toBe('SUPER_ADMIN');
    expect(normalizeRole('')).toBeNull();
    expect(normalizeRole(undefined)).toBeNull();
  });

  it('allows public routes for every authenticated role without redirect loops', () => {
    expect(getUnauthorizedRedirect('CUSTOMER', '(public)', true)).toBeNull();
    expect(getUnauthorizedRedirect('PROVIDER', '(public)', true)).toBeNull();
    expect(getUnauthorizedRedirect('SUPER_ADMIN', '(public)', true)).toBeNull();
  });
});
