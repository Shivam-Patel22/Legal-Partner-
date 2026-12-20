'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useDelayedLoading } from '@/lib/useDelayedLoading';
import { apiClient } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';
import { AUTH_CONTENT } from '@/content/auth';

interface DemoAccount {
  role: string;
  label: string;
  email: string;
  password: string;
  description: string;
  isAdmin?: boolean;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/workspace';
  const redirectPath =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/workspace';
  const sessionExpiredReason =
    searchParams.get('reason') === 'session_expired' || searchParams.get('expired') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    sessionExpiredReason ? AUTH_CONTENT.login.friendlyErrors.sessionExpired : null
  );
  const [loading, setLoading] = useState(false);
  const showSlowLoader = useDelayedLoading(loading, 2000);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    router.prefetch('/workspace');
    let isMounted = true;
    apiClient<DemoAccount[]>('/auth/demo-accounts')
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data)) {
          setDemoAccounts(res.data);
        }
      })
      .catch(() => {
        // Silently omit demo accounts if disabled
      });
    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      const trimmedEmail = email.trim().toLowerCase();

      const res = await apiClient<{ user: { id: string; email: string; role: string; fullName: string }; token?: string }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email: trimmedEmail, password }),
        }
      );

      if (!res.success) {
        const code = res.error?.code;
        const { friendlyErrors } = AUTH_CONTENT.login;
        if (code === 'ACCESS_REQUEST_PENDING') {
          setError(friendlyErrors.pending);
        } else if (code === 'ACCESS_REQUEST_REJECTED') {
          setError(res.error?.message || friendlyErrors.rejected);
        } else if (code === 'ACCOUNT_INACTIVE') {
          setError(friendlyErrors.inactive);
        } else if (code === 'ACCOUNT_SUSPENDED') {
          setError(friendlyErrors.suspended);
        } else if (code === 'SESSION_EXPIRED') {
          setError(friendlyErrors.sessionExpired);
        } else if (code === 'RATE_LIMIT_EXCEEDED') {
          setError(friendlyErrors.rateLimited);
        } else if (code === 'INVALID_CREDENTIALS') {
          setError(friendlyErrors.invalidCredentials);
        } else {
          setError(res.error?.message || friendlyErrors.invalidCredentials);
        }
        setLoading(false);
        return;
      }

      let targetRoute = redirectPath;
      if (res.data?.user) {
        localStorage.removeItem('lp_user');
        localStorage.setItem('lp_user', JSON.stringify(res.data.user));
        if (
          (res.data.user.role === 'SUPER_ADMIN' || res.data.user.role === 'PLATFORM_ADMIN') &&
          redirectPath === '/workspace'
        ) {
          targetRoute = '/admin';
        }
      }
      if (res.data?.token) {
        localStorage.removeItem('lp_token');
        localStorage.setItem('lp_token', res.data.token);
      }

      trackEvent('login', { roleTarget: res.data?.user?.role });
      router.push(targetRoute);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="lp-editorial min-h-screen flex flex-col justify-between p-[16px] sm:p-[24px] antialiased">
      <header className="max-w-[1200px] mx-auto w-full flex justify-between items-center py-[8px] border-b border-[var(--lp-border)]">
        <Link
          href="/"
          className="lp-focus inline-flex items-center rounded-lg dark:bg-white/95 dark:px-2 dark:py-1"
          title="MY LEGAL TEAM"
        >
          <img
            src="/brand/my-legal-team-logo-1.png"
            alt="My Legal Team"
            className="w-[155px] sm:w-[185px] lg:w-[210px] h-auto object-contain"
          />
        </Link>
        <Link href="/" className="lp-link lp-focus text-[14px] font-bold rounded-[3px]">
          &larr; Home
        </Link>
      </header>

      <div className="w-full max-w-[540px] mx-auto my-[32px]">
        <div className="lp-card rounded-[22px] p-[24px] sm:p-[32px] flex flex-col gap-[24px]">
          <div className="flex flex-col gap-[8px]">
            <div>
              <span className="lp-badge">{AUTH_CONTENT.login.badge}</span>
            </div>
            <h1 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
              {AUTH_CONTENT.login.title}
            </h1>
            <p className="text-[15px] leading-[1.65] text-[var(--lp-text)]">
              {AUTH_CONTENT.login.subtitle}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-[12px] rounded-[3px] border border-[var(--lp-primary-highlight)] bg-[var(--lp-background)] text-[var(--lp-primary-highlight)] text-[14px] font-bold"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[6px]">
              <label htmlFor="login-email" className="lp-label">
                {AUTH_CONTENT.login.emailLabel}
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="name@firm.com"
                className="lp-input"
              />
            </div>

            <div className="flex flex-col gap-[6px]">
              <div className="flex justify-between items-center gap-[8px]">
                <label htmlFor="login-password" className="lp-label">
                  {AUTH_CONTENT.login.passwordLabel}
                </label>
                <Link
                  href={AUTH_CONTENT.login.forgotPasswordHref}
                  className="lp-link lp-focus text-[14px] font-bold rounded-[3px]"
                >
                  {AUTH_CONTENT.login.forgotPasswordLabel}
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="lp-input pr-[40px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="lp-focus absolute right-[10px] top-1/2 -translate-y-1/2 text-[var(--lp-muted)] hover:text-[var(--lp-inverse)] p-[4px] rounded-[3px]"
                >
                  {showPassword ? <EyeOff className="w-[16px] h-[16px]" /> : <Eye className="w-[16px] h-[16px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading || undefined}
              className="lp-btn-primary lp-focus w-full py-[10px] gap-[8px] disabled:opacity-60"
            >
              {showSlowLoader && <Loader2 className="w-[15px] h-[15px] animate-spin shrink-0" aria-hidden="true" />}
              {showSlowLoader ? AUTH_CONTENT.login.submittingLabel : AUTH_CONTENT.login.submitLabel}
            </button>
          </form>

          <p className="text-[14px] leading-[1.6] text-[var(--lp-text)] bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-[3px] p-[12px]">
            {AUTH_CONTENT.login.pendingNotice}
          </p>

          <div className="text-center">
            <Link href="/auth/signup" className="lp-link lp-focus text-[14px] font-bold rounded-[3px]">
              {AUTH_CONTENT.login.newUserPrompt} {AUTH_CONTENT.login.requestAccessLabel}
            </Link>
          </div>

          {demoAccounts.length > 0 && (
            <div className="pt-[16px] border-t border-[var(--lp-border)] flex flex-col gap-[10px]">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
                  Demo Accounts
                </span>
                <span className="lp-badge lp-badge-accent">Read-Only</span>
              </div>
              <div className="flex flex-col gap-[8px] max-h-[240px] overflow-y-auto pr-[4px]">
                {demoAccounts.map((account) => (
                  <div
                    key={account.email}
                    className="p-[10px] rounded-[3px] border border-[var(--lp-border)] bg-[var(--lp-background)] text-[var(--lp-text)]"
                  >
                    <div className="flex items-center justify-between gap-[8px]">
                      <div className="flex items-center gap-[6px]">
                        <span className="text-[14px] font-bold text-[var(--lp-inverse)]">{account.label}</span>
                        {account.isAdmin && <span className="lp-badge lp-badge-highlight">Admin</span>}
                      </div>
                      <span className="text-[12px] font-mono text-[var(--lp-inverse)] bg-[var(--lp-surface)] px-[8px] py-[2px] rounded-[3px] border border-[var(--lp-border)] select-all">
                        {account.password}
                      </span>
                    </div>
                    <div className="text-[12px] font-mono text-[var(--lp-inverse)] select-all mt-[2px]">
                      {account.email}
                    </div>
                    <div className="text-[12px] text-[var(--lp-muted)] mt-[2px]">{account.description}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="max-w-[1200px] mx-auto w-full text-center text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)] py-[12px] border-t border-[var(--lp-border)]">
        Encrypted and access-controlled &bull; Staged partner disclosure
      </footer>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="lp-editorial min-h-screen flex items-center justify-center text-[var(--lp-muted)]">
          Loading login...
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
