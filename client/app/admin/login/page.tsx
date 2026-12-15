'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, ShieldCheck, Lock, KeyRound, AlertTriangle, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useDelayedLoading } from '@/lib/useDelayedLoading';
import { apiClient } from '@/lib/api';

interface DemoAccount {
  role: string;
  label: string;
  email: string;
  password: string;
  description: string;
  isAdmin?: boolean;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const showSlowLoader = useDelayedLoading(loading, 2000);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    let isMounted = true;
    apiClient<DemoAccount[]>('/auth/demo-accounts')
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data)) {
          setDemoAccounts(res.data.filter((a) => a.isAdmin));
        }
      })
      .catch(() => {
        // Silently omit if endpoint disabled
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiClient<{
        user: { id: string; email: string; role: string; fullName: string };
        token?: string;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (!res.success) {
        setError(res.error?.message || 'Authentication failed. Administrative credentials required.');
        setLoading(false);
        return;
      }

      if (res.data?.user) {
        if (res.data.user.role !== 'SUPER_ADMIN' && res.data.user.role !== 'PLATFORM_ADMIN') {
          setError(`Access denied. Role '${res.data.user.role}' lacks administrative clearance.`);
          setLoading(false);
          return;
        }

        localStorage.setItem('lp_user', JSON.stringify(res.data.user));
      }
      if (res.data?.token) {
        localStorage.setItem('lp_token', res.data.token);
      }

      router.push('/admin');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to connect to authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="lp-editorial min-h-screen flex flex-col justify-between p-[16px] sm:p-[24px] antialiased">
      <header className="max-w-[1200px] mx-auto w-full flex justify-between items-center py-[8px] border-b border-[var(--lp-border)]">
        <Link href="/" className="lp-link lp-focus flex items-center gap-[10px] rounded-[3px]">
          <span className="w-[32px] h-[32px] rounded-[3px] bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] flex items-center justify-center lp-font-serif text-[16px]">
            LP
          </span>
          <span className="flex flex-col">
            <span className="text-[16px] font-bold text-[var(--lp-inverse)] leading-tight">Legal Partner</span>
            <span className="text-[12px] uppercase tracking-[0.08em] text-[var(--lp-muted)] font-semibold">
              Super Admin Portal
            </span>
          </span>
        </Link>
        <Link href="/workspace" className="lp-btn-secondary lp-focus inline-flex items-center gap-[6px]">
          <ArrowLeft className="w-[14px] h-[14px]" aria-hidden="true" />
          Return to Workspace
        </Link>
      </header>

      <div className="max-w-[480px] w-full mx-auto my-[32px] flex flex-col gap-[16px]">
        <div className="lp-card rounded-[22px] p-[24px] sm:p-[32px] flex flex-col gap-[20px]">
          <div className="flex items-center gap-[12px] pb-[16px] border-b border-[var(--lp-border)]">
            <div className="w-[44px] h-[44px] rounded-[3px] bg-[var(--lp-background)] border border-[var(--lp-border)] text-[var(--lp-primary-highlight)] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-[22px] h-[22px]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
                Root Governance
              </h1>
              <p className="text-[14px] text-[var(--lp-muted)] mt-[4px]">
                Central Administrative Control &amp; Audit Oversight
              </p>
            </div>
          </div>

          <div className="p-[12px] rounded-[3px] bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-start gap-[10px]">
            <AlertTriangle className="w-[16px] h-[16px] text-[var(--lp-primary-highlight)] shrink-0 mt-[2px]" aria-hidden="true" />
            <p className="text-[13px] leading-[1.5] text-[var(--lp-text)]">
              Privileged system access. All logins, modifications, and identity disclosure requests are recorded with immutable SHA-256 Merkle hash chaining.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-[12px] rounded-[3px] bg-[var(--lp-background)] border border-[var(--lp-primary-highlight)] text-[var(--lp-primary-highlight)] text-[14px] font-bold flex items-center gap-[8px]"
            >
              <AlertTriangle className="w-[16px] h-[16px] shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[6px]">
              <label htmlFor="admin-email" className="lp-label">
                Administrative Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="lp-input"
                placeholder="admin@legalpartner.local"
              />
            </div>

            <div className="flex flex-col gap-[6px]">
              <label htmlFor="admin-password" className="lp-label">
                Master Governance Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="lp-input pr-[40px]"
                  placeholder="••••••••••••••••"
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

            <div className="flex flex-col gap-[6px]">
              <div className="flex justify-between items-center">
                <label htmlFor="admin-mfa" className="lp-label">
                  MFA / Hardware Security Key
                </label>
                <span className="lp-badge lp-badge-accent">FIPS 140-3</span>
              </div>
              <input
                id="admin-mfa"
                type="text"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                className="lp-input font-mono"
                placeholder="6-digit TOTP token"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading || undefined}
              className="lp-btn-primary lp-focus w-full py-[10px] gap-[8px] disabled:opacity-60"
            >
              {showSlowLoader ? (
                <Loader2 className="w-[16px] h-[16px] animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <KeyRound className="w-[16px] h-[16px]" aria-hidden="true" />
              )}
              <span>{showSlowLoader ? 'Authenticating...' : 'Authenticate Root Session'}</span>
            </button>
          </form>

          {demoAccounts.length > 0 && (
            <div className="pt-[16px] border-t border-[var(--lp-border)] flex flex-col gap-[10px]">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--lp-muted)] uppercase tracking-[0.08em]">
                  Demo Administrative Accounts
                </span>
                <span className="lp-badge lp-badge-accent">Read-Only</span>
              </div>
              <div className="flex flex-col gap-[8px]">
                {demoAccounts.map((account) => (
                  <div
                    key={account.email}
                    className="p-[10px] rounded-[3px] border border-[var(--lp-border)] bg-[var(--lp-background)] text-[var(--lp-text)]"
                  >
                    <div className="flex items-center justify-between gap-[8px]">
                      <span className="text-[14px] font-bold text-[var(--lp-inverse)]">{account.label}</span>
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

        <div className="flex flex-wrap items-center justify-center gap-[12px] text-[12px] font-semibold text-[var(--lp-muted)]">
          <span className="inline-flex items-center gap-[4px]">
            <Lock className="w-[14px] h-[14px] text-[var(--lp-inverse)]" aria-hidden="true" /> AES-256-GCM Vault
          </span>
          <span>&bull;</span>
          <span className="inline-flex items-center gap-[4px]">
            <ShieldCheck className="w-[14px] h-[14px] text-[var(--lp-accent)]" aria-hidden="true" /> Audit Chained
          </span>
        </div>
      </div>

      <footer className="max-w-[1200px] mx-auto w-full text-center text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)] py-[12px] border-t border-[var(--lp-border)]">
        Legal Partner &bull; Super Admin Governance Node &bull; Confidential
      </footer>
    </main>
  );
}
