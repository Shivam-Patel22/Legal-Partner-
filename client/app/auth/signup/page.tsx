'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Building2, User } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { trackBackendFunnelStep, trackEvent } from '@/lib/analytics';
import { Button } from '@/components/ui/Button';
import { PasswordStrengthChecklist } from '@/components/ui/PasswordStrengthChecklist';

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get('role') === 'PROVIDER' ? 'PROVIDER' : 'CUSTOMER';
  const redirectPath = searchParams.get('redirect') || '/workspace';

  const [role, setRole] = useState<'CUSTOMER' | 'PROVIDER'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const startedTrackedRef = useRef(false);

  useEffect(() => {
    trackBackendFunnelStep('REG_VISITED', { path: '/auth/signup', roleTarget: role });
  }, [role]);

  const markStarted = () => {
    if (startedTrackedRef.current) return;
    startedTrackedRef.current = true;
    trackEvent('sign_up_started', { roleTarget: role });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccessMsg(null);
    markStarted();
    trackBackendFunnelStep('REG_SUBMITTED', { path: '/auth/signup', roleTarget: role });

    const trimmedEmail = email.trim().toLowerCase();
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (role === 'PROVIDER' && companyName.trim().length < 2) {
      setError('Please enter your law firm or legal company name.');
      return;
    }
    if (password.length < 10) {
      setError('Password must be at least 10 characters long.');
      return;
    }
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      setError('Password must contain lowercase, uppercase, a number, and a special character.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient<{
        user: { id: string; email: string; role: string; fullName: string; companyId?: string };
        token?: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          role,
          fullName: fullName.trim(),
          companyName: role === 'PROVIDER' ? companyName.trim() : undefined,
          location: location.trim() || undefined,
          phone: phone.trim() || undefined,
          email: trimmedEmail,
          password,
        }),
      });

      if (!res.success || !res.data?.user) {
        setError(res.error?.message || 'Registration failed. Please check your details.');
        return;
      }

      localStorage.setItem('lp_user', JSON.stringify(res.data.user));
      if (res.data.token) {
        localStorage.setItem('lp_token', res.data.token);
      }
      trackEvent(role === 'PROVIDER' ? 'service_provider_registered' : 'sign_up_completed', {
        roleTarget: role,
      });
      setSuccessMsg('Account created successfully! Redirecting...');
      router.push(redirectPath);
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="lp-editorial min-h-screen flex flex-col justify-between p-4 sm:p-6 antialiased">
      <header className="max-w-[1200px] mx-auto w-full flex justify-between items-center py-2 border-b border-[var(--lp-border)]">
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
        <Link href="/" className="lp-link lp-focus text-sm font-bold rounded">
          &larr; Home
        </Link>
      </header>

      <div className="w-full max-w-[540px] mx-auto my-8">
        <div className="lp-card rounded-[22px] p-6 sm:p-8 flex flex-col gap-6">
          <div className="space-y-2">
            <span className="lp-badge">Create Account</span>
            <h1 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)]">
              Join Legal Partner
            </h1>
            <p className="text-sm text-[var(--lp-text)]">
              Register as a customer to book legal services, or as a legal service provider to publish your firm&apos;s offerings.
            </p>
          </div>

          {/* Account Type Toggle */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('CUSTOMER')}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                role === 'CUSTOMER'
                  ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)] border-[var(--lp-inverse)] shadow-[3px_3px_0_var(--lp-primary-highlight)]'
                  : 'bg-[var(--lp-background)] text-[var(--lp-inverse)] border-[var(--lp-border)]'
              }`}
            >
              <User className="w-4 h-4 mb-1.5" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-wider">Customer / Client</p>
              <p className="text-[11px] opacity-80 mt-0.5">Discover & book services</p>
            </button>

            <button
              type="button"
              onClick={() => setRole('PROVIDER')}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                role === 'PROVIDER'
                  ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)] border-[var(--lp-inverse)] shadow-[3px_3px_0_var(--lp-primary-highlight)]'
                  : 'bg-[var(--lp-background)] text-[var(--lp-inverse)] border-[var(--lp-border)]'
              }`}
            >
              <Building2 className="w-4 h-4 mb-1.5" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-wider">Service Provider</p>
              <p className="text-[11px] opacity-80 mt-0.5">Publish & deliver services</p>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-[var(--lp-primary-highlight)] bg-[var(--lp-background)] text-xs font-semibold text-[var(--lp-primary-highlight)]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label className="lp-label" htmlFor="fullName">
                Full Name *
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="lp-input"
              />
            </div>

            {role === 'PROVIDER' && (
              <div className="space-y-1.5">
                <label className="lp-label" htmlFor="companyName">
                  Law Firm / Legal Company Name *
                </label>
                <input
                  id="companyName"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Legal Advisory LLP"
                  className="lp-input"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="lp-label" htmlFor="phone">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="lp-input"
                />
              </div>
              <div className="space-y-1.5">
                <label className="lp-label" htmlFor="location">
                  City / Location
                </label>
                <input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Mumbai, Delhi, London..."
                  className="lp-input"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="lp-label" htmlFor="email">
                Work Email *
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="lp-input"
              />
            </div>

            <div className="space-y-1.5">
              <label className="lp-label" htmlFor="password">
                Password *
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onFocus={() => setPasswordFocused(true)}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 10 chars, upper, lower, digit & symbol"
                  className="lp-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="space-y-1.5">
                <label className="lp-label" htmlFor="confirmPassword">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onFocus={() => setPasswordFocused(true)}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="lp-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((p) => !p)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <PasswordStrengthChecklist
                password={password}
                confirmPassword={confirmPassword}
                visible={passwordFocused || password.length > 0 || confirmPassword.length > 0}
                minLength={10}
              />
            </div>

            {successMsg && (
              <div role="status" className="p-3 rounded-lg border border-[var(--lp-accent)] bg-[var(--lp-background)] text-[var(--lp-inverse)] text-xs font-bold mb-2">
                {successMsg}
              </div>
            )}
            <Button type="submit" variant="primary" loading={loading} disabled={loading} className="w-full py-3">
              {role === 'PROVIDER' ? 'Create Provider Account' : 'Create Customer Account'}
            </Button>
          </form>

          <p className="text-center text-xs text-[var(--lp-text)]">
            Already have an account?{' '}
            <Link href="/auth/login" className="font-bold text-[var(--lp-inverse)] underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>

      <footer className="max-w-[1200px] mx-auto w-full py-3 text-center text-xs text-[var(--lp-muted)] border-t border-[var(--lp-border)]">
        Legal Partner — Legal Services Marketplace
      </footer>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="lp-editorial min-h-screen p-8 text-sm">Loading...</div>}>
      <SignupContent />
    </Suspense>
  );
}
