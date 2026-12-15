'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PasswordStrengthChecklist, evaluatePassword } from '@/components/ui/PasswordStrengthChecklist';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token.trim()) {
      setError('Password reset token is required.');
      return;
    }
    const evalResult = evaluatePassword(newPassword, 10);
    if (!evalResult.allMet || evalResult.isCommonWeak) {
      setError('Please satisfy all password requirements and avoid common patterns.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: token.trim(),
          newPassword,
          confirmPassword,
        }),
      });
      if (res.success) {
        setSuccessMsg(res.data?.message || 'Password reset successfully.');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setError(res.error?.message || 'Unable to reset password.');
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
            <span className="lp-pill-tag">PASSWORD RESET</span>
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">Create New Password</h1>
            <p className="text-xs text-[var(--lp-muted)]">
              Choose a strong password that satisfies all security requirements.
            </p>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {successMsg ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  Password Updated
                </p>
                <p>{successMsg}</p>
              </div>
              <Link href="/auth/login" className="block">
                <Button variant="primary" className="w-full py-3">
                  Sign In with New Password
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!initialToken && (
                <div className="space-y-1.5">
                  <label className="lp-label" htmlFor="reset-token">
                    Reset Token *
                  </label>
                  <input
                    id="reset-token"
                    type="text"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste your reset token"
                    className="lp-input font-mono text-xs"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="lp-label" htmlFor="new-password">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNew ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onFocus={() => setPasswordFocused(true)}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 10 chars, upper, lower, digit & symbol"
                    className="lp-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="lp-label" htmlFor="confirm-new-password">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    id="confirm-new-password"
                    type={showConfirm ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onFocus={() => setPasswordFocused(true)}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="lp-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <PasswordStrengthChecklist
                  password={newPassword}
                  confirmPassword={confirmPassword}
                  visible={passwordFocused || newPassword.length > 0 || confirmPassword.length > 0}
                  minLength={10}
                />
              </div>

              <Button type="submit" variant="primary" loading={loading} className="w-full py-3">
                Reset Password
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="lp-editorial min-h-screen p-8 text-sm">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
