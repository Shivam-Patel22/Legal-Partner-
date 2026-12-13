'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { AUTH_CONTENT } from '@/content/auth';

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot field
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters long.');
      return;
    }
    if (!position) {
      setError('Please select your platform position.');
      return;
    }
    if (phone.replace(/[\s-]/g, '').length < 10) {
      setError('Please provide a valid contact number (at least 10 digits).');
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

    setLoading(true);

    try {
      const res = await apiClient<{ message: string }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          position,
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          password,
          website,
        }),
      });

      if (!res.success) {
        setError(res.error?.message || 'Failed to submit access request. Please verify details.');
        setLoading(false);
        return;
      }

      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="lp-editorial min-h-screen flex flex-col justify-between p-[16px] sm:p-[24px] antialiased">
      <header className="max-w-[1200px] mx-auto w-full flex justify-between items-center py-[8px] border-b border-[var(--lp-border)]">
        <Link href="/" className="lp-link lp-focus text-[16px] font-bold rounded-[3px]">
          {AUTH_CONTENT.brandName}
        </Link>
        <Link href="/" className="lp-link lp-focus text-[14px] font-bold rounded-[3px]">
          &larr; Home
        </Link>
      </header>

      <div className="w-full max-w-[540px] mx-auto my-[32px]">
        <div className="lp-card rounded-[22px] p-[24px] sm:p-[32px] flex flex-col gap-[24px]">
          <div className="flex flex-col gap-[8px]">
            <div>
              <span className="lp-badge">{AUTH_CONTENT.signup.badge}</span>
            </div>
            <h1 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
              {AUTH_CONTENT.signup.title}
            </h1>
            <p className="text-[15px] leading-[1.65] text-[var(--lp-text)]">
              {AUTH_CONTENT.signup.subtitle}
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

          {submitted ? (
            <div className="flex flex-col gap-[16px]">
              <div className="flex items-center gap-[10px] text-[var(--lp-accent)]">
                <CheckCircle2 className="w-[24px] h-[24px] shrink-0" aria-hidden="true" />
                <h2 className="lp-font-serif font-normal text-[36px] leading-[1.0] text-[var(--lp-inverse)]">
                  {AUTH_CONTENT.signup.pendingScreen.title}
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[var(--lp-text)]">
                {AUTH_CONTENT.signup.pendingScreen.summary}
              </p>

              <div className="bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-[3px] p-[16px] flex flex-col gap-[8px]">
                <h3 className="text-[14px] font-bold text-[var(--lp-inverse)]">
                  {AUTH_CONTENT.signup.pendingScreen.nextStepsTitle}
                </h3>
                <ul className="flex flex-col gap-[6px] text-[14px] text-[var(--lp-text)] list-disc pl-[18px]">
                  {AUTH_CONTENT.signup.pendingScreen.nextSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>

              <p className="text-[14px] text-[var(--lp-text)]">
                {AUTH_CONTENT.signup.pendingScreen.contactPrompt}{' '}
                <Link href={AUTH_CONTENT.signup.pendingScreen.contactHref} className="lp-link lp-focus font-bold underline">
                  {AUTH_CONTENT.signup.pendingScreen.contactLinkLabel}
                </Link>
              </p>

              <div>
                <Link href="/auth/login" className="lp-btn-primary lp-focus">
                  {AUTH_CONTENT.signup.pendingScreen.backToLoginLabel}
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
              <div className="flex flex-col gap-[6px]">
                <label htmlFor="signup-name" className="lp-label">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  name="fullName"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jane Doe"
                  className="lp-input"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <label htmlFor="signup-position" className="lp-label">
                  Position
                </label>
                <select
                  id="signup-position"
                  name="position"
                  required
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="lp-input"
                >
                  <option value="">Select your platform role...</option>
                  <option value="Recruiter">Recruiter</option>
                  <option value="Senior Consultant">Senior Consultant</option>
                  <option value="Consultant">Consultant</option>
                  <option value="Research Analyst">Research Analyst</option>
                  <option value="Account Manager">Account Manager</option>
                  <option value="Firm Hiring Committee Member">Firm Hiring Committee Member</option>
                  <option value="Candidate">Candidate</option>
                  <option value="Compliance and Ethics Officer">Compliance and Ethics Officer</option>
                </select>
              </div>

              <div className="flex flex-col gap-[6px]">
                <label htmlFor="signup-phone" className="lp-label">
                  Phone Number
                </label>
                <input
                  id="signup-phone"
                  type="tel"
                  name="phone"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+44 7911 123456"
                  className="lp-input"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <label htmlFor="signup-email" className="lp-label">
                  Work Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@firm.com"
                  className="lp-input"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <div className="flex justify-between items-center">
                  <label htmlFor="signup-password" className="lp-label">
                    Password
                  </label>
                  <span className="text-[12px] font-semibold text-[var(--lp-muted)]">Min. 10 chars</span>
                </div>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="lp-input pr-[40px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="lp-focus absolute right-[10px] top-1/2 -translate-y-1/2 text-[var(--lp-muted)] hover:text-[var(--lp-inverse)] p-[4px] rounded-[3px]"
                  >
                    {showPassword ? <EyeOff className="w-[16px] h-[16px]" /> : <Eye className="w-[16px] h-[16px]" />}
                  </button>
                </div>
                <p className="text-[12px] text-[var(--lp-muted)] leading-[1.5]">
                  Must be at least 10 characters long, containing lowercase, uppercase, a digit, and a special character.
                </p>
              </div>

              <div style={{ display: 'none' }} aria-hidden="true">
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <p className="text-[12px] text-[var(--lp-muted)] leading-[1.5]">
                {AUTH_CONTENT.signup.legalNotePrefix}{' '}
                <Link href="/privacy" className="lp-link lp-focus font-bold underline">
                  {AUTH_CONTENT.signup.privacyLabel}
                </Link>{' '}
                and{' '}
                <Link href="/terms" className="lp-link lp-focus font-bold underline">
                  {AUTH_CONTENT.signup.termsLabel}
                </Link>
                .
              </p>

              <button
                type="submit"
                disabled={loading}
                className="lp-btn-primary lp-focus w-full py-[10px] disabled:opacity-60"
              >
                {loading ? AUTH_CONTENT.signup.submittingLabel : AUTH_CONTENT.signup.submitLabel}
              </button>

              <div className="text-center">
                <Link href="/auth/login" className="lp-link lp-focus text-[14px] font-bold rounded-[3px]">
                  Already have an account? Sign in
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      <footer className="max-w-[1200px] mx-auto w-full text-center text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)] py-[12px] border-t border-[var(--lp-border)]">
        {AUTH_CONTENT.brandName} &bull; Encrypted and access-controlled
      </footer>
    </main>
  );
}
