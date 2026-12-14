'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiClient } from '@/lib/api';
import { PlatformRole, UserSession } from '../components/dashboards/types';

interface AuthMeResponse {
  user: UserSession;
  actualRole: PlatformRole;
  allowedRoleScopes: PlatformRole[];
}

export interface UseActiveRoleScopeResult {
  actualRole: PlatformRole;
  activeRole: PlatformRole;
  allowedScopes: PlatformRole[];
  canSwitch: boolean;
  isPreview: boolean;
  switchScope: (newRole: PlatformRole) => Promise<{ success: boolean; error?: string }>;
  loadingScope: boolean;
  user: UserSession | null;
  updateUserEmail: (newEmail: string, token?: string) => void;
}

export function useActiveRoleScope(): UseActiveRoleScopeResult {
  const [user, setUser] = useState<UserSession | null>(null);
  const [actualRole, setActualRole] = useState<PlatformRole>('RECRUITER');
  const [activeRole, setActiveRole] = useState<PlatformRole>('RECRUITER');
  const [allowedScopes, setAllowedScopes] = useState<PlatformRole[]>(['RECRUITER']);
  const [loadingScope, setLoadingScope] = useState(true);

  const canSwitch = useMemo(() => {
    return actualRole === 'SUPER_ADMIN' || actualRole === 'PLATFORM_ADMIN';
  }, [actualRole]);

  const isPreview = useMemo(() => {
    return canSwitch && (activeRole === 'FIRM_USER' || activeRole === 'CANDIDATE');
  }, [canSwitch, activeRole]);

  // Initialise session and scopes: hydrate immediately from localStorage when present to avoid serial /auth/me waterfall
  useEffect(() => {
    let isMounted = true;

    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('lp_user');
      const storedToken = localStorage.getItem('lp_token');
      if (storedUser && storedToken) {
        try {
          const parsed = JSON.parse(storedUser) as UserSession;
          if (parsed?.id && parsed?.role) {
            const isAdmin = parsed.role === 'SUPER_ADMIN' || parsed.role === 'PLATFORM_ADMIN';
            const savedScope = sessionStorage.getItem('lp_active_scope') as PlatformRole | null;
            setUser(parsed);
            setActualRole(parsed.role);
            setAllowedScopes(
              isAdmin
                ? ['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT', 'RESEARCH_ANALYST', 'ACCOUNT_MANAGER', 'FIRM_USER', 'CANDIDATE', 'COMPLIANCE_OFFICER']
                : [parsed.role]
            );
            setActiveRole(isAdmin && savedScope ? savedScope : isAdmin ? 'RECRUITER' : parsed.role);
            setLoadingScope(false);
          }
        } catch {
          // Ignore malformed stored user
        }
      }
    }

    async function initScope() {
      try {
        const res = await apiClient<AuthMeResponse>('/auth/me');
        if (res.success && res.data) {
          const authUser = res.data.user;
          const realRole = res.data.actualRole || authUser.role;
          const scopes = res.data.allowedRoleScopes || [realRole];

          if (!isMounted) return;

          setUser(authUser);
          setActualRole(realRole);
          setAllowedScopes(scopes);

          const isAdmin = realRole === 'SUPER_ADMIN' || realRole === 'PLATFORM_ADMIN';

          if (isAdmin) {
            const savedScope =
              typeof window !== 'undefined'
                ? (sessionStorage.getItem('lp_active_scope') as PlatformRole | null)
                : null;

            if (savedScope && scopes.includes(savedScope)) {
              setActiveRole(savedScope);
            } else {
              // Default admin scope stays RECRUITER
              setActiveRole('RECRUITER');
              if (typeof window !== 'undefined') {
                sessionStorage.setItem('lp_active_scope', 'RECRUITER');
              }
            }
          } else {
            // Non-admins are strictly locked to their own actual role
            setActiveRole(realRole);
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem('lp_active_scope');
            }
          }
        } else if (res.error?.code === 'UNAUTHORIZED' || res.error?.code === 'SESSION_EXPIRED') {
          if (isMounted) {
            setUser(null);
          }
        }
      } catch {
        // Fallback or redirection handled by apiClient
      } finally {
        if (isMounted) {
          setLoadingScope(false);
        }
      }
    }

    initScope();

    return () => {
      isMounted = false;
    };
  }, []);

  const switchScope = useCallback(
    async (targetRole: PlatformRole): Promise<{ success: boolean; error?: string }> => {
      if (!canSwitch) {
        return { success: false, error: 'Your role scope is fixed to your account.' };
      }

      if (targetRole === activeRole) {
        return { success: true };
      }

      try {
        const res = await apiClient.post<{ activeRole: PlatformRole }>('/auth/active-role', {
          role: targetRole,
        });

        if (res.success && res.data?.activeRole) {
          const effective = res.data.activeRole;
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('lp_active_scope', effective);
          }
          setActiveRole(effective);
          return { success: true };
        }

        const errMsg = res.error?.message || 'Failed to switch active role scope.';
        return { success: false, error: errMsg };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Network error switching role scope.';
        return { success: false, error: msg };
      }
    },
    [canSwitch, activeRole]
  );

  const updateUserEmail = useCallback((newEmail: string, token?: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, email: newEmail };
      if (typeof window !== 'undefined') {
        localStorage.setItem('lp_user', JSON.stringify(updated));
      }
      return updated;
    });
    if (token && typeof window !== 'undefined') {
      localStorage.setItem('lp_token', token);
    }
  }, []);

  return {
    actualRole,
    activeRole,
    allowedScopes,
    canSwitch,
    isPreview,
    switchScope,
    loadingScope,
    user,
    updateUserEmail,
  };
}
