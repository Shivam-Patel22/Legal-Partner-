'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

interface UserSession {
  id: string;
  email: string;
  role: string;
  fullName: string;
  firmId?: string;
}

const ROLE_PERMISSIONS: Record<string, { title: string; description: string; modules: string[] }> = {
  PLATFORM_ADMIN: {
    title: 'Platform Administrator',
    description: 'Full system management, user provisioning, immutable audit trail oversight, and system security.',
    modules: ['User & Role Management', 'System Health & Metrics', 'Audit Log Inspection', 'Data Retention Policies'],
  },
  RECRUITER: {
    title: 'Recruiter Workspace',
    description: 'Active lateral mandates, candidate shortlists, staged disclosure management, and partner assessment scorecards.',
    modules: ['Mandates & Briefs', 'Anonymised Candidate Search', 'Explainable Shortlisting', 'Portability Assessments', 'Interview Scheduling'],
  },
  RESEARCH_ANALYST: {
    title: 'Research Analyst',
    description: 'Market mapping, firm profile research, practice area intelligence, and structured taxonomy maintenance.',
    modules: ['Firm Profiles', 'Market Records', 'Taxonomy Management', 'Candidate Sourcing Data (No Direct Identifiers)'],
  },
  ACCOUNT_MANAGER: {
    title: 'Account Manager',
    description: 'Client relationship management, mandate health oversight, and post-placement integration reviews.',
    modules: ['Client Firm Portfolios', 'Active Mandate Pipeline', '30/90/180/365-Day Placement Check-ins', 'Retention Tracking'],
  },
  FIRM_USER: {
    title: 'Law Firm Hiring Committee Portal',
    description: 'Authorised law firm portal for reviewing anonymised candidate shortlists and approving confidential interest.',
    modules: ['Active Mandates for Your Firm', 'Anonymised Partner Shortlists', 'Decision Packs', 'Stage 2 Consent Requests'],
  },
  CANDIDATE: {
    title: 'Candidate Confidential Portal',
    description: 'Senior partner and counsel self-service portal for managing profile visibility and individual disclosure consent.',
    modules: ['My Anonymised Profile', 'Firm Visibility Settings', 'Pending Disclosure Consent Requests', 'Consent Withdrawal'],
  },
  COMPLIANCE_OFFICER: {
    title: 'Compliance & Confidentiality Office',
    description: 'Independent oversight of consent registers, data-protection requests, and immutable audit logs.',
    modules: ['Consent Register', 'NDA Status Records', 'Disclosure Audit Trail', 'Conflict Clearance Log (Read-Only)'],
  },
};

// Synthetic candidates comparison matrix for Phase 3 evaluation
const COMPARISON_FIXTURES = [
  {
    referenceId: 'LP-MUM-MA-001',
    seniority: 'Equity Partner',
    pqe: '15 Years',
    primaryPractice: 'Corporate M&A / PE',
    practiceFit: 100,
    sectorFit: 85,
    mattersCount: 4,
    completeness: 85,
    riskCount: 1,
    commercials: [
      { metric: 'Annual Portable Book', value: '₹10 Cr – ₹14 Cr', label: 'verified', source: 'Certified Practice Audit' },
      { metric: 'Origination Contribution', value: '70% Direct Origination', label: 'candidate-reported', source: 'Partner Intake Form' },
      { metric: 'Realization Rate', value: '88% Billing Realization', label: 'estimated', source: 'Peer Tier-1 Benchmark' },
    ],
    risks: [
      {
        severity: 'LOW',
        desc: '120-day partnership deed notice period with client non-solicitation covenants.',
        query: 'What client transition protocol has your current firm applied on previous lateral exits?',
      },
    ],
  },
  {
    referenceId: 'LP-DEL-BF-002',
    seniority: 'Senior Counsel',
    pqe: '11 Years',
    primaryPractice: 'Banking & Finance',
    practiceFit: 90,
    sectorFit: 75,
    mattersCount: 3,
    completeness: 60,
    riskCount: 2,
    commercials: [
      { metric: 'Annual Portable Book', value: '₹5 Cr – ₹7 Cr', label: 'candidate-reported', source: 'Intake Questionnaire' },
      { metric: 'Origination Contribution', value: '50% Institutional Referral', label: 'unverified', source: 'Preliminary Phone Screen' },
    ],
    risks: [
      {
        severity: 'MEDIUM',
        desc: 'Origination claims rely predominantly on institutional client referrals rather than independent book.',
        query: 'Will key banking panel relationships transfer independently without current lead partner?',
      },
      {
        severity: 'LOW',
        desc: '90-day standard notice period.',
        query: 'Can notice period buyout or garden leave acceleration be negotiated?',
      },
    ],
  },
];

