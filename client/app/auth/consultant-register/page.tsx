'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, FileCheck2, Loader2, Upload } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { PasswordStrengthChecklist } from '@/components/ui/PasswordStrengthChecklist';

const MAX_DOC_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

function ConsultantRegisterContent() {
  const router = useRouter();
  const errorRef = useRef<HTMLDivElement | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [expertise, setExpertise] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [bio, setBio] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [docFile, setDocFile] = useState<{
    fileName: string;
    mimeType: string;
    contentBase64: string;
    sizeBytes: number;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpChallenge, setOtpChallenge] = useState<{ challengeId: string; maskedEmail: string } | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [error]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Unsupported file format. Please upload PDF, PNG, JPG, DOC, or DOCX.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_DOC_BYTES) {
      setError('Document must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setDocFile({
        fileName: file.name,
        mimeType: file.type,
        contentBase64: base64,
        sizeBytes: file.size,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 8 || phone.trim().length > 20) {
      setError('Phone number must be between 8 and 20 characters.');
      return;
    }
    if (!expertise.trim()) {
      setError('Please enter at least one area of expertise (comma-separated).');
      return;
    }
    const yrs = Number(yearsOfExperience);
    if (!Number.isFinite(yrs) || yrs < 0 || yrs > 80) {
      setError('Years of experience must be between 0 and 80.');
      return;
    }
    const rate = Number(hourlyRate);
    if (!Number.isFinite(rate) || rate < 100) {
      setError('Hourly rate must be at least INR 100.');
      return;
    }
    if (bio.trim().length < 20) {
      setError('Bio must be at least 20 characters.');
      return;
    }
    if (password.length < 10) {
      setError('Password must be at least 10 characters long.');
      return;
    }
    if (
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      setError('Password must contain lowercase, uppercase, a number, and a special character.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!docFile) {
      setError('Please upload your ID / qualification document.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient<{
        otpRequired?: boolean;
        challengeId?: string;
        maskedEmail?: string;
        resendCooldownSeconds?: number;
        user?: { id: string; email: string; role: string; fullName: string };
        token?: string;
      }>('/consultants/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: trimmedEmail,
          phone: phone.trim(),
          password,
          expertise: expertise.trim(),
          yearsOfExperience: yrs,
          bio: bio.trim(),
          hourlyRate: rate,
          document: {
            fileName: docFile.fileName,
            mimeType: docFile.mimeType,
            contentBase64: docFile.contentBase64,
          },
        }),
      });

      if (!res.success) {
        setError(res.error?.message || 'Unable to submit consultant application.');
        return;
      }

      if (res.data?.otpRequired && res.data.challengeId) {
        setOtpChallenge({
          challengeId: res.data.challengeId,
          maskedEmail: res.data.maskedEmail || trimmedEmail,
        });
        setOtpDigits(['', '', '', '', '', '']);
        setResendCooldown(res.data.resendCooldownSeconds ?? 60);
        setTimeout(() => otpRefs.current[0]?.focus(), 50);
        return;
      }

      if (res.data?.user) {
        localStorage.setItem('lp_user', JSON.stringify(res.data.user));
      }
      if (res.data?.token) {
        localStorage.setItem('lp_token', res.data.token);
      }
      router.push('/consultant/status');
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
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
        setError(res.error?.message || 'Verification failed.');
        return;
      }
      if (res.data?.user) localStorage.setItem('lp_user', JSON.stringify(res.data.user));
      if (res.data?.token) localStorage.setItem('lp_token', res.data.token);
      router.push('/consultant/status');
    } catch {
      setError('Unable to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (loading || !otpChallenge || resendCooldown > 0) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient<{ resendCooldownSeconds?: number }>('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ challengeId: otpChallenge.challengeId }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Unable to resend code.');
        return;
      }
      setOtpDigits(['', '', '', '', '', '']);
      setResendCooldown(res.data?.resendCooldownSeconds ?? 60);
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
        <Link href="/auth/login?portal=consultant" className="lp-link lp-focus text-[14px] font-bold rounded-[3px]">
          Consultant Sign In &rarr;
        </Link>
      </header>

      <div className="w-full max-w-[680px] mx-auto my-[32px]">
        <div className="lp-card rounded-[22px] p-[24px] sm:p-[32px] flex flex-col gap-[20px]">
          <div className="flex flex-col gap-[8px]">
            <div>
              <span className="lp-badge">Consultant Application</span>
            </div>
            <h1 className="lp-font-serif font-normal text-[34px] md:text-[48px] leading-[1.05] tracking-[-0.02em] text-[var(--lp-inverse)]">
              Register as a Legal Consultant
            </h1>
            <p className="text-[15px] leading-[1.6] text-[var(--lp-text)]">
              Submit your credentials and hourly consultation rate. Applications are reviewed by platform administrators before your profile goes live.
            </p>
          </div>

          {error && (
            <div
              ref={errorRef}
              role="alert"
              className="p-[12px] rounded-[3px] border border-[var(--lp-primary-highlight)] bg-[var(--lp-background)] text-[var(--lp-primary-highlight)] text-[14px] font-bold"
            >
              {error}
            </div>
          )}

          {otpChallenge ? (
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-[18px]">
              <p className="text-[14px] text-[var(--lp-text)]">
                Enter the 6-digit verification code sent to <strong>{otpChallenge.maskedEmail}</strong> to complete your application.
              </p>
              <div className="grid grid-cols-6 gap-2 sm:gap-3">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '');
                      const next = [...otpDigits];
                      next[idx] = clean;
                      setOtpDigits(next);
                      if (clean && idx < 5) otpRefs.current[idx + 1]?.focus();
                    }}
                    className="lp-input h-12 text-center text-lg font-bold px-0"
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="lp-btn-primary lp-focus w-full py-[10px] disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify & View Application Status'}
              </button>
              <button
                type="button"
                disabled={loading || resendCooldown > 0}
                onClick={handleResendOtp}
                className="lp-link text-[13px] font-semibold text-left disabled:opacity-50"
              >
                {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend verification code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[16px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-name" className="lp-label">Full Name *</label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Adv. Priya Sharma"
                    className="lp-input"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-email" className="lp-label">Email Address *</label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya@counsel.in"
                    className="lp-input"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-phone" className="lp-label">Phone Number *</label>
                  <input
                    id="c-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="lp-input"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-exp" className="lp-label">Years of Experience *</label>
                  <input
                    id="c-exp"
                    type="number"
                    min={0}
                    max={80}
                    required
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(e.target.value)}
                    placeholder="8"
                    className="lp-input"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-expertise" className="lp-label">Expertise (comma-separated) *</label>
                  <input
                    id="c-expertise"
                    type="text"
                    required
                    value={expertise}
                    onChange={(e) => setExpertise(e.target.value)}
                    placeholder="Corporate Law, M&A, IP"
                    className="lp-input"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-rate" className="lp-label">Hourly Rate (INR) *</label>
                  <input
                    id="c-rate"
                    type="number"
                    min={100}
                    step={50}
                    required
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    placeholder="3000"
                    className="lp-input"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-[6px]">
                <label htmlFor="c-bio" className="lp-label">Professional Bio *</label>
                <textarea
                  id="c-bio"
                  rows={3}
                  required
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Describe your legal practice, notable matters, and consultation focus (min 20 characters)..."
                  className="lp-input"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <label htmlFor="c-doc" className="lp-label">ID / Qualification Document (Private, Max 2 MB) *</label>
                <label
                  htmlFor="c-doc"
                  className="cursor-pointer rounded-[6px] border border-dashed border-[var(--lp-border)] bg-[var(--lp-background)] p-[14px] flex items-center justify-between gap-3 hover:border-[var(--lp-inverse)] transition-colors"
                >
                  <div className="flex items-center gap-2.5 text-[13px] text-[var(--lp-text)]">
                    {docFile ? (
                      <FileCheck2 className="w-4 h-4 text-[var(--lp-accent)] shrink-0" />
                    ) : (
                      <Upload className="w-4 h-4 text-[var(--lp-muted)] shrink-0" />
                    )}
                    <span>
                      {docFile
                        ? `${docFile.fileName} (${Math.round(docFile.sizeBytes / 1024)} KB)`
                        : 'Upload Bar Council ID, degree, or government ID (PDF, PNG, JPG, DOC, DOCX)'}
                    </span>
                  </div>
                  <span className="text-[12px] font-bold text-[var(--lp-inverse)] shrink-0">Choose File</span>
                </label>
                <input
                  id="c-doc"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-pwd" className="lp-label">Password *</label>
                  <div className="relative">
                    <input
                      id="c-pwd"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onFocus={() => setPasswordFocused(true)}
                      onChange={(e) => setPassword(e.target.value)}
                      className="lp-input pr-[40px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-[10px] top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordFocused && <PasswordStrengthChecklist password={password} />}
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label htmlFor="c-cpwd" className="lp-label">Confirm Password *</label>
                  <div className="relative">
                    <input
                      id="c-cpwd"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="lp-input pr-[40px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-[10px] top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="lp-btn-primary lp-focus w-full py-[10px] gap-2 disabled:opacity-60 inline-flex items-center justify-center"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Submitting Application...' : 'Submit Consultant Application'}
              </button>
            </form>
          )}
        </div>
      </div>

      <footer className="max-w-[1200px] mx-auto w-full text-center text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)] py-[12px] border-t border-[var(--lp-border)]">
        Private verification documents &bull; Admin-reviewed consultant onboarding
      </footer>
    </main>
  );
}

export default function ConsultantRegisterPage() {
  return (
    <Suspense
      fallback={
        <main className="lp-editorial min-h-screen flex items-center justify-center text-[var(--lp-muted)]">
          Loading consultant registration...
        </main>
      }
    >
      <ConsultantRegisterContent />
    </Suspense>
  );
}
