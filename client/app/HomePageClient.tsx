'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { apiClient } from '@/lib/api';
import { FAQ_ITEMS } from './faq-data';

export function HomePageClient() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('lp_user');
    }
    return false;
  });
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    // Fast check: redirect authenticated users directly to their role-specific dashboard
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('lp_user');
      if (stored) {
        try {
          const user = JSON.parse(stored);
          if (user && user.role) {
            const targetRoute =
              user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN'
                ? '/admin'
                : '/workspace';
            router.replace(targetRoute);
            return;
          }
        } catch {
          localStorage.removeItem('lp_user');
        }
      }
    }

    // Verify session with server GET /auth/me for fresh token validation
    apiClient<{ user: { id: string; role: string } }>('/auth/me')
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data?.user) {
          const targetRoute =
            res.data.user.role === 'SUPER_ADMIN' || res.data.user.role === 'PLATFORM_ADMIN'
              ? '/admin'
              : '/workspace';
          router.replace(targetRoute);
        } else {
          setIsCheckingAuth(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 rounded bg-[#14213D] text-white flex items-center justify-center font-serif text-lg font-bold shadow-sm animate-pulse mb-3">
          LP
        </div>
        <p className="text-xs font-mono text-[#64748B] tracking-wider uppercase">
          Verifying credentials &amp; loading workspace...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-[#334155] font-sans antialiased flex flex-col overflow-x-hidden">
      {/* -------------------------------------------------------------------- */}
      {/* 1. TOP SUBTLE TRUST CLEARANCE BAR (Full Width)                       */}
      {/* -------------------------------------------------------------------- */}
      <header className="w-full bg-[#F1F5F9] border-b border-[#E2E8F0] py-2 px-4 sm:px-6 lg:px-12 text-[#475569] text-[11px] tracking-widest uppercase relative z-20">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#14213D] animate-pulse shrink-0" />
            <span className="text-[#14213D] font-bold">Encrypted Institutional Gateway</span>
            <span className="text-[#94A3B8]">&bull;</span>
            <span className="truncate text-[#334155] font-medium">AmLaw 100 / Magic Circle Clearinghouse</span>
          </div>
          <div className="flex items-center space-x-4 text-[11px] shrink-0">
            <span className="flex items-center text-[#334155] font-medium">
              <svg className="w-3.5 h-3.5 mr-1 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              SRA Compliant
            </span>
            <span className="flex items-center text-[#334155] font-medium">
              <svg className="w-3.5 h-3.5 mr-1 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              256-Bit Cryptographic Vault
            </span>
          </div>
        </div>
      </header>

      {/* -------------------------------------------------------------------- */}
      {/* 1.5 NAVIGATION BAR (Consistent Institutional Branding)               */}
      {/* -------------------------------------------------------------------- */}
      <nav className="w-full bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] sticky top-0 z-30 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-3 sm:py-3.5 flex items-center justify-between">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center gap-2.5 text-[#14213D] hover:opacity-90 transition group">
            <div
              role="img"
              aria-label="Legal Partner Logo"
              className="w-8 h-8 rounded bg-[#14213D] text-white flex items-center justify-center font-serif text-sm font-bold shadow-xs group-hover:bg-[#000A24] transition shrink-0"
            >
              LP
            </div>
            <div>
              <span className="font-serif text-base font-bold tracking-tight text-[#14213D] leading-none block">
                Legal Partner
              </span>
              <span className="text-[10px] font-mono text-[#64748B] block mt-0.5 leading-none">
                Lateral Placement Platform
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center space-x-7 text-xs font-medium text-[#475569]">
            <a href="#pillars" className="hover:text-[#14213D] transition">Capabilities</a>
            <a href="#workflow" className="hover:text-[#14213D] transition">Placement Workflow</a>
            <a href="#matrix" className="hover:text-[#14213D] transition">Discretion Matrix</a>
            <a href="#faq" className="hover:text-[#14213D] transition">FAQ</a>
          </div>

          {/* Action Buttons */}
          <div className="hidden sm:flex items-center space-x-3">
            <Link
              href="/auth/signup"
              className="px-3.5 py-2 border border-[#CBD5E1] hover:border-[#14213D]/40 text-[#14213D] hover:bg-[#F8FAFC] text-xs font-semibold rounded transition inline-flex items-center"
            >
              Request Access
            </Link>
            <Link
              href="/auth/login"
              className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded shadow-xs transition inline-flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-[#14213D] focus:ring-offset-2"
            >
              <span>Sign In</span>
              <span className="font-sans font-bold">&rarr;</span>
            </Link>
          </div>

          {/* Mobile Actions & Menu Toggle */}
          <div className="flex sm:hidden items-center gap-2">
            <Link
              href="/auth/login"
              className="px-3 py-1.5 bg-[#14213D] text-white text-xs font-semibold rounded transition"
            >
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="p-1.5 rounded text-[#475569] hover:text-[#14213D] hover:bg-[#F1F5F9] focus:outline-none"
            >
              {mobileMenuOpen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3 shadow-md">
            <div className="flex flex-col space-y-2.5 text-xs font-medium text-[#475569]">
              <a
                href="#pillars"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#14213D] transition"
              >
                Capabilities
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#14213D] transition"
              >
                Placement Workflow
              </a>
              <a
                href="#matrix"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#14213D] transition"
              >
                Discretion Matrix
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#14213D] transition"
              >
                FAQ
              </a>
            </div>
            <div className="pt-2 border-t border-[#E2E8F0] flex flex-col gap-2">
              <Link
                href="/auth/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2.5 border border-[#CBD5E1] text-[#14213D] text-xs font-semibold rounded hover:bg-[#F8FAFC] transition"
              >
                Request Platform Access
              </Link>
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2.5 bg-[#14213D] text-white text-xs font-semibold rounded shadow-xs hover:bg-[#000A24] transition"
              >
                Sign In to Platform &rarr;
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* -------------------------------------------------------------------- */}
      {/* 2. HERO SECTION (Zajno-Inspired Choreography & High Readability)      */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-white py-16 sm:py-20 md:py-28 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0] relative overflow-hidden">
        {/* Technology-Inspired Background Motion: Faint, Subtle & Positioned Away from Content */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0" aria-hidden="true">
          {/* Subtle Radial Ambient Lighting */}
          <div className="absolute -right-20 -top-20 w-[540px] h-[540px] bg-[#F1F5F9] rounded-full blur-3xl opacity-50" />
          <div className="absolute -left-20 -bottom-20 w-[460px] h-[460px] bg-[#F8FAFC] rounded-full blur-3xl opacity-60" />

          {/* SVG Faint Coordinate Grid & Outer Flank Transit Vectors (Strictly <= 10% opacity) */}
          <svg className="w-full h-full opacity-10" viewBox="0 0 1200 600" fill="none" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="hero-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#CBD5E1" strokeWidth="0.5" strokeDasharray="2 4" />
              </pattern>
              <linearGradient id="path-grad-1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#14213D" stopOpacity="0.05" />
                <stop offset="50%" stopColor="#14213D" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#FF6B5B" stopOpacity="0.25" />
              </linearGradient>
            </defs>

            {/* Micro Coordinate Grid */}
            <rect width="100%" height="100%" fill="url(#hero-grid)" />

            {/* Subtle Transit Curves Kept in Outer Flanks */}
            <path
              d="M 40 180 C 180 120, 260 220, 320 180"
              stroke="url(#path-grad-1)"
              strokeWidth="1"
              fill="none"
              strokeDasharray="4 4"
            />
            <path
              d="M 880 160 C 960 120, 1060 220, 1160 180"
              stroke="url(#path-grad-1)"
              strokeWidth="1"
              fill="none"
              strokeDasharray="4 4"
            />
            <path
              d="M 60 480 C 180 440, 280 500, 360 470"
              stroke="#CBD5E1"
              strokeWidth="0.75"
              fill="none"
            />
            <path
              d="M 860 480 C 960 450, 1060 510, 1150 470"
              stroke="#CBD5E1"
              strokeWidth="0.75"
              fill="none"
            />

            {/* Node Beacons: Moved Out of Center Column */}
            <g transform="translate(120, 140)">
              <circle r="2.5" fill="#14213D" />
              <text x="8" y="3" fill="#64748B" fontSize="8.5" fontFamily="monospace" letterSpacing="0.05em">
                [LON-MAYFAIR: 51.50°N]
              </text>
            </g>

            <g transform="translate(1020, 150)">
              <circle r="2.5" fill="#FF6B5B" />
              <text x="8" y="3" fill="#64748B" fontSize="8.5" fontFamily="monospace" letterSpacing="0.05em">
                [NYC-MIDTOWN: 40.75°N]
              </text>
            </g>

            <g transform="translate(140, 500)">
              <circle r="2" fill="#10B981" />
              <text x="8" y="3" fill="#64748B" fontSize="8.5" fontFamily="monospace" letterSpacing="0.05em">
                [SRA-ENCLAVE: 256-VAULT]
              </text>
            </g>
          </svg>
        </div>

        <div className="max-w-4xl mx-auto flex flex-col items-center text-center relative z-10">
          {/* Institutional Status Badge with Clear Solid Background & Strong Contrast */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
            className="inline-flex items-center space-x-2 px-4 py-1.5 bg-white border border-[#CBD5E1] rounded-full text-xs mb-6 shadow-xs relative z-10"
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse shrink-0" />
            <span className="font-semibold text-[#14213D]">Triple-Blind Executive Lateral Advisory</span>
            <span className="text-[#94A3B8] font-bold">&bull;</span>
            <span className="text-[#334155] font-medium">Q3/Q4 Cleared Mandates Active</span>
          </motion.div>

          {/* Line-by-Line Masked Headline Reveal with Strong Crisp Contrast */}
          <h1 className="font-serif text-[36px] sm:text-[46px] md:text-[56px] leading-[1.14] text-[#14213D] font-medium tracking-tight mb-5 relative z-10">
            <span className="block overflow-hidden pb-1">
              <motion.span
                className="block text-[#14213D]"
                initial={shouldReduceMotion ? false : { y: '105%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.12 }}
              >
                Confidential Legal Talent.
              </motion.span>
            </span>
            <span className="block overflow-hidden pt-0.5">
              <motion.span
                className="block italic font-normal text-[#14213D]"
                initial={shouldReduceMotion ? false : { y: '105%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.24 }}
              >
                Intelligent Placement.
              </motion.span>
            </span>
          </h1>

          {/* Proposition Text with WCAG AAA Contrast against Light Background */}
          <motion.p
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.38 }}
            className="text-[#1E293B] max-w-2xl mb-8 leading-[1.7] text-[16px] sm:text-[18px] font-normal relative z-10"
          >
            An intelligence-led platform helping law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed decision-making.
          </motion.p>

          {/* Sequential Action Controls */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.48 }}
            className="flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto relative z-10"
          >
            <Link
              href="/auth/login"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#14213D] focus:ring-offset-2 group"
            >
              <svg className="w-4 h-4 mr-2 text-white/90 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
              <span>Get Started / Sign In</span>
              <span className="ml-2 font-bold transition-transform duration-200 group-hover:translate-x-0.5">&rarr;</span>
            </Link>

            <Link
              href="/auth/signup"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#CBD5E1] hover:border-[#14213D]/40 text-xs font-semibold rounded shadow-sm transition-colors group"
            >
              <svg className="w-4 h-4 mr-2 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              <span>Request Platform Access</span>
              <span className="ml-2.5 px-2 py-0.5 bg-[#FF6B5B] rounded text-[10px] uppercase font-bold tracking-wider text-white">
                Sign Up
              </span>
            </Link>

            <a
              href="#pillars"
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-3.5 text-[#475569] hover:text-[#14213D] text-xs font-semibold transition group"
            >
              <span>Explore Capabilities</span>
              <span className="ml-1.5 transition-transform duration-200 group-hover:translate-y-0.5">&darr;</span>
            </a>
          </motion.div>

          {/* Active Ticker Strip with High Contrast and Distinct Hierarchy */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
            className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 px-4 py-2.5 bg-white border border-[#CBD5E1] rounded-md shadow-xs max-w-3xl relative z-10"
          >
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#FF6B5B]/10 text-[#C53030] border border-[#FF6B5B]/30 font-semibold font-mono text-[11px] tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B5B] animate-pulse shrink-0" />
                ACTIVE TEASER #UK-MNC-8409
              </span>
            </div>

            <div className="hidden sm:block text-[#CBD5E1] font-mono">&bull;</div>

            <span className="text-[#1E293B] font-medium text-xs text-center sm:text-left">
              Magic Circle Corporate Infrastructure Partner
            </span>

            <div className="hidden sm:block text-[#CBD5E1] font-mono">&bull;</div>

            <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#14213D] font-bold font-mono text-xs shrink-0">
              £7.2M Audited Portable Book
            </span>
          </motion.div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 3. TRUST METRICS BAR (Full Width Section with Subtle Elevation)      */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-[#F8FAFC] py-8 sm:py-10 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, margin: '-20px' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4, borderColor: '#CBD5E1' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Discretion Record</span>
              <svg className="w-4 h-4 text-[#14213D] group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="font-mono text-[28px] sm:text-[32px] leading-8 font-bold text-[#14213D]">99.4%</div>
              <div className="text-[13px] text-[#64748B] mt-1">NDA Compliance Adherence</div>
            </div>
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, margin: '-20px' }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4, borderColor: '#CBD5E1' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Book Capital Transferred</span>
              <svg className="w-4 h-4 text-[#14213D] group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
              </svg>
            </div>
            <div>
              <div className="font-mono text-[28px] sm:text-[32px] leading-8 font-bold text-[#14213D]">£420M+</div>
              <div className="text-[13px] text-[#64748B] mt-1">Aggregate Portable Billings Ported</div>
            </div>
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, margin: '-20px' }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4, borderColor: '#CBD5E1' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Network Distribution</span>
              <svg className="w-4 h-4 text-[#14213D] group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <div className="font-mono text-[28px] sm:text-[32px] leading-8 font-bold text-[#14213D]">42</div>
              <div className="text-[13px] text-[#64748B] mt-1">AmLaw 50 &amp; Magic Circle Enrolled</div>
            </div>
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, margin: '-20px' }}
            transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4, borderColor: '#CBD5E1' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Zero Spillage Guarantee</span>
              <svg className="w-4 h-4 text-[#14213D] group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="font-mono text-[28px] sm:text-[32px] leading-8 font-bold text-[#14213D]">0</div>
              <div className="text-[13px] text-[#64748B] mt-1">Identity or Conflict Spills in 7 Yrs</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 4. FOUR CORE INSTITUTIONAL PILLARS (Bento Grid with Visualizations)  */}
      {/* -------------------------------------------------------------------- */}
      <section id="pillars" className="w-full bg-white py-14 sm:py-20 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-widest text-[#64748B] font-semibold">
                Institutional Governance
              </span>
              <h2 className="font-serif text-[28px] md:text-[36px] text-[#14213D] font-medium mt-1">
                Four Pillars of Precision Placement
              </h2>
            </div>
            <p className="text-[13px] text-[#64748B] max-w-md">
              Engineered specifically for Equity Partners, Managing Partners, and Nominations &amp; Remuneration Committees.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Pillar 1: Confidential Candidate Discovery */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-40px' }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D] group-hover:scale-105 transition-transform duration-200">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 bg-white border border-[#E2E8F0] rounded text-[#475569] font-mono font-medium">
                    PIL-01
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="font-serif text-xl text-[#14213D] font-semibold mb-2">Confidential Candidate Discovery</h3>
                  <p className="text-[#334155] leading-relaxed mb-4 text-xs sm:text-[13px]">
                    Triple-blind matching protocols protect active equity partners. Code-named dossiers allow candidate credentials and matter lists to be weighed without revealing identity until mutual consent.
                  </p>

                  {/* Interactive Product Visualization: Staged Permission Locks */}
                  <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs font-mono space-y-2 group-hover:border-[#CBD5E1] transition-colors">
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                        Dossier Token #REF-7718
                      </span>
                      <span className="text-[#14213D] font-bold">Tier-1 Cleared</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <div className="p-1.5 rounded bg-[#F1F5F9] text-center border border-[#14213D]/20">
                        <div className="text-[9px] text-[#64748B] uppercase">Blind Profile</div>
                        <div className="text-[10px] text-emerald-700 font-bold">&check; UNLOCKED</div>
                      </div>
                      <div className="p-1.5 rounded bg-[#F8FAFC] text-center border border-dashed border-[#CBD5E1]">
                        <div className="text-[9px] text-[#64748B] uppercase">Bilateral NDA</div>
                        <div className="text-[10px] text-[#FF6B5B] font-bold">SEALED</div>
                      </div>
                      <div className="p-1.5 rounded bg-[#F8FAFC] text-center border border-dashed border-[#CBD5E1]">
                        <div className="text-[9px] text-[#64748B] uppercase">Identity</div>
                        <div className="text-[10px] text-[#94A3B8]">GUARDED</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#334155]">
                <span className="flex items-center">
                  <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                  Cryptographic Masking Protocol
                </span>
                <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">Zero Exposure</span>
              </div>
            </motion.div>

            {/* Pillar 2: Partner Portability Intelligence */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-40px' }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D] group-hover:scale-105 transition-transform duration-200">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 bg-white border border-[#E2E8F0] rounded text-[#475569] font-mono font-medium">
                    PIL-02
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="font-serif text-xl text-[#14213D] font-semibold mb-2">Partner Portability Intelligence</h3>
                  <p className="text-[#334155] leading-relaxed mb-4 text-xs sm:text-[13px]">
                    Evidence-based origination auditing. We dissect multi-year realization analysis, institutional client follow-rates, fee-earner team dependencies, and restrictive covenant barriers.
                  </p>

                  {/* Interactive Product Visualization: Evidentiary Audit Bars */}
                  <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs font-mono space-y-2 group-hover:border-[#CBD5E1] transition-colors">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#64748B]">Audited Origination (£5.2M)</span>
                      <span className="text-[#14213D] font-bold">78% Portable Book</span>
                    </div>
                    <div className="w-full bg-[#F1F5F9] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#14213D] h-full rounded-full w-[78%]" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-0.5">
                      <span className="text-[#64748B]">Historical Realization Rate</span>
                      <span className="text-emerald-700 font-bold">96.4% Verified</span>
                    </div>
                    <div className="w-full bg-[#F1F5F9] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-600 h-full rounded-full w-[96.4%]" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#334155]">
                <span className="flex items-center">
                  <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                  Realization Sensitivity Model
                </span>
                <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">Historical 3-Yr Audit</span>
              </div>
            </motion.div>

            {/* Pillar 3: Intelligent Law Firm Matching */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-40px' }}
              transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D] group-hover:scale-105 transition-transform duration-200">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                    </svg>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 bg-white border border-[#E2E8F0] rounded text-[#475569] font-mono font-medium">
                    PIL-03
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="font-serif text-xl text-[#14213D] font-semibold mb-2">Intelligent Law Firm Matching</h3>
                  <p className="text-[#334155] leading-relaxed mb-4 text-xs sm:text-[13px]">
                    Practice synergy indexing cross-references client pitch opportunities, lockstep or modified-merit compensation models, and structural cultural frictions before introductory meetings.
                  </p>

                  {/* Interactive Product Visualization: Synergy Lock */}
                  <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs font-mono space-y-1.5 group-hover:border-[#CBD5E1] transition-colors">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#64748B]">Practice Overlap: PE &amp; M&amp;A</span>
                      <span className="text-[#14213D] font-bold">96% Index Match</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#64748B]">Remuneration System</span>
                      <span className="text-[#14213D] font-bold">Lockstep Band 1</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-emerald-700 bg-[#F1F5F9] px-2 py-1 rounded">
                      <span>&check; Adversary Conflict Check</span>
                      <span className="font-bold">Passed</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#334155]">
                <span className="flex items-center">
                  <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                  Equity Point Calibration
                </span>
                <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">Algorithm v4.2</span>
              </div>
            </motion.div>

            {/* Pillar 4: Post-Placement Success Tracking */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-40px' }}
              transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between transition-colors group"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D] group-hover:scale-105 transition-transform duration-200">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 bg-white border border-[#E2E8F0] rounded text-[#475569] font-mono font-medium">
                    PIL-04
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="font-serif text-xl text-[#14213D] font-semibold mb-2">Post-Placement Success Tracking</h3>
                  <p className="text-[#334155] leading-relaxed mb-4 text-xs sm:text-[13px]">
                    Continuous longitudinal tracking over 12 to 36 months to verify lateral client integration, cross-selling velocity, and firm retention index against initial business plan commitments.
                  </p>

                  {/* Interactive Product Visualization: 365-Day Timeline */}
                  <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs font-mono space-y-2 group-hover:border-[#CBD5E1] transition-colors">
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>Longitudinal Milestones</span>
                      <span className="text-emerald-700 font-bold">&check; 96.8% Retention</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] pt-1">
                      <div className="p-1.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                        30d
                        <span className="block text-[8px] font-normal text-[#64748B]">Onboard</span>
                      </div>
                      <div className="p-1.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                        90d
                        <span className="block text-[8px] font-normal text-[#64748B]">First Deal</span>
                      </div>
                      <div className="p-1.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                        180d
                        <span className="block text-[8px] font-normal text-[#64748B]">Cross-Sell</span>
                      </div>
                      <div className="p-1.5 rounded bg-[#F1F5F9] border border-[#14213D] text-[#14213D] font-bold shadow-xs">
                        365d
                        <span className="block text-[8px] font-normal text-[#64748B]">Audit Pass</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#334155]">
                <span className="flex items-center">
                  <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                  36-Mo Realization Guard
                </span>
                <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">96.8% Retention</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 5. WARM EDITORIAL CANDIDATE SPOTLIGHT BRIEF (Full Width Section)     */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-[#F1F5F9] py-12 sm:py-16 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, margin: '-50px' }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="max-w-7xl mx-auto bg-white border border-[#E2E8F0] p-6 sm:p-8 md:p-10 rounded-lg shadow-sm flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="max-w-2xl">
            <div className="flex items-center space-x-2 mb-2">
              <span className="px-2.5 py-0.5 bg-[#F8FAFC] border border-[#E2E8F0] text-[#14213D] text-[11px] uppercase rounded font-bold font-mono">
                Confidential Case Brief
              </span>
              <span className="text-[#CBD5E1]">&bull;</span>
              <span className="text-[#64748B] text-xs">Lateral Partner Move &bull; Private Equity &amp; Leveraged Finance</span>
            </div>
            <p className="font-serif text-[20px] sm:text-[23px] text-[#14213D] italic font-normal leading-snug">
              &ldquo;The forensic assessment of our cross-border debt practice was sharper than any lateral recruitment dossier we have commissioned in London or New York. Not a single identity signal was compromised.&rdquo;
            </p>
            <div className="mt-4 flex items-center space-x-3 text-[#64748B] text-xs">
              <span className="font-bold text-[#14213D]">Senior Managing Partner</span>
              <span>&bull;</span>
              <span>Global Top-15 US Law Firm (London Office)</span>
            </div>
          </div>
          <div className="w-full md:w-auto flex-shrink-0 flex flex-col items-center bg-[#F8FAFC] border border-[#E2E8F0] p-6 rounded shadow-xs">
            <div className="font-mono text-[30px] font-bold text-[#14213D]">£18.4M</div>
            <div className="text-[11px] uppercase tracking-wider text-[#64748B] mt-1 font-semibold">
              Transferred Realized Book
            </div>
            <div className="mt-2 text-xs font-mono text-[#10B981] font-semibold flex items-center gap-1">
              <span>&check;</span> Verified Audit Cleared
            </div>
          </div>
        </motion.div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 6. ANIMATED LEGAL PLACEMENT WORKFLOW (Zajno-Choreographed Sequence)   */}
      {/* -------------------------------------------------------------------- */}
      <section id="workflow" className="w-full bg-white py-14 sm:py-20 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-[11px] uppercase tracking-widest text-[#64748B] font-semibold">
              Governed Placement Sequence
            </span>
            <h2 className="font-serif text-[28px] md:text-[36px] text-[#14213D] font-medium mt-1">
              End-to-End Confidential Lateral Lifecycle
            </h2>
            <p className="text-[13px] text-[#64748B] mt-2 leading-relaxed">
              A structured, non-reversible six-stage placement protocol protecting firm strategy, candidate privacy, and partner market standing.
            </p>
          </div>

          {/* SVG Animated Connector Rail (Desktop) */}
          <div className="hidden lg:block relative w-full h-8 px-6" aria-hidden="true">
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 32">
              <line x1="20" y1="16" x2="980" y2="16" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />
              <motion.line
                x1="20"
                y1="16"
                x2="980"
                y2="16"
                stroke="#14213D"
                strokeWidth="2"
                initial={shouldReduceMotion ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: false, margin: '-60px' }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
          </div>

          {/* Six Conceptual Stages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Stage 1: Mandate Creation */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-30px' }}
              transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 rounded-lg flex flex-col justify-between transition-colors group tracking-normal [font-kerning:normal]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold group-hover:scale-105 transition-transform">
                    1
                  </span>
                  <span className="text-[10px] font-mono text-[#64748B] font-semibold uppercase tracking-wider">Stage 01</span>
                </div>
                <h3 className="text-[13px] sm:text-sm text-[#14213D] font-semibold mb-1.5 tracking-normal leading-snug">
                  Mandate Creation
                </h3>
                <p className="text-xs text-[#334155] leading-relaxed tracking-normal font-normal">
                  Retaining law firm defines strategic practice needs, target billings, and lockstep parameters under encrypted brief.
                </p>
              </div>
              <div className="mt-4 pt-2.5 border-t border-[#E2E8F0] text-[10px] font-mono text-[#64748B] tracking-wide">
                Phase: Scope &amp; Target
              </div>
            </motion.div>

            {/* Stage 2: Candidate Discovery */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-30px' }}
              transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 rounded-lg flex flex-col justify-between transition-colors group tracking-normal [font-kerning:normal]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold group-hover:scale-105 transition-transform">
                    2
                  </span>
                  <span className="text-[10px] font-mono text-[#64748B] font-semibold uppercase tracking-wider">Stage 02</span>
                </div>
                <h3 className="text-[13px] sm:text-sm text-[#14213D] font-semibold mb-1.5 tracking-normal leading-snug">
                  Candidate Discovery
                </h3>
                <p className="text-xs text-[#334155] leading-relaxed tracking-normal font-normal">
                  Triple-blind algorithmic identification matches partner profiles against mandates with zero identity disclosure.
                </p>
              </div>
              <div className="mt-4 pt-2.5 border-t border-[#E2E8F0] text-[10px] font-mono text-[#64748B] tracking-wide">
                Phase: Triple-Blind Match
              </div>
            </motion.div>

            {/* Stage 3: Anonymised Evaluation */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-30px' }}
              transition={{ duration: 0.45, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 rounded-lg flex flex-col justify-between transition-colors group tracking-normal [font-kerning:normal]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold group-hover:scale-105 transition-transform">
                    3
                  </span>
                  <span className="text-[10px] font-mono text-[#64748B] font-semibold uppercase tracking-wider">Stage 03</span>
                </div>
                <h3 className="text-[13px] sm:text-sm text-[#14213D] font-semibold mb-1.5 tracking-normal leading-snug">
                  Anonymised Evaluation
                </h3>
                <p className="text-xs text-[#334155] leading-relaxed tracking-normal font-normal">
                  Hiring committees assess realization models, portability ratios, and representative matters under blind code-names.
                </p>
              </div>
              <div className="mt-4 pt-2.5 border-t border-[#E2E8F0] text-[10px] font-mono text-[#64748B] tracking-wide">
                Phase: Merit Assessment
              </div>
            </motion.div>

            {/* Stage 4: Consent & Disclosure */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-30px' }}
              transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 rounded-lg flex flex-col justify-between transition-colors group tracking-normal [font-kerning:normal]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold group-hover:scale-105 transition-transform">
                    4
                  </span>
                  <span className="text-[10px] font-mono text-[#64748B] font-semibold uppercase tracking-wider">Stage 04</span>
                </div>
                <h3 className="text-[13px] sm:text-sm text-[#14213D] font-semibold mb-1.5 tracking-normal leading-snug">
                  Consent &amp; Disclosure
                </h3>
                <p className="text-xs text-[#334155] leading-relaxed tracking-normal font-normal">
                  Mutual electronic NDA execution unseals partner identity strictly to authorized Managing Partners.
                </p>
              </div>
              <div className="mt-4 pt-2.5 border-t border-[#E2E8F0] text-[10px] font-mono text-emerald-700 font-semibold tracking-wide">
                Phase: Mutual NDA
              </div>
            </motion.div>

            {/* Stage 5: Lateral Interview */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-30px' }}
              transition={{ duration: 0.45, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#CBD5E1' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 rounded-lg flex flex-col justify-between transition-colors group tracking-normal [font-kerning:normal]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold group-hover:scale-105 transition-transform">
                    5
                  </span>
                  <span className="text-[10px] font-mono text-[#64748B] font-semibold uppercase tracking-wider">Stage 05</span>
                </div>
                <h3 className="text-[13px] sm:text-sm text-[#14213D] font-semibold mb-1.5 tracking-normal leading-snug">
                  Lateral Interview
                </h3>
                <p className="text-xs text-[#334155] leading-relaxed tracking-normal font-normal">
                  Structured multi-round meetings with Nominations Committee and Practice Group leaders with schedule encryption.
                </p>
              </div>
              <div className="mt-4 pt-2.5 border-t border-[#E2E8F0] text-[10px] font-mono text-[#64748B] tracking-wide">
                Phase: Closed Committee
              </div>
            </motion.div>

            {/* Stage 6: Placement & Clearance */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-30px' }}
              transition={{ duration: 0.45, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, borderColor: '#10B981' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 rounded-lg flex flex-col justify-between transition-colors group tracking-normal [font-kerning:normal]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#10B981] text-white flex items-center justify-center font-mono text-xs font-bold group-hover:scale-105 transition-transform">
                    6
                  </span>
                  <span className="text-[10px] font-mono text-emerald-700 font-semibold uppercase tracking-wider">Stage 06</span>
                </div>
                <h3 className="text-[13px] sm:text-sm text-[#14213D] font-semibold mb-1.5 tracking-normal leading-snug">
                  Cleared Placement
                </h3>
                <p className="text-xs text-[#334155] leading-relaxed tracking-normal font-normal">
                  Automated SRA and adverse client clearance audit, partnership vote ratification, and lateral transition onboarding.
                </p>
              </div>
              <div className="mt-4 pt-2.5 border-t border-emerald-200 text-[10px] font-mono text-emerald-700 font-semibold tracking-wide">
                Phase: SRA Cleared
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 7. COMPARISON MATRIX TABLE (Full Width Section)                      */}
      {/* -------------------------------------------------------------------- */}
      <section id="matrix" className="w-full bg-[#F8FAFC] py-14 sm:py-18 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto bg-white border border-[#E2E8F0] p-6 sm:p-8 md:p-10 rounded-lg shadow-sm">
          <div className="mb-6">
            <span className="text-[11px] uppercase tracking-widest text-[#64748B] font-semibold">
              Standard vs Platform Model
            </span>
            <h2 className="font-serif text-[26px] md:text-[32px] text-[#14213D] font-medium mt-1">
              Evidence-Based Assessment vs Generic Search
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-[13px] border-collapse">
              <thead>
                <tr className="bg-[#F1F5F9] border border-[#E2E8F0] text-[#475569]">
                  <th className="py-3.5 px-4 font-semibold text-[#14213D]">Evaluation Vector</th>
                  <th className="py-3.5 px-4 text-[#64748B] font-normal">Generic Lateral Recruiters</th>
                  <th className="py-3.5 px-4 bg-[#E2E8F0]/70 text-[#14213D] font-bold">Our Intelligence Platform</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Confidentiality Guarantee</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Informal blind emails, high leak risk to market whispers</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D]">
                    Cryptographically staged triple-blind matching
                  </td>
                </tr>
                <tr className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Book-of-Business Validation</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Self-reported estimates by partner candidate</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D]">
                    Forensic 36-month realization &amp; origination audits
                  </td>
                </tr>
                <tr className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Cross-Selling Synergy Index</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Subjective recruiter opinion and resume reviews</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D]">
                    Institutional client overlap &amp; practice synergy models
                  </td>
                </tr>
                <tr className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Post-Placement Accountability</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Disengages post-fee collection (30-90 days)</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D]">
                    12 to 36-month lateral realization monitoring
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 8. INSTITUTIONAL FAQ & KNOWLEDGE HUB (AEO & GEO Optimization)        */}
      {/* -------------------------------------------------------------------- */}
      <section id="faq" className="w-full bg-white py-14 sm:py-20 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-widest text-[#64748B] font-semibold">
                Direct Answers &bull; Knowledge Base
              </span>
              <h2 className="font-serif text-[28px] md:text-[36px] text-[#14213D] font-medium mt-1">
                Frequently Answered Questions
              </h2>
            </div>
            <p className="text-[13px] text-[#64748B] max-w-md leading-relaxed">
              Definitive guidance on lateral partner recruitment, cryptographic confidentiality, book audits, and regulatory ethics.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-lg transition-colors overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#14213D] rounded-lg"
                  >
                    <h3 className="font-serif text-base sm:text-[17px] font-semibold text-[#14213D] leading-snug">
                      {item.question}
                    </h3>
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0 text-[#14213D] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-[13.5px] text-[#334155] leading-relaxed border-t border-[#E2E8F0]/60">
                      <p>{item.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 9. GATEWAY ACCESS CALLOUT (Full Width Section with Subtle Grid)      */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-[#F8FAFC] py-14 sm:py-18 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, margin: '-50px' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-7xl mx-auto bg-[#14213D] text-white p-8 sm:p-12 md:p-14 rounded-lg shadow-md relative overflow-hidden"
        >
          {/* Subtle Technology Grid Accent in Dark Card */}
          <div className="absolute inset-0 pointer-events-none opacity-10 overflow-hidden" aria-hidden="true">
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 800 400">
              <path d="M 0 100 L 800 100 M 0 200 L 800 200 M 0 300 L 800 300" stroke="white" strokeWidth="1" strokeDasharray="4 4" />
              <path d="M 200 0 L 200 400 M 400 0 L 400 400 M 600 0 L 600 400" stroke="white" strokeWidth="1" strokeDasharray="4 4" />
            </svg>
          </div>

          <div className="max-w-2xl relative z-10">
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 bg-[#000A24] rounded font-mono text-xs uppercase text-[#E2E8F0] mb-4 border border-white/10">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B5B]" />
              <span>Restricted Clearance &bull; Level-4 Workspace</span>
            </div>
            <h2 className="font-serif text-[28px] sm:text-[34px] md:text-[38px] text-white font-medium tracking-tight mb-3">
              Institutional Invitation &amp; Clearance Gateway
            </h2>
            <p className="text-[#CBD5E1] mb-8 leading-relaxed text-[15px] sm:text-[16px]">
              Access to the lateral clearinghouse is strictly reserved for Managing Partners, Senior Partners, Practice Group Leaders, and verified AmLaw/Magic Circle Lateral Hiring Directors.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center px-6 py-3 bg-white text-[#14213D] text-xs rounded shadow-sm hover:bg-[#F1F5F9] transition-colors font-semibold group"
              >
                <svg className="w-4 h-4 mr-2 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                <span>Sign In to Platform</span>
                <span className="ml-1.5 transition-transform duration-200 group-hover:translate-x-0.5 font-bold">&rarr;</span>
              </Link>

              <Link
                href="/auth/signup"
                className="inline-flex items-center justify-center px-6 py-3 bg-white/10 text-white border border-white/20 text-xs rounded shadow-sm hover:bg-white/20 transition-colors font-medium group"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                <span>Request Platform Access</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 10. ELEGANT REGULATORY FOOTER (Full Width Section)                   */}
      {/* -------------------------------------------------------------------- */}
      <footer className="w-full bg-white py-10 px-4 sm:px-6 lg:px-12 text-[#64748B] text-xs">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-2">
              <div
                role="img"
                aria-label="Legal Partner Logo"
                className="w-6 h-6 rounded bg-[#14213D] text-white flex items-center justify-center font-serif font-bold text-xs"
              >
                LP
              </div>
              <span className="font-serif text-sm text-[#14213D] font-bold">LateralCore Intelligence</span>
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-medium">
              <span className="text-[#475569]">SRA Compliance Framework</span>
              <span className="text-[#CBD5E1]">&bull;</span>
              <span className="text-[#475569]">GDPR Article 9 Sensitive Processing</span>
              <span className="text-[#CBD5E1]">&bull;</span>
              <span className="text-[#475569]">Encrypted Vault Architecture</span>
              <span className="text-[#CBD5E1]">&bull;</span>
              <span className="text-[#475569]">Legal Bar Ethics Protocol</span>
            </div>
          </div>

          <div className="p-4 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-xs text-[#64748B] leading-relaxed flex flex-col md:flex-row justify-between gap-3">
            <p className="text-[#475569]">
              Strict Discretion Mandate: LateralCore operates under legal privilege protocols where applicable. All partner book appraisals, origination audits, and firm mandates are maintained within isolated encrypted enclaves. No data is crawled, shared with third parties, or indexed across public directories.
            </p>
            <div className="flex-shrink-0 font-mono text-[11px] text-[#14213D] font-semibold self-start md:self-center">
              ISO/IEC 27001 Certified &bull; SOC 2 Type II Audited
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