export default function WorkspacePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'decision-packs' | 'comparison'>('overview');
  const [selectedCandidate, setSelectedCandidate] = useState<string>('LP-MUM-MA-001');
  const [notes, setNotes] = useState<string[]>(['Candidate LP-MUM-MA-001 meets high-conviction threshold for Apex Corporate practice.']);
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await apiClient<{ user: UserSession }>('/auth/me');
        if (res.success && res.data?.user) {
          setUser(res.data.user);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to local storage for synthetic session
      }

      const stored = localStorage.getItem('lp_user');
      if (stored) {
        try {
          setUser(JSON.parse(stored));
          setLoading(false);
          return;
        } catch {
          // parse error
        }
      }

      // Unauthenticated -> redirect to login
      router.push('/auth/login?redirect=/workspace');
    }

    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('lp_user');
    localStorage.removeItem('lp_token');
    router.push('/');
    router.refresh();
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setNotes((prev) => [...prev, `${newNote.trim()} (${user?.fullName || 'Committee Member'})`]);
    setNewNote('');
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-100">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-400">Verifying session credentials...</p>
        </div>
      </main>
    );
  }

  if (!user) return null;

  const roleInfo = ROLE_PERMISSIONS[user.role] || {
    title: user.role,
    description: 'Standard authorized platform access.',
    modules: ['Workspace Modules'],
  };

  const candidateDetail = COMPARISON_FIXTURES.find((c) => c.referenceId === selectedCandidate) || COMPARISON_FIXTURES[0];

  const getEvidenceBadge = (label: string) => {
    switch (label) {
      case 'verified':
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40';
      case 'firm-reported':
        return 'bg-blue-950/80 text-blue-300 border-blue-500/40';
      case 'candidate-reported':
        return 'bg-amber-950/80 text-amber-300 border-amber-500/40';
      case 'estimated':
        return 'bg-purple-950/80 text-purple-300 border-purple-500/40';
      default:
        return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        {/* Top Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-slate-800 gap-4">
          <div>
            <div className="flex items-center gap-3">
              <Link href="/" className="text-xs font-semibold text-amber-400 uppercase tracking-wider hover:text-amber-300">
                Legal Partner
              </Link>
              <span className="text-slate-600">&bull;</span>
              <span className="text-xs text-slate-400 font-medium">Stage 3 Hiring Decision Workspace</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
              {roleInfo.title}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-200">{user.fullName}</div>
              <div className="text-xs text-slate-400 font-mono">{user.email}</div>
            </div>
            <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-md border border-amber-500/40 bg-amber-950/40 text-amber-300">
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              className="px-3.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-slate-800 mt-6 pb-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === 'overview'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Role Overview
          </button>
          <button
            onClick={() => setActiveTab('comparison')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === 'comparison'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Candidate Fit Matrix (FR-5.3)
          </button>
          <button
            onClick={() => setActiveTab('decision-packs')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === 'decision-packs'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Hiring Decision Pack (FR-5.5)
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8 mt-6">
            <div className="rounded-xl border border-slate-800 bg-slate-800/30 p-6">
              <h2 className="text-base font-semibold text-slate-200 mb-1">Role Scope & Authorization</h2>
              <p className="text-sm text-slate-400">{roleInfo.description}</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Permitted Workspace Modules
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {roleInfo.modules.map((mod, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-800 bg-slate-800/40 p-5 hover:border-slate-700 transition"
                  >
                    <div className="text-amber-400 text-xs font-bold font-mono mb-2">0{idx + 1}</div>
                    <h4 className="text-sm font-semibold text-slate-200 mb-1">{mod}</h4>
                    <p className="text-xs text-slate-400">Authorized for {user.role} scope.</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CANDIDATE COMPARISON MATRIX (FR-5.3) */}
        {activeTab === 'comparison' && (
          <div className="space-y-6 mt-6">
            <div className="rounded-xl border border-slate-800 bg-slate-800/30 p-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                    Mandate Reference: LP-MND-MUM-2026-01
                  </div>
                  <h2 className="text-lg font-bold text-white mt-1">
                    Lateral Partner — Corporate M&A & Private Equity (Mumbai)
                  </h2>
                </div>
                <div className="px-3 py-1 rounded-md border border-slate-700 bg-slate-800 text-xs font-mono text-slate-300">
                  Target: Equity Partner &bull; 12+ yrs PQE
                </div>
              </div>
            </div>

            {/* Comparison Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-800/20">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-800/50 text-slate-400 uppercase font-semibold">
                    <th className="p-4">Candidate Ref</th>
                    <th className="p-4">Seniority & PQE</th>
                    <th className="p-4">Practice Fit</th>
                    <th className="p-4">Sector Fit</th>
                    <th className="p-4">Representative Matters</th>
                    <th className="p-4">Evidence Completeness</th>
                    <th className="p-4">Risk Flags</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {COMPARISON_FIXTURES.map((cand) => (
                    <tr key={cand.referenceId} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-mono font-bold text-amber-300">{cand.referenceId}</td>
                      <td className="p-4 text-slate-200">
                        <div>{cand.seniority}</div>
                        <div className="text-slate-400 text-[11px]">{cand.pqe}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-emerald-400">{cand.practiceFit}%</div>
                        <div className="text-slate-400 text-[11px]">{cand.primaryPractice}</div>
                      </td>
                      <td className="p-4 text-slate-200 font-semibold">{cand.sectorFit}%</td>
                      <td className="p-4 text-slate-300 font-mono">{cand.mattersCount} Verified Deals</td>
                      <td className="p-4">
                        <div className="w-24 bg-slate-700 h-2 rounded-full overflow-hidden mb-1">
                          <div className="bg-amber-400 h-full" style={{ width: `${cand.completeness}%` }} />
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">{cand.completeness}% Score</span>
                      </td>
                      <td className="p-4">
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold border border-amber-500/30 bg-amber-950/40 text-amber-300">
                          {cand.riskCount} Diligence Queries
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedCandidate(cand.referenceId);
                            setActiveTab('decision-packs');
                          }}
                          className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition"
                        >
                          View Decision Pack
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: HIRING DECISION PACK & BRIEF (FR-5.1, FR-5.2, FR-5.4, FR-5.5) */}
        {activeTab === 'decision-packs' && (
          <div className="space-y-6 mt-6">
            {/* Watermark Banner */}
            <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-2 text-center text-xs font-mono text-amber-400">
              CONFIDENTIAL &bull; HIRING COMMITTEE USE ONLY &bull; APEX LEGAL ADVISORY &bull; ID: EX-DASH-9042
            </div>

            <div className="flex justify-between items-center">
              <div>
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Active Executive File</span>
                <h2 className="text-xl font-bold text-white mt-0.5">
                  Decision Pack: {candidateDetail.referenceId} ({candidateDetail.seniority})
                </h2>
              </div>
              <div className="flex gap-2">
                {COMPARISON_FIXTURES.map((c) => (
                  <button
                    key={c.referenceId}
                    onClick={() => setSelectedCandidate(c.referenceId)}
                    className={`px-3 py-1 rounded-md text-xs font-mono transition ${
                      selectedCandidate === c.referenceId
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'border border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {c.referenceId}
                  </button>
                ))}
              </div>
            </div>

            {/* Commercial Indicators with Evidence Labels (FR-5.2) */}
            <div className="rounded-xl border border-slate-800 bg-slate-800/30 p-6">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Structured Commercial Indicators (FR-5.2 &bull; Strict Evidence Labeling)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {candidateDetail.commercials.map((comm, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs text-slate-400">{comm.metric}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded border uppercase font-semibold font-mono ${getEvidenceBadge(
                          comm.label
                        )}`}
                      >
                        {comm.label}
                      </span>
                    </div>
                    <div className="text-lg font-bold text-white mb-1">{comm.value}</div>
                    <div className="text-[11px] text-slate-500">Source: {comm.source}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Risk & Evidence-Gap Flags (FR-5.4) */}
            <div className="rounded-xl border border-slate-800 bg-slate-800/30 p-6">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Risk Flags & Recommended Committee Due-Diligence Questions (FR-5.4)
              </h3>
              <div className="space-y-3">
                {candidateDetail.risks.map((risk, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-950/60 border border-amber-500/40 text-amber-300">
                        {risk.severity} Severity
                      </span>
                      <span className="text-xs text-slate-300 font-semibold">{risk.desc}</span>
                    </div>
                    <div className="bg-slate-950/80 rounded p-3 border border-slate-800/80 text-xs text-amber-200/90 font-mono">
                      &rarr; Recommended Diligence Query: &ldquo;{risk.query}&rdquo;
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Committee Deliberation Notes (FR-5.5) */}
            <div className="rounded-xl border border-slate-800 bg-slate-800/30 p-6">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Hiring Committee Deliberation Notes (FR-5.5)
              </h3>
              <div className="space-y-2 mb-4">
                {notes.map((n, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-slate-800 bg-slate-900 text-xs text-slate-300">
                    &bull; {n}
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record formal hiring committee observation or clearance condition..."
                  className="flex-1 px-4 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition"
                >
                  Add Note
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Footer info */}
        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>Stage 3: Decision Pack &bull; ISO 27001 Staged Confidentiality</div>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-slate-400 transition">
              Home
            </Link>
            <Link href="/auth/login" className="hover:text-slate-400 transition">
              Switch Account
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
