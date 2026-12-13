'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { apiClient } from '@/lib/api';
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
  const redirectPath = searchParams.get('redirect') || '/workspace';
  const sessionExpiredReason =
    searchParams.get('reason') === 'session_expired' || searchParams.get('expired') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    sessionExpiredReason ? AUTH_CONTENT.login.friendlyErrors.sessionExpired : null
  );
  const [loading, setLoading] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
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
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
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

      router.push(targetRoute);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#334155] flex flex-col justify-between p-6 md:p-12 font-sans antialiased">
      <header className="max-w-5xl mx-auto w-full flex justify-between items-center">
        <Link href="/" className="font-serif text-lg font-semibold text-[#14213D] hover:opacity-90 transition">
          {AUTH_CONTENT.brandName}
        </Link>
        <Link
          href="/"
          className="text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition flex items-center gap-1"
        >
          &larr; Home
        </Link>
      </header>

      <div className="w-full max-w-xl mx-auto my-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="bg-white rounded-lg border border-[#E2E8F0] p-8 md:p-10 shadow-card"
        >
          <div className="text-center mb-8">
            <div className="inline-block px-2.5 py-1 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] uppercase tracking-wider text-[#14213D] font-semibold mb-3">
              {AUTH_CONTENT.login.badge}
            </div>
            <h1 className="font-serif text-2xl md:text-3xl font-medium text-[#14213D] tracking-tight">
              {AUTH_CONTENT.login.title}
            </h1>
            <p className="text-xs text-[#64748B] mt-2">
              {AUTH_CONTENT.login.subtitle}
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-6 p-3.5 rounded border border-[#FF6B5B]/40 bg-[#FF6B5B]/10 text-[#B91C1C] text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#475569] mb-1.5">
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
                className="w-full px-3.5 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-sm focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#475569]">
                  {AUTH_CONTENT.login.passwordLabel}
                </label>
                <Link
                  href={AUTH_CONTENT.login.forgotPasswordHref}
                  className="text-xs text-[#14213D] hover:underline focus:outline-none focus:ring-1 focus:ring-[#14213D] rounded"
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
                  className="w-full pl-3.5 pr-10 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-sm focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#14213D] transition p-0.5 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              className="w-full py-3 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold tracking-wide uppercase transition shadow-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              <span>{loading ? AUTH_CONTENT.login.submittingLabel : AUTH_CONTENT.login.submitLabel}</span>
              <span className="text-[#FF6B5B]">&rarr;</span>
            </motion.button>
          </form>

          <p className="mt-4 text-xs text-[#64748B] text-center bg-[#F8FAFC] border border-[#E2E8F0] rounded px-3 py-2">
            {AUTH_CONTENT.login.pendingNotice}
          </p>

          {/* New to Legal Partner? Request access */}
          <div className="mt-4 text-center">
            <Link
              href="/auth/signup"
              className="text-xs text-[#64748B] hover:text-[#14213D] transition"
            >
              {AUTH_CONTENT.login.newUserPrompt}{' '}
              <span className="font-semibold text-[#14213D] underline">{AUTH_CONTENT.login.requestAccessLabel}</span>
            </Link>
          </div>

          {/* Read-Only Demo Accounts Panel */}
          {demoAccounts.length > 0 && (
            <div className="mt-8 pt-6 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[#64748B]">
                  Demo Accounts
                </span>
                <span className="text-[10px] text-[#F4A261] font-mono font-bold">Read-Only Reference</span>
              </div>
              <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                {demoAccounts.map((account) => (
                  <div
                    key={account.email}
                    className="p-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-medium ${account.isAdmin ? 'text-amber-950 font-semibold' : 'text-[#14213D]'}`}>
                          {account.label}
                        </span>
                        {account.isAdmin && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-200/80 text-amber-900 font-bold uppercase">
                            Admin
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-[#14213D] bg-[#F1F5F9] px-2 py-0.5 rounded select-all border border-[#E2E8F0]">
                        {account.password}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#14213D] select-all mt-0.5">
                      {account.email}
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">{account.description}</div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-mono text-[#94A3B8] mt-2.5 text-center">
                Demo environment accounts. Do not use real client data.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      <footer className="text-center text-xs text-[#64748B] max-w-xl mx-auto font-mono">
        Strict ISO 27001 Access Control &bull; TLS 1.3 &bull; Staged Candidate Disclosure
      </footer>
    </main>
  );
}

// Next.js requires components that use useSearchParams() to be
// rendered inside a Suspense boundary during production prerendering.
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-[#64748B]">
          Loading login...
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
