'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient<{ message: string; devResetToken?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      if (res.success && res.data) {
        setSubmittedMsg(res.data.message);
        if (res.data.devResetToken) {
          setDevResetToken(res.data.devResetToken);
        }
      } else {
        setError(res.error?.message || 'Unable to process password reset request.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lp-editorial lp-font-sans min-h-screen bg-[var(--lp-background)] text-[var(--lp-text)] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--lp-inverse)] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Sign In
        </Link>

        <div className="lp-card p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <span className="lp-pill-tag">ACCOUNT RECOVERY</span>
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">Forgot Password</h1>
            <p className="text-xs text-[var(--lp-muted)]">
              Enter your registered email address to receive a password reset link.
            </p>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {submittedMsg ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  Reset Instructions Issued
                </p>
                <p>{submittedMsg}</p>
              </div>
              {devResetToken && (
                <div className="p-3 rounded-lg bg-[var(--lp-surface)] border border-[var(--lp-border)] text-xs space-y-2">
                  <p className="font-semibold text-[var(--lp-inverse)]">Development Reset Link:</p>
                  <Link
                    href={`/auth/reset-password?token=${encodeURIComponent(devResetToken)}`}
                    className="inline-block font-bold text-[var(--lp-accent)] underline break-all"
                  >
                    Continue to Reset Password →
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="lp-label" htmlFor="reset-email">
                  Work Email *
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@firm.com"
                  className="lp-input"
                />
              </div>
              <Button type="submit" variant="primary" loading={loading} className="w-full py-3">
                Send Reset Link
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
