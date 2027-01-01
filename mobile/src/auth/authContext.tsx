import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { AppState, AppStateStatus } from 'react-native';
import { UserSession, AuthMeResponse } from '../api/types';
import { PlatformRole, ROLE_DEFINITIONS } from '../shared/roles';
import { secureAuthStorage } from './secureStore';
import { apiClient, registerUnauthorizedHandler, registerEffectiveRoleHandler } from '../api/client';
import { clearQueryCache } from '../api/queryClient';
import { ENDPOINTS } from '../api/endpoints';
import { unregisterDevicePushToken } from '../utils/pushNotifications';
import {
  clearLastRegisteredPushToken,
  getLastRegisteredPushToken,
} from '../components/navigation/NativePushProvider';
import {
  getHomeRouteForRole as resolveHomeRouteForRole,
  getUnauthorizedRedirect,
  isAdminRole,
  isKnownRole,
} from './roleRouting';

interface AuthContextType {
  user: UserSession | null;
  token: string | null;
  activeRole: PlatformRole;
  actualRole: PlatformRole;
  allowedScopes: PlatformRole[];
  isAuthenticated: boolean;
  isLoading: boolean;
  isLocked: boolean;
  login: (user: UserSession, token?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateSession: (user: UserSession, token?: string) => Promise<void>;
  switchActiveRole: (newRole: PlatformRole) => Promise<{ success: boolean; error?: string }>;
  unlockWithBiometrics: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();

  const [user, setUser] = useState<UserSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [actualRole, setActualRole] = useState<PlatformRole>('RECRUITER');
  const [activeRole, setActiveRole] = useState<PlatformRole>('RECRUITER');
  const [allowedScopes, setAllowedScopes] = useState<PlatformRole[]>([
    'RECRUITER',
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const hasBootstrappedRef = useRef(false);

  const isAuthenticated = useMemo(() => Boolean(user && token), [user, token]);

  const getHomeRouteForRole = useCallback((role: string): string => {
    return resolveHomeRouteForRole(role);
  }, []);

  const logout = useCallback(async () => {
    try {
      const pushToken = getLastRegisteredPushToken();
      if (pushToken) {
        await unregisterDevicePushToken({ token: pushToken }).catch(() => {});
        clearLastRegisteredPushToken();
      }
      await apiClient.post(ENDPOINTS.LOGOUT, {}, { skipAuth: false });
    } catch {
      // Ignore network failures on logout
    } finally {
      await secureAuthStorage.clearAllSession();
      clearQueryCache();
      setUser(null);
      setToken(null);
      setActualRole('RECRUITER');
      setActiveRole('RECRUITER');
      setAllowedScopes(['RECRUITER']);
      setIsLocked(false);
      router.replace('/(auth)/login' as never);
    }
  }, [router]);

  // Register unauthorized 401 handler
  useEffect(() => {
    registerUnauthorizedHandler(() => {
      logout();
    });

    registerEffectiveRoleHandler((effectiveRole) => {
      if (effectiveRole in ROLE_DEFINITIONS) {
        setActiveRole(effectiveRole as PlatformRole);
      }
    });
  }, [logout]);

  // Load session from SecureStore on startup
  useEffect(() => {
    let isMounted = true;

    async function loadStoredSession() {
      try {
        const [storedToken, storedUser, storedScope] = await Promise.all([
          secureAuthStorage.getToken(),
          secureAuthStorage.getUser(),
          secureAuthStorage.getActiveScope(),
        ]);

        if (storedToken && storedUser && isMounted) {
          setToken(storedToken);
          setUser(storedUser);
          setActualRole(storedUser.role);

          const isAdmin = storedUser.role === 'PLATFORM_ADMIN' || storedUser.role === 'SUPER_ADMIN';
          if (isAdmin && storedScope && storedScope in ROLE_DEFINITIONS) {
            setActiveRole(storedScope as PlatformRole);
          } else {
            setActiveRole(storedUser.role);
          }

          // Verify with server in background (1 retry for transient startup network hiccups)
          apiClient<AuthMeResponse>(ENDPOINTS.ME, { retries: 1 })
            .then((res) => {
              if (isMounted && res.success && res.data?.user) {
                const serverUser = res.data.user;
                const serverActualRole = res.data.actualRole || serverUser.role;
                const userChanged = serverUser.id !== storedUser.id;
                const roleChanged = serverActualRole !== storedUser.role;

                if (userChanged || roleChanged) {
                  clearQueryCache();
                }

                setUser(serverUser);
                setActualRole(serverActualRole);
                setAllowedScopes(res.data.allowedRoleScopes || [serverActualRole]);

                const serverIsAdmin = isAdminRole(serverActualRole);
                if (!serverIsAdmin || !storedScope || !(storedScope in ROLE_DEFINITIONS)) {
                  setActiveRole(serverActualRole);
                  void secureAuthStorage.saveActiveScope(serverActualRole);
                }

                void secureAuthStorage.saveUser(serverUser);
              }
            })
            .catch(() => {
              // Maintain local session if offline
            });
        }
      } catch {
        // Fallback to unauthenticated
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadStoredSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (newUser: UserSession, newToken?: string) => {
    const finalToken = newToken || 'session_token';
    clearQueryCache();
    await Promise.all([
      secureAuthStorage.saveUser(newUser),
      secureAuthStorage.saveToken(finalToken),
      secureAuthStorage.saveActiveScope(newUser.role),
    ]);

    setUser(newUser);
    setToken(finalToken);
    setActualRole(newUser.role);
    setActiveRole(newUser.role);
    setAllowedScopes([newUser.role]);
    setIsLocked(false);

    router.replace(getHomeRouteForRole(newUser.role) as never);
  }, [router, getHomeRouteForRole]);

  const updateSession = useCallback(async (updatedUser: UserSession, newToken?: string) => {
    await secureAuthStorage.saveUser(updatedUser);
    if (newToken) {
      await secureAuthStorage.saveToken(newToken);
      setToken(newToken);
    }
    setUser(updatedUser);
  }, []);

  const switchActiveRole = useCallback(
    async (newRole: PlatformRole): Promise<{ success: boolean; error?: string }> => {
      const isAdmin = actualRole === 'SUPER_ADMIN' || actualRole === 'PLATFORM_ADMIN';
      if (!isAdmin) {
        return { success: false, error: 'Role scope switching restricted to administrators.' };
      }

      if (newRole === activeRole) {
        return { success: true };
      }

      try {
        const res = await apiClient.post<{ activeRole: PlatformRole }>(ENDPOINTS.ACTIVE_ROLE, {
          role: newRole,
        });

        if (res.success && res.data?.activeRole) {
          const effective = res.data.activeRole;
          await secureAuthStorage.saveActiveScope(effective);
          clearQueryCache();
          setActiveRole(effective);
          return { success: true };
        }

        return { success: false, error: res.error?.message || 'Failed to switch role scope.' };
      } catch (err: unknown) {
        return { success: false, error: err instanceof Error ? err.message : 'Network error.' };
      }
    },
    [actualRole, activeRole]
  );

  const unlockWithBiometrics = useCallback(async (): Promise<boolean> => {
    setIsLocked(false);
    return true;
  }, []);

  // Enforce authentication, startup Sign In entry, and strict role-based route guards
  useEffect(() => {
    if (isLoading) return;

    const topGroup = segments[0] as string | undefined;

    // On initial app launch, show Sign In screen for unauthenticated users
    if (!hasBootstrappedRef.current) {
      hasBootstrappedRef.current = true;
      if (!isAuthenticated && (!topGroup || topGroup === '(public)')) {
        router.replace('/(auth)/login' as never);
        return;
      }
    }

    const effectiveUserRole = actualRole && isKnownRole(actualRole) ? actualRole : user?.role;
    const redirectTarget = getUnauthorizedRedirect(effectiveUserRole, topGroup, isAuthenticated);

    if (redirectTarget) {
      router.replace(redirectTarget as never);
    }
  }, [isAuthenticated, isLoading, segments, router, user, actualRole]);

  // AppState inactivity handling
  useEffect(() => {
    let backgroundTime: number | null = null;
    const timeoutThreshold = 15 * 60 * 1000; // 15 mins

    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'background') {
        backgroundTime = Date.now();
      } else if (nextState === 'active' && backgroundTime && isAuthenticated) {
        const elapsed = Date.now() - backgroundTime;
        if (elapsed > timeoutThreshold) {
          setIsLocked(true);
        }
        backgroundTime = null;
      }
    });

    return () => sub.remove();
  }, [isAuthenticated]);

  const value = useMemo(
    () => ({
      user,
      token,
      activeRole,
      actualRole,
      allowedScopes,
      isAuthenticated,
      isLoading,
      isLocked,
      login,
      logout,
      updateSession,
      switchActiveRole,
      unlockWithBiometrics,
    }),
    [
      user,
      token,
      activeRole,
      actualRole,
      allowedScopes,
      isAuthenticated,
      isLoading,
      isLocked,
      login,
      logout,
      updateSession,
      switchActiveRole,
      unlockWithBiometrics,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
