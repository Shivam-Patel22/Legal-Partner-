'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface PresetAccount {
  id: string;
  role: string;
  email: string;
  desc: string;
  isAdmin?: boolean;
}

const CANONICAL_PRESET_ACCOUNTS: PresetAccount[] = [
  { id: 'role_platform_admin', role: 'Platform Admin', email: 'admin@synthetic.legalpartner.local', desc: 'Institutional provisioning & system governance', isAdmin: true },
  { id: 'role_recruiter', role: 'Recruiter', email: 'recruiter@synthetic.legalpartner.local', desc: 'Personal pipeline, assigned candidates, interviews & placements' },
  { id: 'role_senior_consultant', role: 'Senior Consultant', email: 'senior.consultant@synthetic.legalpartner.local', desc: 'Portfolio oversight, team workloads & approval center' },
  { id: 'role_consultant', role: 'Consultant', email: 'consultant@synthetic.legalpartner.local', desc: 'Personal productivity, daily tasks & candidate reviews' },
  { id: 'role_firm', role: 'Firm Hiring Committee', email: 'managing.partner@synthetic.apexfirm.local', desc: 'Apex Legal Managing Partner portal' },
  { id: 'role_candidate', role: 'Candidate Confidential Portal', email: 'candidate@synthetic.lawyer.local', desc: 'Senior M&A Partner self-service visibility & consent' },
  { id: 'role_compliance', role: 'Compliance Officer', email: 'compliance@synthetic.legalpartner.local', desc: 'Independent consent register & immutable audit log audit' },
  { id: 'role_analyst', role: 'Research Analyst', email: 'analyst@synthetic.legalpartner.local', desc: 'Market mapping & practice taxonomy maintenance' },
  { id: 'role_account_manager', role: 'Account Manager', email: 'account.manager@synthetic.legalpartner.local', desc: 'Firm relationship health & 365-day placement reviews' },
];

// Deduplicate at the data-processing layer by stable identifier to ensure exactly one admin option
const PRESET_ACCOUNTS: PresetAccount[] = Array.from(
  new Map(CANONICAL_PRESET_ACCOUNTS.map((p) => [p.id, p])).values()
);

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/workspace';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const trimmedEmail = email.trim().toLowerCase();
      const isSynthetic =
        trimmedEmail.includes('@synthetic.') ||
        trimmedEmail.endsWith('.local') ||
        trimmedEmail.endsWith('@legalpartner.com');
      const effectivePassword = password || (isSynthetic ? 'LegalPartnerDev2026!' : password);

      const res = await apiClient<{ user: { id: string; email: string; role: string; fullName: string }; token?: string }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email: trimmedEmail, password: effectivePassword }),
        }
      );

      if (!res.success) {
        setError(res.error?.message || 'Authentication failed. Please verify credentials.');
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
      setError(err instanceof Error ? err.message : 'Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  };

  const selectPreset = (presetEmail: string) => {
    setEmail(presetEmail);
    setPassword('LegalPartnerDev2026!');
    setError(null);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#334155] flex flex-col justify-between p-6 md:p-12 font-sans antialiased">
      <header className="max-w-5xl mx-auto w-full flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2.5 text-[#14213D] hover:opacity-90 transition">
          <div className="w-8 h-8 rounded bg-[#14213D] text-white flex items-center justify-center font-serif text-lg font-bold">
            LP
          </div>
          <div>
            <span className="font-serif text-base font-semibold tracking-tight text-[#14213D]">Legal Partner</span>
            <span className="text-[10px] font-mono text-[#64748B] block leading-none">Internal Platform</span>
          </div>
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
            <div className="inline-block px-2.5 py-1 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[10px] font-mono uppercase tracking-wider text-[#14213D] font-semibold mb-3">
              Institutional Single Sign-On
            </div>
            <h1 className="font-serif text-2xl md:text-3xl font-medium text-[#14213D] tracking-tight">
              Sign In to Your Workspace
            </h1>
            <p className="text-xs text-[#64748B] mt-2">
              Enter your credentials to access role-governed placement intelligence.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded border border-[#FF6B5B]/30 bg-[#FF6B5B]/10 text-[#FF6B5B] text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5 font-mono">
                Work Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                placeholder="counsel@firm.com"
                className="w-full px-3.5 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-xs focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] font-mono">
                  Password
                </label>
                <span className="text-[11px] text-[#64748B]">Confidential Access</span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-xs focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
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
              <span>{loading ? 'Authenticating Session...' : 'Authenticate & Enter Workspace'}</span>
              <span className="text-[#FF6B5B]">&rarr;</span>
            </motion.button>
          </form>

          {/* Quick Role Switcher Fixtures */}
          <div className="mt-8 pt-6 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[#64748B]">
                1-Click Role Presets (Synthetic Evaluator Mode)
              </span>
              <span className="text-[10px] text-[#F4A261] font-mono font-bold">7 Platform Roles</span>
            </div>
            <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
              {PRESET_ACCOUNTS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.email)}
                  className={`text-left p-2.5 rounded-lg border transition flex items-center justify-between ${
                    email === preset.email
                      ? preset.isAdmin
                        ? 'border-amber-500 bg-amber-50 text-amber-950 font-semibold'
                        : 'border-[#14213D] bg-[#F1F5F9] text-[#14213D] font-semibold'
                      : preset.isAdmin
                      ? 'border-amber-200/80 bg-amber-50/40 text-amber-900 hover:border-amber-400'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1] hover:text-[#14213D]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-medium ${preset.isAdmin ? 'text-amber-950 font-semibold' : 'text-[#14213D]'}`}>
                        {preset.role}
                      </span>
                      {preset.isAdmin && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-200/80 text-amber-900 font-bold uppercase">
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#64748B]">{preset.desc}</div>
                  </div>
                  <span className="text-[10px] font-mono text-[#64748B] shrink-0 ml-2">
                    {email === preset.email ? 'SELECTED' : 'SELECT'}
                  </span>
                </button>
              ))}
            </div>
          </div>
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
