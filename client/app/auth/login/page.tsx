'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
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
  const [loginPortal, setLoginPortal] = useState<'standard' | 'consultant'>(() =>
    searchParams.get('portal') === 'consultant' ? 'consultant' : 'standard'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    sessionExpiredReason ? AUTH_CONTENT.login.friendlyErrors.sessionExpired : null
  );
  const [loading, setLoading] = useState(false);
  const showSlowLoader = useDelayedLoading(loading, 2000);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [otpChallenge, setOtpChallenge] = useState<{ challengeId: string; maskedEmail: string } | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpStatusMsg, setOtpStatusMsg] = useState<string | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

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

      const res = await apiClient<{
        otpRequired?: boolean;
        challengeId?: string;
        maskedEmail?: string;
        resendCooldownSeconds?: number;
        user?: { id: string; email: string; role: string; fullName: string };
        token?: string;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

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

      if (res.data?.otpRequired && res.data.challengeId) {
        setOtpChallenge({
          challengeId: res.data.challengeId,
          maskedEmail: res.data.maskedEmail || trimmedEmail,
        });
        setOtpDigits(['', '', '', '', '', '']);
        setResendCooldown(res.data.resendCooldownSeconds ?? 60);
        setOtpStatusMsg('A 6-digit verification code has been sent to your email.');
        setTimeout(() => otpRefs.current[0]?.focus(), 50);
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
        } else if (res.data.user.role === 'LEGAL_CONSULTANT' && redirectPath === '/workspace') {
          const statusRes = await apiClient<{ status: string }>('/consultants/me/status');
          targetRoute = statusRes.success && statusRes.data?.status === 'approved' ? '/workspace' : '/consultant/status';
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

  const completeLoginSession = async (data?: {
    user?: { id: string; email: string; role: string; fullName: string };
    token?: string;
  }) => {
    let targetRoute = redirectPath;
    if (data?.user) {
      localStorage.removeItem('lp_user');
      localStorage.setItem('lp_user', JSON.stringify(data.user));
      if (
        (data.user.role === 'SUPER_ADMIN' || data.user.role === 'PLATFORM_ADMIN') &&
        redirectPath === '/workspace'
      ) {
        targetRoute = '/admin';
      } else if (data.user.role === 'LEGAL_CONSULTANT' && redirectPath === '/workspace') {
        const statusRes = await apiClient<{ status: string }>('/consultants/me/status');
        targetRoute = statusRes.success && statusRes.data?.status === 'approved' ? '/workspace' : '/consultant/status';
      }
    }
    if (data?.token) {
      localStorage.removeItem('lp_token');
      localStorage.setItem('lp_token', data.token);
    }
    trackEvent('login', { roleTarget: data?.user?.role });
    router.push(targetRoute);
  };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !otpChallenge) return;
    const code = otpDigits.join('');
    if (!/^\d{6}$/.test(code)) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }
    setError(null);
    setOtpStatusMsg(null);
    setLoading(true);
    try {
      const res = await apiClient<{
        user?: { id: string; email: string; role: string; fullName: string };
        token?: string;
      }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ challengeId: otpChallenge.challengeId, otp: code }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Verification failed. Please check the code and try again.');
        return;
      }
      await completeLoginSession(res.data);
    } catch {
      setError('Unable to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (loading || resendCooldown > 0 || !otpChallenge) return;
    setError(null);
    setOtpStatusMsg(null);
    setLoading(true);
    try {
      const res = await apiClient<{ challengeId: string; maskedEmail: string; resendCooldownSeconds?: number }>(
        '/auth/resend-otp',
        {
          method: 'POST',
          body: JSON.stringify({ challengeId: otpChallenge.challengeId }),
        }
      );
      if (!res.success) {
        setError(res.error?.message || 'Unable to resend verification code.');
        return;
      }
      setOtpDigits(['', '', '', '', '', '']);
      setResendCooldown(res.data?.resendCooldownSeconds ?? 60);
      setOtpStatusMsg('A new 6-digit verification code has been sent to your email.');
      otpRefs.current[0]?.focus();
    } catch {
      setError('Unable to resend verification code.');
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
              {loginPortal === 'consultant'
                ? 'Sign in to your Legal Consultant account to check your approval status or manage your consultations.'
                : AUTH_CONTENT.login.subtitle}
            </p>
            <div
              role="tablist"
              aria-label="Sign-in portal"
              className="grid grid-cols-2 gap-[6px] p-[4px] rounded-[6px] bg-[var(--lp-background)] border border-[var(--lp-border)] mt-[4px]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={loginPortal === 'standard'}
                onClick={() => setLoginPortal('standard')}
                className={`py-[8px] px-[12px] rounded-[4px] text-[13px] font-bold transition-colors ${
                  loginPortal === 'standard'
                    ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)]'
                    : 'text-[var(--lp-text)] hover:text-[var(--lp-inverse)]'
                }`}
              >
                Customer &amp; Provider
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={loginPortal === 'consultant'}
                onClick={() => setLoginPortal('consultant')}
                className={`py-[8px] px-[12px] rounded-[4px] text-[13px] font-bold transition-colors ${
                  loginPortal === 'consultant'
                    ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)]'
                    : 'text-[var(--lp-text)] hover:text-[var(--lp-inverse)]'
                }`}
              >
                Consultant
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-[12px] rounded-[3px] border border-[var(--lp-primary-highlight)] bg-[var(--lp-background)] text-[var(--lp-primary-highlight)] text-[14px] font-bold"
            >
              {error}
            </div>
          )}

          {otpStatusMsg && !error && (
            <div
              role="status"
              className="p-[12px] rounded-[3px] border border-[var(--lp-accent)] bg-[var(--lp-background)] text-[var(--lp-inverse)] text-[14px] font-medium"
            >
              {otpStatusMsg}
            </div>
          )}

          {otpChallenge ? (
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-[18px]">
              <div className="space-y-1">
                <p className="text-[14px] font-semibold text-[var(--lp-inverse)]">
                  Enter 6-digit verification code
                </p>
                <p className="text-[13px] text-[var(--lp-muted)]">
                  Sent to <strong>{otpChallenge.maskedEmail}</strong>. Code expires in 5 minutes.
                </p>
              </div>

              <div className="grid grid-cols-6 gap-2 sm:gap-3">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={6}
                    aria-label={`Verification digit ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className="lp-input h-12 text-center text-lg font-bold tracking-widest px-0"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="lp-btn lp-btn-primary lp-focus w-full h-[46px] mt-[4px] disabled:opacity-70 inline-flex items-center justify-center gap-2"
              >
                {showSlowLoader ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  'Verify & Sign In'
                )}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <button
                  type="button"
                  disabled={loading || resendCooldown > 0}
                  onClick={handleResendOtp}
                  className="lp-link font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend verification code'}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setOtpChallenge(null);
                    setError(null);
                    setOtpStatusMsg(null);
                  }}
                  className="text-[var(--lp-muted)] hover:text-[var(--lp-inverse)]"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : (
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
          )}

          <p className="text-[14px] leading-[1.6] text-[var(--lp-text)] bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-[3px] p-[12px]">
            {AUTH_CONTENT.login.pendingNotice}
          </p>

          <div className="text-center flex flex-col gap-[8px]">
            {loginPortal === 'consultant' ? (
              <Link href="/auth/consultant-register" className="lp-link lp-focus text-[14px] font-bold rounded-[3px]">
                New Consultant? Apply &amp; Register &rarr;
              </Link>
            ) : (
              <>
                <Link href="/auth/signup" className="lp-link lp-focus text-[14px] font-bold rounded-[3px]">
                  {AUTH_CONTENT.login.newUserPrompt} {AUTH_CONTENT.login.requestAccessLabel}
                </Link>
                <Link href="/auth/consultant-register" className="text-[13px] font-semibold text-[var(--lp-accent)] hover:underline">
                  Are you an independent Legal Consultant? Register here
                </Link>
              </>
            )}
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
