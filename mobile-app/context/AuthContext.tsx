import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { registerSessionExpiredHandler } from '@/services/api/apiClient';
import { authService } from '@/services/auth/authService';
import { authStorage, onboardingStorage } from '@/services/storage/secureStorage';
import type { AuthUser } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  onboardingCompleted: boolean;
  sessionExpired: boolean;
  completeOnboarding: () => Promise<void>;
  setSession: (token: string, user: AuthUser) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  clearSessionExpiredFlag: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(null);
      setSessionExpired(true);
    });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [done, token, cachedUser] = await Promise.all([
          onboardingStorage.isCompleted(),
          authStorage.getToken(),
          authStorage.getUser(),
        ]);
        if (!active) return;
        setOnboardingCompleted(done);

        if (token) {
          if (cachedUser) setUser(cachedUser);
          const meRes = await authService.getMe();
          if (!active) return;
          if (meRes.success && meRes.data) {
            const resolved =
              'user' in meRes.data && meRes.data.user ? meRes.data.user : (meRes.data as AuthUser);
            setUser(resolved);
            await authStorage.saveSession(token, resolved);
          } else if (meRes.error?.status === 401) {
            await authStorage.clearSession();
            setUser(null);
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const completeOnboarding = useCallback(async () => {
    await onboardingStorage.markCompleted();
    setOnboardingCompleted(true);
  }, []);

  const setSession = useCallback(async (token: string, nextUser: AuthUser) => {
    await authStorage.saveSession(token, nextUser);
    setSessionExpired(false);
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = await authStorage.getToken();
    if (!token) return;
    const res = await authService.getMe();
    if (res.success && res.data) {
      const resolved =
        'user' in res.data && res.data.user ? res.data.user : (res.data as AuthUser);
      setUser(resolved);
      await authStorage.saveSession(token, resolved);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Proceed with local session clear even if offline
    }
    await authStorage.clearSession();
    setUser(null);
    // Deliberately do NOT reset onboardingCompleted on logout
  }, []);

  const clearSessionExpiredFlag = useCallback(() => setSessionExpired(false), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        onboardingCompleted,
        sessionExpired,
        completeOnboarding,
        setSession,
        refreshUser,
        logout,
        clearSessionExpiredFlag,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
