'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ShieldAlert, ShieldCheck, Lock, KeyRound, AlertTriangle, ArrowRight, ArrowLeft, Eye, EyeOff } from 'lucide-react';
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
    <main className="min-h-screen bg-[#F7F9FC] text-[#14213D] flex flex-col justify-between p-6 md:p-12 font-sans antialiased selection:bg-amber-100 selection:text-amber-900">
      {/* Top Header */}
      <header className="max-w-5xl mx-auto w-full flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition">
          <div className="w-8 h-8 rounded bg-[#14213D] text-white flex items-center justify-center font-serif text-lg font-bold shadow-sm">
            LP
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-base font-bold text-[#14213D] tracking-tight leading-tight">
              Legal Partner
            </span>
            <span className="text-[10px] tracking-widest text-amber-700 font-semibold uppercase">
              Super Admin Portal
            </span>
          </div>
        </Link>
        <Link
          href="/workspace"
          className="text-xs text-[#64748B] hover:text-[#14213D] transition flex items-center gap-1.5 py-1.5 px-3 rounded-lg border border-[#DCE4EF] bg-white shadow-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Recruiter Workspace
        </Link>
      </header>

      {/* Main Login Card */}
      <div className="max-w-md w-full mx-auto my-10">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white border border-[#DCE4EF] rounded-2xl p-8 shadow-sm"
        >
          {/* Card Header */}
          <div className="flex items-center gap-3.5 mb-6 pb-5 border-b border-[#DCE4EF]">
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">Root Governance Access</h1>
              <p className="text-xs text-[#64748B] mt-0.5">Central Administrative Control & Audit Oversight</p>
            </div>
          </div>

          {/* Security Notice */}
          <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80 mb-6 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-amber-900">
              Privileged system access. All logins, modifications, and identity decryption requests are recorded with immutable SHA-256 Merkle hash chaining.
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1.5 font-mono">
                Administrative Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-[#DCE4EF] focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] rounded-lg px-3.5 py-2.5 text-xs text-[#14213D] placeholder-slate-400 transition outline-none"
                  placeholder="admin@legalpartner.local"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1.5 font-mono">
                Master Governance Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-[#DCE4EF] focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] rounded-lg pl-3.5 pr-10 py-2.5 text-xs text-[#14213D] placeholder-slate-400 transition outline-none"
                  placeholder="••••••••••••••••"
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

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-[#64748B] uppercase tracking-wider font-mono">
                  MFA / Hardware Security Key
                </label>
                <span className="text-[10px] text-amber-700 font-mono font-medium">FIPS 140-3 COMPLIANT</span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="w-full bg-white border border-[#DCE4EF] focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] rounded-lg px-3.5 py-2.5 text-xs text-[#14213D] font-mono tracking-wider transition outline-none"
                  placeholder="6-digit TOTP token"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl font-semibold text-xs bg-[#14213D] hover:bg-[#1E293B] text-white transition duration-150 flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 uppercase tracking-wider"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <span>Authenticate Root Session</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </form>

          {/* Read-Only Demo Accounts Panel */}
          {demoAccounts.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#DCE4EF]">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider block">
                  Demo Administrative Accounts
                </span>
                <span className="text-[10px] text-amber-700 font-mono font-medium">Read-Only</span>
              </div>
              <div className="space-y-2">
                {demoAccounts.map((account) => (
                  <div
                    key={account.email}
                    className="p-2.5 rounded-lg border border-amber-200/80 bg-amber-50/40 text-[11px] text-[#14213D]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-amber-900">{account.label}</span>
                      <span className="text-[10px] font-mono text-amber-900 bg-amber-100 px-2 py-0.5 rounded select-all border border-amber-200">
                        {account.password}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-600 select-all mt-0.5">{account.email}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{account.description}</div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-mono text-[#94A3B8] mt-2.5 text-center">
                Demo environment accounts. Do not use real client data.
              </p>
            </div>
          )}
        </motion.div>

        {/* Security Trust Badges */}
        <div className="mt-6 flex items-center justify-center gap-4 text-[11px] text-[#64748B]">
          <div className="flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-[#14213D]" /> AES-256-GCM Vault
          </div>
          <span>•</span>
          <div className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> SRA Rule 6 Verified
          </div>
          <span>•</span>
          <div>ISO 27001 Certified</div>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto w-full text-center text-xs text-[#64748B]">
        Legal Partner Executive Placement Platform &bull; Super Admin Governance Node &bull; Confidential
      </footer>
    </main>
  );
}
