'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { apiClient } from '@/lib/api';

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

    // Client-side quick checks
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
              Request Platform Access
            </div>
            <h1 className="font-serif text-2xl md:text-3xl font-medium text-[#14213D] tracking-tight">
              Create Your Account Request
            </h1>
            <p className="text-xs text-[#64748B] mt-2">
              An administrator reviews every request before access is granted.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded border border-[#FF6B5B]/30 bg-[#FF6B5B]/10 text-[#FF6B5B] text-xs font-medium">
              {error}
            </div>
          )}

          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-xl font-medium text-[#14213D]">
                Request Submitted
              </h2>
              <p className="text-xs text-[#64748B] max-w-md mx-auto leading-relaxed">
                Request submitted. You will be able to sign in after an administrator approves your request.
              </p>
              <div className="pt-4">
                <Link
                  href="/auth/login"
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold uppercase tracking-wider transition shadow-sm"
                >
                  Back to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 1. Full Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5 font-mono">
                  Full Name
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full px-3.5 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-xs focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
                />
              </div>

              {/* 2. Position */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5 font-mono">
                  Position
                </label>
                <select
                  name="position"
                  required
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-xs focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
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

              {/* 3. Mobile Number */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5 font-mono">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+44 7911 123456"
                  className="w-full px-3.5 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-xs focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
                />
              </div>

              {/* 4. Work Email */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5 font-mono">
                  Work Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="counsel@firm.com"
                  className="w-full px-3.5 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-xs focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
                />
              </div>

              {/* 5. Password */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] font-mono">
                    Password
                  </label>
                  <span className="text-[11px] text-[#64748B]">Min. 10 chars</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded border border-[#E2E8F0] bg-white text-[#14213D] text-xs focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#14213D] transition p-0.5 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-[#64748B] mt-1.5 font-sans leading-relaxed">
                  Must be at least 10 characters long, containing lowercase, uppercase, a digit, and a special character.
                </p>
              </div>

              {/* Honeypot field - invisible to humans */}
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

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.985 }}
                className="w-full py-3 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold tracking-wide uppercase transition shadow-sm flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
              >
                <span>{loading ? 'Submitting Request...' : 'Request Access'}</span>
                <span className="text-[#FF6B5B]">&rarr;</span>
              </motion.button>

              <div className="mt-4 text-center">
                <Link
                  href="/auth/login"
                  className="text-xs text-[#64748B] hover:text-[#14213D] transition"
                >
                  Already have an account?{' '}
                  <span className="font-semibold text-[#14213D] underline">Sign in</span>
                </Link>
              </div>
            </form>
          )}
        </motion.div>
      </div>

      <footer className="text-center text-xs text-[#64748B] max-w-xl mx-auto font-mono">
        Strict ISO 27001 Access Control &bull; TLS 1.3 &bull; Staged Candidate Disclosure
      </footer>
    </main>
  );
}
