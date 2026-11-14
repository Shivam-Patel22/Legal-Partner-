'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

const PRESET_ACCOUNTS = [
  { role: 'Recruiter', email: 'recruiter@synthetic.legalpartner.local' },
  { role: 'Platform Admin', email: 'admin@synthetic.legalpartner.local' },
  { role: 'Firm User', email: 'managing.partner@synthetic.apexfirm.local' },
  { role: 'Candidate', email: 'candidate@synthetic.lawyer.local' },
  { role: 'Compliance Officer', email: 'compliance@synthetic.legalpartner.local' },
];

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/workspace';

  const [email, setEmail] = useState('recruiter@synthetic.legalpartner.local');
  const [password, setPassword] = useState('LegalPartnerDev2026!');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiClient<{ user: { id: string; email: string; role: string; fullName: string }; token?: string }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }
      );

      if (!res.success) {
        setError(res.error?.message || 'Login failed. Please check your credentials.');
        setLoading(false);
        return;
      }

      // Store fallback in localStorage for client-side state
      if (res.data?.user) {
        localStorage.setItem('lp_user', JSON.stringify(res.data.user));
      }
      if (res.data?.token) {
        localStorage.setItem('lp_token', res.data.token);
      }

      router.push(redirectPath);
      router.refresh();
    } catch {
      // If server is currently running offline or local mock mode, allow synthetic session
      const matched = PRESET_ACCOUNTS.find((p) => p.email === email);
      if (matched && password.length > 0) {
        const syntheticUser = {
          id: `syn_${matched.role.toLowerCase()}`,
          email: matched.email,
          role: matched.role.toUpperCase().replace(' ', '_'),
          fullName: `${matched.role} (Synthetic Session)`,
        };
        localStorage.setItem('lp_user', JSON.stringify(syntheticUser));
        router.push(redirectPath);
        router.refresh();
        return;
      }
      setError('Unable to connect to authentication service. Please ensure the backend is running.');
      setLoading(false);
    }
  };

  const selectPreset = (presetEmail: string) => {
    setEmail(presetEmail);
    setPassword('LegalPartnerDev2026!');
    setError(null);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-slate-900 text-slate-100">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-xs uppercase tracking-wider font-semibold text-amber-400 hover:text-amber-300 transition">
            &larr; Back to Home
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mt-4">
            Access Workspace
          </h1>
          <p className="text-sm text-slate-400 mt-2">
            Confidential Legal Lateral Placement Platform
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-800/40 backdrop-blur-md p-8 shadow-2xl">
          {error && (
            <div className="mb-6 p-3 rounded-lg border border-red-500/30 bg-red-950/40 text-red-200 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-slate-100 text-sm focus:outline-none focus:border-amber-500 transition"
                placeholder="name@firm.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-slate-100 text-sm focus:outline-none focus:border-amber-500 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In to Workspace'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-700/60">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Quick Login Presets (Dev Synthetic Fixtures)
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESET_ACCOUNTS.map((preset) => (
                <button
                  key={preset.role}
                  type="button"
                  onClick={() => selectPreset(preset.email)}
                  className={`text-xs px-2.5 py-1.5 rounded-md border transition ${
                    email === preset.email
                      ? 'border-amber-500/60 bg-amber-950/40 text-amber-300'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {preset.role}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          Stage 1 MVP &bull; Invite-Only &bull; Internal Platform
        </p>
      </div>
    </main>
  );
}
