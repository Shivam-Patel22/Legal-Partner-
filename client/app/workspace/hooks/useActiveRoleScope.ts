'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api';
import type { PlatformRole, UserSession } from '../types';

interface AuthMeResponse {
  user: UserSession;
  actualRole: PlatformRole;
}

export interface UseActiveRoleScopeResult {
  actualRole: PlatformRole;
  activeRole: PlatformRole;
  loadingScope: boolean;
  user: UserSession | null;
  updateUserEmail: (newEmail: string, token?: string) => void;
}

export function useActiveRoleScope(): UseActiveRoleScopeResult {
  const [user, setUser] = useState<UserSession | null>(null);
  const [actualRole, setActualRole] = useState<PlatformRole>('CUSTOMER');
  const [activeRole, setActiveRole] = useState<PlatformRole>('CUSTOMER');
  const [loadingScope, setLoadingScope] = useState(true);

  useEffect(() => {
    let isMounted = true;

    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('lp_active_scope');
      const storedUser = localStorage.getItem('lp_user');
      const storedToken = localStorage.getItem('lp_token');
      if (storedUser && storedToken) {
        try {
          const parsed = JSON.parse(storedUser) as UserSession;
          if (parsed?.id && parsed?.role) {
            setUser(parsed);
            setActualRole(parsed.role);
            setActiveRole(parsed.role);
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
          if (!isMounted) return;
          setUser(authUser);
          setActualRole(realRole);
          setActiveRole(realRole);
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
    loadingScope,
    user,
    updateUserEmail,
  };
}
