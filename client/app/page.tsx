'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'motion/react';

export default function HomePage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    // Check local session
    const stored = localStorage.getItem('lp_user');
    if (stored) {
      try {
        const user = JSON.parse(stored);
        if (user && user.id) {
          setIsAuthenticated(true);
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const handleAccessWorkspace = () => {
    if (isAuthenticated) {
      router.push('/workspace');
    } else {
      router.push('/auth/login?redirect=/workspace');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-[#334155] font-sans antialiased flex flex-col overflow-x-hidden">
      {/* -------------------------------------------------------------------- */}
      {/* 1. TOP SUBTLE TRUST CLEARANCE BAR (Full Width)                       */}
      {/* -------------------------------------------------------------------- */}
      <header className="w-full bg-[#F1F5F9] border-b border-[#E2E8F0] py-2.5 px-4 sm:px-6 lg:px-12 text-[#64748B] text-[11px] tracking-widest uppercase">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#14213D] animate-pulse shrink-0" />
            <span className="text-[#14213D] font-semibold">Encrypted Institutional Gateway</span>
            <span className="text-[#94A3B8]">&bull;</span>
            <span className="truncate">AmLaw 100 / Magic Circle Clearinghouse</span>
          </div>
          <div className="flex items-center space-x-4 text-[11px] shrink-0">
            <span className="flex items-center text-[#475569]">
              <svg className="w-3.5 h-3.5 mr-1 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              SRA Compliant
            </span>
            <span className="flex items-center text-[#475569]">
              <svg className="w-3.5 h-3.5 mr-1 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              256-Bit Cryptographic Vault
            </span>
          </div>
        </div>
      </header>

      {/* -------------------------------------------------------------------- */}
      {/* 2. HERO SECTION (With Refined Motion Entrance)                       */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-white py-16 sm:py-20 md:py-24 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0] relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-[#F1F5F9] rounded-full blur-3xl pointer-events-none -mr-20 -mt-20 opacity-60" />
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-full text-[#334155] text-xs mb-6 shadow-sm"
          >
            <svg className="w-3.5 h-3.5 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <span className="font-medium">Triple-Blind Executive Lateral Advisory</span>
            <span className="text-[#CBD5E1]">&bull;</span>
            <span className="text-[#14213D] font-semibold">Q3/Q4 Cleared Mandates Active</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08, ease: 'easeOut' }}
            className="font-serif text-[34px] sm:text-[42px] md:text-[50px] leading-tight text-[#14213D] font-medium tracking-tight mb-5"
          >
            Confidential Legal Talent. <span className="italic font-normal">Intelligent Placement.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14, ease: 'easeOut' }}
            className="text-[#334155] max-w-2xl mb-8 leading-relaxed text-[15px] sm:text-[17px]"
          >
            An intelligence-led platform helping law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed decision-making.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2, ease: 'easeOut' }}
            className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto"
          >
            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.15 }}
              onClick={handleAccessWorkspace}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#14213D] focus:ring-offset-2"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              <span>Access Workspace (Invite Only)</span>
              <span className="ml-2.5 px-2 py-0.5 bg-[#FF6B5B] rounded text-[10px] uppercase font-bold tracking-wider text-white">
                Restricted
              </span>
            </motion.button>

            <motion.a
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.15 }}
              href="#pillars"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#E2E8F0] text-xs font-semibold rounded shadow-sm transition-colors"
            >
              <svg className="w-4 h-4 mr-2 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>Explore Placement Capabilities</span>
            </motion.a>
          </motion.div>

          {/* Active Ticker Strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.28 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-2 md:space-x-3 px-4 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded font-mono text-xs text-[#475569] shadow-sm max-w-2xl"
          >
            <span className="w-2 h-2 rounded-full bg-[#FF6B5B] animate-pulse" />
            <span className="uppercase text-[#14213D] font-semibold">Active Teaser #UK-MNC-8409</span>
            <span className="text-[#CBD5E1]">|</span>
            <span>Magic Circle Corporate Infrastructure Partner</span>
            <span className="text-[#CBD5E1]">|</span>
            <span className="font-semibold text-[#14213D]">£7.2M Audited Portable Book</span>
          </motion.div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 3. TRUST METRICS BAR (Full Width Section with Subtle Elevation)      */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-[#F8FAFC] py-8 sm:py-10 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Discretion Record</span>
              <svg className="w-4 h-4 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="font-mono text-[28px] sm:text-[32px] leading-8 font-bold text-[#14213D]">99.4%</div>
              <div className="text-[13px] text-[#64748B] mt-1">NDA Compliance Adherence</div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -3 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Book Capital Transferred</span>
              <svg className="w-4 h-4 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
              </svg>
            </div>
            <div>
              <div className="font-mono text-[28px] sm:text-[32px] leading-8 font-bold text-[#14213D]">£420M+</div>
              <div className="text-[13px] text-[#64748B] mt-1">Aggregate Portable Billings Ported</div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -3 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Network Distribution</span>
              <svg className="w-4 h-4 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <div className="font-mono text-[28px] sm:text-[32px] leading-8 font-bold text-[#14213D]">42</div>
              <div className="text-[13px] text-[#64748B] mt-1">AmLaw 50 &amp; Magic Circle Enrolled</div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -3 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white border border-[#E2E8F0] p-5 sm:p-6 rounded-lg shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold">Zero Spillage Guarantee</span>
              <svg className="w-4 h-4 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      {/* 4. FOUR CORE INSTITUTIONAL PILLARS (Bento Grid Section)              */}
      {/* -------------------------------------------------------------------- */}
      <section id="pillars" className="w-full bg-white py-14 sm:py-18 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-widest text-[#64748B] font-semibold">
                Institutional Governance
              </span>
              <h2 className="font-serif text-[28px] md:text-[34px] text-[#14213D] font-medium mt-1">
                Four Pillars of Precision Placement
              </h2>
            </div>
            <p className="text-[13px] text-[#64748B] max-w-md">
              Engineered specifically for Equity Partners, Managing Partners, and Nominations &amp; Remuneration Committees.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            {/* Pillar 1 */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D]">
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
                <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs text-[#334155] flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                    Cryptographic Masking
                  </span>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">Tier-1 Cleared</span>
                </div>
              </div>
            </motion.div>

            {/* Pillar 2 */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D]">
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
                <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs text-[#334155] flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                    Realization Sensitivity Model
                  </span>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">Historical 3-Yr Audit</span>
                </div>
              </div>
            </motion.div>

            {/* Pillar 3 */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D]">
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
                <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs text-[#334155] flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                    Equity Point Calibration
                  </span>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">Algorithm v4.2</span>
                </div>
              </div>
            </motion.div>

            {/* Pillar 4 */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-7 rounded-lg shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded bg-white border border-[#E2E8F0] flex items-center justify-center text-[#14213D]">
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
                <div className="p-3 bg-white border border-[#E2E8F0] rounded text-xs text-[#334155] flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#14213D] mr-2" />
                    36-Mo Realization Guard
                  </span>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-[#14213D]">96.8% Retention</span>
                </div>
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
          viewport={{ once: true, margin: '-50px' }}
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
      {/* 6. STAGED DISCLOSURE & GOVERNANCE WORKFLOW (Full Width Section)      */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-white py-14 sm:py-18 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <span className="text-[11px] uppercase tracking-widest text-[#64748B] font-semibold">
              Governance Architecture
            </span>
            <h2 className="font-serif text-[28px] md:text-[34px] text-[#14213D] font-medium mt-1">
              Staged Disclosure &amp; Conflict Workflow
            </h2>
            <p className="text-[13px] text-[#64748B] mt-1">
              A graduated, non-reversible information release protocol protecting firm strategy and partner market standing.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Step 1 */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold">
                    1
                  </span>
                  <span className="text-[11px] font-mono text-[#64748B] font-bold uppercase">Step 01</span>
                </div>
                <h4 className="text-sm text-[#14213D] font-bold mb-1">Blind Teaser</h4>
                <p className="text-xs text-[#334155] leading-relaxed">
                  Practice profile, sector specialism, anonymized tier rating, and high-level billings band. No firm or individual identifiers.
                </p>
              </div>
              <div className="mt-5 pt-2.5 border-t border-[#E2E8F0] text-[11px] font-mono text-[#64748B]">
                Risk Level: Zero Exposure
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold">
                    2
                  </span>
                  <span className="text-[11px] font-mono text-[#64748B] font-bold uppercase">Step 02</span>
                </div>
                <h4 className="text-sm text-[#14213D] font-bold mb-1">Mutual NDA &amp; Metrics</h4>
                <p className="text-xs text-[#334155] leading-relaxed">
                  Digitally sealed bilateral NDAs executed. Unlocks client sector clusters, average deal size, realization rates, and practice margins.
                </p>
              </div>
              <div className="mt-5 pt-2.5 border-t border-[#E2E8F0] text-[11px] font-mono text-[#64748B]">
                Risk Level: Controlled Legal NDA
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold">
                    3
                  </span>
                  <span className="text-[11px] font-mono text-[#64748B] font-bold uppercase">Step 03</span>
                </div>
                <h4 className="text-sm text-[#14213D] font-bold mb-1">Full Portability Dossier</h4>
                <p className="text-xs text-[#334155] leading-relaxed">
                  Identity unmasked to Nominations Committee. Comprehensive matter lists, client portability declarations, and associate followers.
                </p>
              </div>
              <div className="mt-5 pt-2.5 border-t border-[#E2E8F0] text-[11px] font-mono text-[#64748B]">
                Risk Level: Closed Committee Only
              </div>
            </div>

            {/* Step 4 */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center font-mono text-xs font-bold">
                    4
                  </span>
                  <span className="text-[11px] font-mono text-[#64748B] font-bold uppercase">Step 04</span>
                </div>
                <h4 className="text-sm text-[#14213D] font-bold mb-1">Conflict Clearance</h4>
                <p className="text-xs text-[#334155] leading-relaxed">
                  Strict programmatic conflict check against firm adverse client databases without exposing broader firm commercial secrets.
                </p>
              </div>
              <div className="mt-5 pt-2.5 border-t border-[#E2E8F0] text-[11px] font-mono text-[#64748B]">
                Risk Level: Final Partnership Vote
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 7. COMPARISON MATRIX TABLE (Full Width Section)                      */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-[#F8FAFC] py-14 sm:py-18 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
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
                <tr>
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Confidentiality Guarantee</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Informal blind emails, high leak risk to market whispers</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D] flex items-center gap-1.5">
                    <span className="text-emerald-600">&check;</span> Cryptographically staged triple-blind matching
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Book-of-Business Validation</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Self-reported estimates by partner candidate</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D]">
                    <span className="text-emerald-600 mr-1.5">&check;</span>Forensic 36-month realization &amp; origination audits
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Cross-Selling Synergy Index</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Subjective recruiter opinion and resume reviews</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D]">
                    <span className="text-emerald-600 mr-1.5">&check;</span>Institutional client overlap &amp; practice synergy models
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-medium text-[#14213D]">Post-Placement Accountability</td>
                  <td className="py-3.5 px-4 text-[#64748B]">Disengages post-fee collection (30-90 days)</td>
                  <td className="py-3.5 px-4 bg-[#F8FAFC] font-semibold text-[#14213D]">
                    <span className="text-emerald-600 mr-1.5">&check;</span>12 to 36-month lateral realization monitoring
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 8. GATEWAY ACCESS CALLOUT (Full Width Section)                       */}
      {/* -------------------------------------------------------------------- */}
      <section className="w-full bg-[#F8FAFC] py-14 sm:py-18 px-4 sm:px-6 lg:px-12 border-b border-[#E2E8F0]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="max-w-7xl mx-auto bg-[#14213D] text-white p-8 sm:p-12 md:p-14 rounded-lg shadow-md relative overflow-hidden"
        >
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
              <motion.button
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.15 }}
                onClick={handleAccessWorkspace}
                className="inline-flex items-center justify-center px-6 py-3 bg-white text-[#14213D] text-xs rounded shadow-sm hover:bg-[#F1F5F9] transition-colors font-semibold"
              >
                <svg className="w-4 h-4 mr-2 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <span>Request Clearance / Submit Mandate</span>
              </motion.button>

              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center px-6 py-3 bg-white/10 text-white border border-white/20 text-xs rounded shadow-sm hover:bg-white/20 transition-colors font-medium"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>Verify Existing Credentials</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 9. ELEGANT REGULATORY FOOTER (Full Width Section)                    */}
      {/* -------------------------------------------------------------------- */}
      <footer className="w-full bg-white py-10 px-4 sm:px-6 lg:px-12 text-[#64748B] text-xs">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded bg-[#14213D] text-white flex items-center justify-center font-serif font-bold text-xs">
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
