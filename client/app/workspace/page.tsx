'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

type PlatformRole =
  | 'PLATFORM_ADMIN'
  | 'RECRUITER'
  | 'RESEARCH_ANALYST'
  | 'ACCOUNT_MANAGER'
  | 'FIRM_USER'
  | 'CANDIDATE'
  | 'COMPLIANCE_OFFICER';

interface UserSession {
  id: string;
  email: string;
  role: PlatformRole;
  fullName: string;
  firmId?: string;
  firmName?: string;
}

type WorkspaceView =
  | 'overview'
  | 'firms'
  | 'candidates'
  | 'candidate-profile'
  | 'mandates'
  | 'matching'
  | 'interviews'
  | 'consent-nda'
  | 'conflicts'
  | 'portability'
  | 'analytics'
  | 'messages'
  | 'audit-logs'
  | 'settings';

/* -------------------------------------------------------------------------- */
/*                             ROLE SCOPING RULES                             */
/* -------------------------------------------------------------------------- */

const ROLE_DEFINITIONS: Record<
  PlatformRole,
  {
    name: string;
    badge: string;
    description: string;
    permittedViews: WorkspaceView[];
  }
> = {
  PLATFORM_ADMIN: {
    name: 'Platform Administrator',
    badge: 'Super Admin',
    description: 'System governance, user provisioning, role assignments, immutable audit trail oversight.',
    permittedViews: [
      'overview',
      'firms',
      'candidates',
      'candidate-profile',
      'mandates',
      'matching',
      'interviews',
      'consent-nda',
      'conflicts',
      'portability',
      'analytics',
      'messages',
      'audit-logs',
      'settings',
    ],
  },
  RECRUITER: {
    name: 'Executive Recruiter',
    badge: 'Senior Consultant',
    description: 'Active lateral mandates, candidate shortlists, staged disclosure consent, portability assessments.',
    permittedViews: [
      'overview',
      'candidates',
      'candidate-profile',
      'mandates',
      'matching',
      'interviews',
      'consent-nda',
      'portability',
      'messages',
      'audit-logs',
    ],
  },
  RESEARCH_ANALYST: {
    name: 'Research Analyst',
    badge: 'Market Intelligence',
    description: 'Market mapping, firm profiles, practice intelligence, structured legal taxonomy curation.',
    permittedViews: [
      'overview',
      'firms',
      'candidates',
      'candidate-profile',
      'mandates',
      'analytics',
    ],
  },
  ACCOUNT_MANAGER: {
    name: 'Client Account Manager',
    badge: 'Partner Relations',
    description: 'Law-firm client accounts, active mandate health, post-placement integration milestones.',
    permittedViews: [
      'overview',
      'firms',
      'mandates',
      'interviews',
      'analytics',
      'messages',
    ],
  },
  FIRM_USER: {
    name: 'Hiring Committee Member',
    badge: 'Tier-1 Law Firm Portal',
    description: 'Authorised review of anonymised candidate shortlists, stage-2 consent requests, committee notes.',
    permittedViews: [
      'overview',
      'mandates',
      'candidate-profile',
      'matching',
      'interviews',
      'conflicts',
      'portability',
      'messages',
    ],
  },
  CANDIDATE: {
    name: 'Lateral Partner Candidate',
    badge: 'Confidential Portal',
    description: 'Candidate self-service: anonymised profile review, firm visibility controls, disclosure authorizations.',
    permittedViews: [
      'overview',
      'candidate-profile',
      'consent-nda',
      'portability',
      'messages',
    ],
  },
  COMPLIANCE_OFFICER: {
    name: 'Compliance & Ethics Officer',
    badge: 'SRA & Bar Compliance',
    description: 'Independent oversight of consent registers, bilateral NDAs, conflict checks, and audit logs.',
    permittedViews: [
      'overview',
      'consent-nda',
      'conflicts',
      'audit-logs',
      'settings',
    ],
  },
};

/* -------------------------------------------------------------------------- */
/*                               FIXTURE DATA                                 */
/* -------------------------------------------------------------------------- */

const FIXTURE_FIRMS = [
  {
    id: 'FIRM-001',
    name: 'Apex Chambers Legal LLP',
    tier: 'Tier 1 Corporate',
    headquarters: 'Mumbai, BKC',
    partnerCount: 42,
    compensationModel: 'Modified Lockstep (70/30)',
    keyPractices: ['Corporate M&A', 'Private Equity', 'Capital Markets'],
    activeMandatesCount: 3,
  },
  {
    id: 'FIRM-002',
    name: 'Shardul Sterling & Partners',
    tier: 'Tier 1 Full-Service',
    headquarters: 'New Delhi / Gurugram',
    partnerCount: 68,
    compensationModel: 'Pure Meritocracy (Origination Weighted)',
    keyPractices: ['Banking & Finance', 'Dispute Resolution', 'Insolvency & Bankruptcy'],
    activeMandatesCount: 2,
  },
  {
    id: 'FIRM-003',
    name: 'Trilegal Horizon Advisors',
    tier: 'Tier 2 Emerging Growth',
    headquarters: 'Bengaluru / Whitefield',
    partnerCount: 28,
    compensationModel: 'Balanced Lockstep with Retention Pool',
    keyPractices: ['Technology & FinTech', 'Venture Capital', 'IP & Data Protection'],
    activeMandatesCount: 1,
  },
];

const FIXTURE_CANDIDATES = [
  {
    id: 'cand-001',
    refCode: 'LP-MUM-MA-001',
    seniority: 'Equity Partner',
    pqe: '15 Years',
    primaryPractice: 'Corporate M&A / Private Equity',
    secondaryPractice: 'Cross-Border Joint Ventures',
    sectors: ['Technology', 'Financial Services', 'Infrastructure'],
    targetLocation: 'Mumbai (BKC / Nariman Point)',
    portableBookRange: '₹12 Cr – ₹16 Cr',
    portabilityEvidence: 'verified' as const,
    mobilityStatus: 'Actively Exploring (60-day notice)',
    stage: 'Stage 2: Consent Requested',
    matchScore: 94,
    verifiedMatters: [
      {
        title: 'Advising Global Sovereign Wealth Fund on $350M Buyout of Indian Cloud SaaS Provider',
        year: '2025',
        value: '$350,000,000',
        nature: 'Cross-border buy-side control transaction involving antitrust clearance.',
      },
      {
        title: 'Represented Domestic Conglomerate in $120M Strategic Divestment to European Acquirer',
        year: '2024',
        value: '$120,000,000',
        nature: 'Multi-jurisdictional asset carve-out with SEBI regulatory approvals.',
      },
      {
        title: 'Structured $75M Series C Growth Equity Round in FinTech Infrastructure Unicorn',
        year: '2024',
        value: '$75,000,000',
        nature: 'Lead investor counsel with custom liquidation preference and governance covenants.',
      },
    ],
    portabilityMetrics: [
      { dimension: 'Direct Portable Origination', score: 92, evidence: 'verified', notes: 'Certified fee audit records for 3 consecutive fiscal years' },
      { dimension: 'Institutional Client Portability', score: 88, evidence: 'verified', notes: 'Lead relationship partner on 4 key corporate accounts' },
      { dimension: 'Non-Compete Covenants & Enforceability', score: 78, evidence: 'candidate-reported', notes: '120-day notice with non-solicitation clause subject to Indian Contract Act Sec 27' },
      { dimension: 'Billing Realization Rate', score: 90, evidence: 'verified', notes: 'Audited 91% collected realization across top 10 clients' },
      { dimension: 'Core Associate Following', score: 85, evidence: 'estimated', notes: 'Potential 2 Senior Associates and 1 Counsel team transition' },
      { dimension: 'Panel Portability Confidence', score: 82, evidence: 'candidate-reported', notes: 'Direct panel invitation expected within 90 days of lateral move' },
      { dimension: 'Client Revenue Concentration', score: 74, evidence: 'verified', notes: 'Top 3 clients account for 54% of annual origination' },
      { dimension: 'Dispute / Ethics Clearances', score: 98, evidence: 'verified', notes: 'Clean Bar Council certificate; zero recorded professional misconduct claims' },
      { dimension: 'Cross-Border Referral Flow', score: 80, evidence: 'estimated', notes: 'Strong London & Singapore UK-firm referral relationships' },
      { dimension: 'Cultural & Practice Integration Fit', score: 89, evidence: 'firm-reported', notes: 'Peer evaluation matches Tier-1 collegiate partnership ethos' },
    ],
  },
  {
    id: 'cand-002',
    refCode: 'LP-DEL-BF-002',
    seniority: 'Salaried Partner',
    pqe: '12 Years',
    primaryPractice: 'Banking & Structured Finance',
    secondaryPractice: 'Project Finance & Restructuring',
    sectors: ['Renewable Energy', 'Banking & NBFCs', 'Power'],
    targetLocation: 'New Delhi / NCR',
    portableBookRange: '₹6 Cr – ₹8 Cr',
    portabilityEvidence: 'candidate-reported' as const,
    mobilityStatus: 'Discreetly Receptive',
    stage: 'Stage 1: Anonymised Discovery',
    matchScore: 86,
    verifiedMatters: [
      {
        title: 'Lead Lender Counsel on ₹2,400 Cr Hybrid Solar-Wind Project Financing',
        year: '2025',
        value: '₹2,400 Cr',
        nature: 'Consortium of 4 nationalised banks and 2 international DFIs.',
      },
      {
        title: 'Drafted and Closed $150M External Commercial Borrowing (ECB) Facility',
        year: '2024',
        value: '$150,000,000',
        nature: 'RBI compliance framework, interest-rate swap hedging covenants.',
      },
    ],
    portabilityMetrics: [
      { dimension: 'Direct Portable Origination', score: 76, evidence: 'candidate-reported', notes: 'Candidate intake declaration pending external auditor certification' },
      { dimension: 'Institutional Client Portability', score: 70, evidence: 'unverified', notes: 'Banking mandates primarily institutional firm panel relationships' },
      { dimension: 'Non-Compete Covenants & Enforceability', score: 85, evidence: 'candidate-reported', notes: '90-day notice period; standard notice buyout option' },
      { dimension: 'Billing Realization Rate', score: 84, evidence: 'estimated', notes: 'Industry average for tier-1 debt practice ~85%' },
      { dimension: 'Core Associate Following', score: 65, evidence: 'unverified', notes: 'Individual transition expected' },
      { dimension: 'Panel Portability Confidence', score: 72, evidence: 'estimated', notes: 'Requires secondary pitch to bank legal panels' },
      { dimension: 'Client Revenue Concentration', score: 82, evidence: 'candidate-reported', notes: 'Well-diversified across 8 lending institutions' },
      { dimension: 'Dispute / Ethics Clearances', score: 100, evidence: 'verified', notes: 'Impeccable regulatory standing' },
      { dimension: 'Cross-Border Referral Flow', score: 68, evidence: 'estimated', notes: 'Primarily domestic rupee-denominated borrowing transactions' },
      { dimension: 'Cultural & Practice Integration Fit', score: 84, evidence: 'firm-reported', notes: 'Strong technical reputation among senior peers' },
    ],
  },
  {
    id: 'cand-003',
    refCode: 'LP-BLR-TC-003',
    seniority: 'Partner & Practice Head',
    pqe: '14 Years',
    primaryPractice: 'Technology, Data Privacy & FinTech',
    secondaryPractice: 'AI Governance & IP Licensing',
    sectors: ['Technology', 'E-Commerce', 'Semiconductor'],
    targetLocation: 'Bengaluru / Remote hybrid',
    portableBookRange: '₹8 Cr – ₹11 Cr',
    portabilityEvidence: 'verified' as const,
    mobilityStatus: 'High Conviction Move',
    stage: 'Stage 3: Decision Committee',
    matchScore: 91,
    verifiedMatters: [
      {
        title: 'Advising Global AI Chipmaker on India Data Protection Act (DPDPA) Compliance Architecture',
        year: '2025',
        value: 'Confidential High Value',
        nature: 'Comprehensive algorithmic governance, cross-border data transfer framework.',
      },
      {
        title: 'Defended US Cloud Platform in CCI Competition Inquiry',
        year: '2024',
        value: '$80,000,000 at risk',
        nature: 'Market dominance defense with favorable closing order.',
      },
    ],
    portabilityMetrics: [
      { dimension: 'Direct Portable Origination', score: 88, evidence: 'verified', notes: 'Retainer fee agreements directly tied to partner personal reputation' },
      { dimension: 'Institutional Client Portability', score: 92, evidence: 'verified', notes: 'High partner-stickiness among US tech corporate clients' },
      { dimension: 'Non-Compete Covenants & Enforceability', score: 90, evidence: 'verified', notes: 'No restrictive post-termination non-compete clauses' },
      { dimension: 'Billing Realization Rate', score: 95, evidence: 'verified', notes: '96% on-time USD collection record' },
      { dimension: 'Core Associate Following', score: 80, evidence: 'candidate-reported', notes: '1 Managing Associate and 1 Specialist Counsel willing to move' },
      { dimension: 'Panel Portability Confidence', score: 90, evidence: 'verified', notes: 'Direct general counsel client relationships' },
      { dimension: 'Client Revenue Concentration', score: 79, evidence: 'verified', notes: 'Top client accounts for 32% of practice book' },
      { dimension: 'Dispute / Ethics Clearances', score: 100, evidence: 'verified', notes: 'Bar certification and zero regulatory notices' },
      { dimension: 'Cross-Border Referral Flow', score: 94, evidence: 'verified', notes: 'Substantial inbound deal flow from Silicon Valley tech counsel' },
      { dimension: 'Cultural & Practice Integration Fit', score: 87, evidence: 'firm-reported', notes: 'Modern agile practice management style' },
    ],
  },
];

const FIXTURE_MANDATES = [
  {
    id: 'MND-2026-01',
    ref: 'LP-MND-MUM-2026-01',
    title: 'Lateral Equity Partner — Corporate M&A / PE',
    firmName: 'Apex Chambers Legal LLP',
    location: 'Mumbai (BKC)',
    targetPqe: '12–16 Years',
    bookRequirement: '₹10 Cr+ Portable Origination',
    compensationBand: '₹2.8 Cr – ₹4.2 Cr Draw + Performance Pool',
    status: 'ACTIVE_INTERVIEWS',
    matchedCandidatesCount: 2,
    urgency: 'HIGH',
    createdAt: '2026-01-15',
  },
  {
    id: 'MND-2026-02',
    ref: 'LP-MND-DEL-2026-02',
    title: 'Banking & Structured Finance Practice Lead',
    firmName: 'Shardul Sterling & Partners',
    location: 'New Delhi',
    targetPqe: '10–14 Years',
    bookRequirement: '₹6 Cr+ Portable Origination',
    compensationBand: '₹1.8 Cr – ₹2.5 Cr Fixed + Merit Points',
    status: 'CANDIDATE_SEARCH',
    matchedCandidatesCount: 3,
    urgency: 'MEDIUM',
    createdAt: '2026-02-01',
  },
  {
    id: 'MND-2026-03',
    ref: 'LP-MND-BLR-2026-03',
    title: 'Technology & AI Governance Practice Partner',
    firmName: 'Trilegal Horizon Advisors',
    location: 'Bengaluru',
    targetPqe: '11–15 Years',
    bookRequirement: '₹7 Cr+ Portable Origination',
    compensationBand: '₹2.2 Cr – ₹3.5 Cr Retainer + Equity Pool',
    status: 'FINAL_COMMITTEE',
    matchedCandidatesCount: 1,
    urgency: 'URGENT',
    createdAt: '2026-02-10',
  },
];

const FIXTURE_INTERVIEWS = [
  {
    id: 'INT-01',
    candidateRef: 'LP-MUM-MA-001',
    mandateRef: 'LP-MND-MUM-2026-01',
    firmName: 'Apex Chambers Legal LLP',
    stage: 'Final Management Committee',
    scheduledDate: '2026-02-28, 17:30 IST',
    mode: 'In-Person (Private Dining Room, Taj Lands End)',
    status: 'CONFIRMED',
    interviewer: 'Managing Partner & Senior Equity Member',
    notes: 'Prior technical and portability vetting approved with 94% fit score.',
  },
  {
    id: 'INT-02',
    candidateRef: 'LP-DEL-BF-002',
    mandateRef: 'LP-MND-DEL-2026-02',
    firmName: 'Shardul Sterling & Partners',
    stage: 'Commercial Portability Diligence',
    scheduledDate: '2026-03-04, 15:00 IST',
    mode: 'Secure Video Conference (Encrypted)',
    status: 'AWAITING_CONFIRMATION',
    interviewer: 'Banking Practice Chair',
    notes: 'Focus on panel portability from top 3 nationalised banking syndicates.',
  },
  {
    id: 'INT-03',
    candidateRef: 'LP-BLR-TC-003',
    mandateRef: 'LP-MND-BLR-2026-03',
    firmName: 'Trilegal Horizon Advisors',
    stage: 'Partnership Offer Alignment',
    scheduledDate: '2026-02-25, 11:00 IST',
    mode: 'In-Person (Apex Executive Boardroom)',
    status: 'COMPLETED',
    interviewer: 'Senior Partner & Practice Founder',
    notes: 'Clearance obtained from conflicts committee. Terms under draft.',
  },
];

const FIXTURE_AUDIT_LOGS = [
  {
    id: 'AUD-8921',
    timestamp: '2026-02-24 16:42:10 UTC',
    actor: 'recruiter.mumbai@legalpartner.com',
    action: 'CANDIDATE_SEARCH_QUERY',
    entity: 'Practice: M&A, Location: Mumbai, PQE: 14+',
    isoStandard: 'ISO 27001 §A.12.4.1',
    status: 'SUCCESS',
  },
  {
    id: 'AUD-8920',
    timestamp: '2026-02-24 15:10:04 UTC',
    actor: 'compliance.lead@legalpartner.com',
    action: 'STAGE2_DISCLOSURE_REQUEST',
    entity: 'Candidate LP-MUM-MA-001 -> Firm: Apex Chambers',
    isoStandard: 'DPDP Act 2023 §6(1)',
    status: 'PENDING_CONSENT',
  },
  {
    id: 'AUD-8919',
    timestamp: '2026-02-24 14:02:55 UTC',
    actor: 'candidate.portal.auth@session',
    action: 'ANONYMISED_VIEW_ACCESSED',
    entity: 'Self-Profile Integrity Check',
    isoStandard: 'ISO 27001 §A.9.4.2',
    status: 'VERIFIED',
  },
  {
    id: 'AUD-8918',
    timestamp: '2026-02-24 11:30:19 UTC',
    actor: 'platform.admin@legalpartner.com',
    action: 'ETHICAL_WALL_VERIFIED',
    entity: 'Adverse Party Check: Project Falcon vs Global Titan',
    isoStandard: 'SRA Principle 7 / BCI Rules',
    status: 'CLEARED',
  },
];

/* -------------------------------------------------------------------------- */
/*                               MAIN COMPONENT                               */
/* -------------------------------------------------------------------------- */

export default function WorkspacePage() {
  const router = useRouter();

  // Authentication & Session
  const [user, setUser] = useState<UserSession | null>(null);
  const [activeRole, setActiveRole] = useState<PlatformRole>('RECRUITER');
  const [loading, setLoading] = useState(true);

  // Layout & Navigation State
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeView, setActiveView] = useState<WorkspaceView>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Interactive View States
  const [selectedCandidateRef, setSelectedCandidateRef] = useState<string>('LP-MUM-MA-001');
  const [portabilityScenario, setPortabilityScenario] = useState<'conservative' | 'expected' | 'optimistic'>('expected');
  const [recruiterApproved, setRecruiterApproved] = useState<Record<string, boolean>>({
    'LP-MUM-MA-001': true,
    'LP-DEL-BF-002': false,
    'LP-BLR-TC-003': true,
  });
  const [stage2ConsentGranted, setStage2ConsentGranted] = useState<boolean>(false);
  const [committeeNotes, setCommitteeNotes] = useState<string[]>([
    'Candidate LP-MUM-MA-001 demonstrates tier-1 regulatory handling with ₹14 Cr audited portable book.',
    'Notice period transition covenant requires proactive client communication on Lateral Day 1.',
  ]);
  const [newNoteInput, setNewNoteInput] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; time: string; text: string; role: string }>>([
    {
      sender: 'Marcus Chen',
      role: 'Managing Partner (Apex Chambers)',
      time: '14:20 IST',
      text: 'We reviewed the candidate brief for LP-MUM-MA-001. The practice synergy with our M&A team is exceptional.',
    },
    {
      sender: 'Eleanor Vance',
      role: 'Executive Recruiter',
      time: '14:35 IST',
      text: 'Glad to hear. We have verified the ₹12-16 Cr book audit with certified billings. Shall we trigger the Stage 2 bilateral consent request?',
    },
    {
      sender: 'Marcus Chen',
      role: 'Managing Partner (Apex Chambers)',
      time: '14:48 IST',
      text: 'Yes, proceed with Stage 2 disclosure request under our active NDA.',
    },
  ]);

  /* -------------------------------------------------------------------------- */
  /*                             AUTH INITIALIZATION                            */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    async function initSession() {
      try {
        const res = await apiClient<{ user: UserSession }>('/auth/me');
        if (res.success && res.data?.user) {
          setUser(res.data.user);
          setActiveRole(res.data.user.role);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to local storage
      }

      const stored = localStorage.getItem('lp_user');
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as UserSession;
          setUser(parsed);
          setActiveRole(parsed.role);
          setLoading(false);
          return;
        } catch {
          // ignore
        }
      }

      // Default demo session if accessed directly
      const demoUser: UserSession = {
        id: 'usr-demo-001',
        email: 'eleanor.vance@legalpartner.com',
        role: 'RECRUITER',
        fullName: 'Eleanor Vance',
        firmName: 'Apex Advisory Partners',
      };
      setUser(demoUser);
      setActiveRole('RECRUITER');
      setLoading(false);
    }

    initSession();
  }, [router]);

  /* -------------------------------------------------------------------------- */
  /*                               ROLE PERMISSIONS                             */
  /* -------------------------------------------------------------------------- */

  const roleConfig = useMemo(() => ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.RECRUITER, [activeRole]);

  // If active view is not permitted by newly switched role, default to first permitted
  useEffect(() => {
    if (!roleConfig.permittedViews.includes(activeView)) {
      setActiveView(roleConfig.permittedViews[0] || 'overview');
    }
  }, [activeRole, roleConfig, activeView]);

  const handleLogout = async () => {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('lp_user');
    localStorage.removeItem('lp_token');
    router.push('/');
  };

  const selectedCandidate = useMemo(
    () => FIXTURE_CANDIDATES.find((c) => c.refCode === selectedCandidateRef) || FIXTURE_CANDIDATES[0],
    [selectedCandidateRef]
  );

  /* -------------------------------------------------------------------------- */
  /*                               HELPER STYLING                               */
  /* -------------------------------------------------------------------------- */

  const getEvidenceBadge = (label: string) => {
    switch (label) {
      case 'verified':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'firm-reported':
        return 'bg-blue-50 text-blue-800 border-blue-300';
      case 'candidate-reported':
        return 'bg-amber-50 text-amber-900 border-amber-300';
      case 'estimated':
        return 'bg-purple-50 text-purple-900 border-purple-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const getScenarioMultiplier = () => {
    switch (portabilityScenario) {
      case 'conservative':
        return 0.75;
      case 'optimistic':
        return 1.15;
      default:
        return 1.0;
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                                LOADING STATE                               */
  /* -------------------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FBF9F5]">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-navy border-t-coral rounded-full animate-spin mx-auto mb-4" />
          <h2 className="text-sm font-semibold tracking-wide text-navy uppercase">Legal Partner</h2>
          <p className="text-xs text-slate-500 mt-1 font-mono">Loading Enterprise Workspace...</p>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                               RENDER SHELL                                 */
  /* -------------------------------------------------------------------------- */

  return (
    <div className="flex h-screen overflow-hidden bg-[#FBF9F5] text-navy font-sans antialiased">
      {/* -------------------------------------------------------------------- */}
      {/* 1. LEFT SIDEBAR                                                      */}
      {/* -------------------------------------------------------------------- */}
      <aside
        className={`${
          sidebarCollapsed ? 'w-16' : 'w-64'
        } flex flex-col bg-navy text-white transition-all duration-300 ease-in-out border-r border-navy-border select-none z-30 shrink-0`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-4 border-b border-navy-border justify-between">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-coral flex items-center justify-center font-serif text-white font-bold text-lg shadow-sm">
                LP
              </div>
              <div className="leading-tight">
                <div className="text-xs font-bold tracking-widest uppercase text-white font-sans">Legal Partner</div>
                <div className="text-[10px] text-amber-restrained font-mono">Lateral Platform</div>
              </div>
            </div>
          )}
          {sidebarCollapsed && (
            <div className="w-8 h-8 rounded bg-coral flex items-center justify-center font-serif text-white font-bold text-lg mx-auto">
              LP
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-navy-surface transition"
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
            </svg>
          </button>
        </div>

        {/* Current Active Role Badge */}
        {!sidebarCollapsed && (
          <div className="px-4 py-3 bg-navy-surface/60 border-b border-navy-border">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Active Security Scope</div>
            <div className="text-xs font-semibold text-white mt-0.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {roleConfig.name}
            </div>
            <div className="text-[10px] text-amber-restrained/90 mt-0.5 truncate">{roleConfig.badge}</div>
          </div>
        )}

        {/* Navigation Items (Role Governed) */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {/* Overview */}
          {roleConfig.permittedViews.includes('overview') && (
            <button
              onClick={() => setActiveView('overview')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'overview'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Overview"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              {!sidebarCollapsed && <span>Overview</span>}
            </button>
          )}

          {/* Law Firms */}
          {roleConfig.permittedViews.includes('firms') && (
            <button
              onClick={() => setActiveView('firms')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'firms'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Law Firms"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              {!sidebarCollapsed && <span>Law Firms</span>}
            </button>
          )}

          {/* Candidate Discovery */}
          {roleConfig.permittedViews.includes('candidates') && (
            <button
              onClick={() => setActiveView('candidates')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'candidates'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Candidate Discovery"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              {!sidebarCollapsed && <span>Candidate Discovery</span>}
            </button>
          )}

          {/* Candidate Profile / Brief */}
          {roleConfig.permittedViews.includes('candidate-profile') && (
            <button
              onClick={() => setActiveView('candidate-profile')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'candidate-profile'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Candidate Brief"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {!sidebarCollapsed && <span>Candidate Brief</span>}
            </button>
          )}

          {/* Mandates */}
          {roleConfig.permittedViews.includes('mandates') && (
            <button
              onClick={() => setActiveView('mandates')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'mandates'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Active Mandates"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              {!sidebarCollapsed && <span>Mandates & Briefs</span>}
            </button>
          )}

          {/* Matching & Shortlisting */}
          {roleConfig.permittedViews.includes('matching') && (
            <button
              onClick={() => setActiveView('matching')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'matching'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Fit & Matching"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              {!sidebarCollapsed && <span>Matching & Shortlists</span>}
            </button>
          )}

          {/* Interview Pipeline */}
          {roleConfig.permittedViews.includes('interviews') && (
            <button
              onClick={() => setActiveView('interviews')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'interviews'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Interview Pipeline"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {!sidebarCollapsed && <span>Interviews & Pipeline</span>}
            </button>
          )}

          {/* Consent & NDA */}
          {roleConfig.permittedViews.includes('consent-nda') && (
            <button
              onClick={() => setActiveView('consent-nda')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'consent-nda'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Consent & NDAs"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              {!sidebarCollapsed && <span>Consent & NDAs</span>}
            </button>
          )}

          {/* Conflict Checks */}
          {roleConfig.permittedViews.includes('conflicts') && (
            <button
              onClick={() => setActiveView('conflicts')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'conflicts'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Conflict Management"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              {!sidebarCollapsed && <span>Conflict Checks</span>}
            </button>
          )}

          {/* Portability Assessment */}
          {roleConfig.permittedViews.includes('portability') && (
            <button
              onClick={() => setActiveView('portability')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'portability'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Portability Intelligence"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
              </svg>
              {!sidebarCollapsed && <span>Portability Model</span>}
            </button>
          )}

          {/* Analytics */}
          {roleConfig.permittedViews.includes('analytics') && (
            <button
              onClick={() => setActiveView('analytics')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'analytics'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Market Analytics"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
              </svg>
              {!sidebarCollapsed && <span>Market Analytics</span>}
            </button>
          )}

          {/* Secure Messaging */}
          {roleConfig.permittedViews.includes('messages') && (
            <button
              onClick={() => setActiveView('messages')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'messages'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Confidential Messaging"
            >
              <div className="relative shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-coral rounded-full" />
              </div>
              {!sidebarCollapsed && <span>Secure Messaging</span>}
            </button>
          )}

          {/* Immutable Audit Logs */}
          {roleConfig.permittedViews.includes('audit-logs') && (
            <button
              onClick={() => setActiveView('audit-logs')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition ${
                activeView === 'audit-logs'
                  ? 'bg-coral text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-surface'
              }`}
              title="Audit Logs"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {!sidebarCollapsed && <span>Audit Trails</span>}
            </button>
          )}
        </nav>

        {/* Security & System Standards Footer */}
        {!sidebarCollapsed && (
          <div className="p-3 border-t border-navy-border bg-navy-surface/40 text-[10px] text-slate-400 space-y-1">
            <div className="flex items-center justify-between text-slate-300 font-mono">
              <span>ISO 27001:2022</span>
              <span className="text-emerald-400">ENFORCED</span>
            </div>
            <div className="flex items-center justify-between text-slate-300 font-mono">
              <span>DPDP Act 2023</span>
              <span className="text-emerald-400">COMPLIANT</span>
            </div>
          </div>
        )}
      </aside>

      {/* -------------------------------------------------------------------- */}
      {/* 2. MAIN APPLICATION CONTENT                                          */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TOP BAR */}
        <header className="h-16 bg-white border-b border-cream-border px-6 flex items-center justify-between gap-4 shrink-0 z-20 shadow-subtle">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="font-semibold text-navy">Legal Partner</span>
            <span>/</span>
            <span className="capitalize">{activeView.replace('-', ' ')}</span>
            {activeView === 'candidate-profile' && (
              <>
                <span>/</span>
                <span className="font-mono text-coral font-semibold">{selectedCandidate.refCode}</span>
              </>
            )}
          </div>

          {/* Center Search Trigger */}
          <button
            onClick={() => setSearchModalOpen(true)}
            className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg border border-slate-200 bg-cream-canvas hover:bg-cream-light text-slate-500 text-xs w-72 transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="flex-1 text-left">Search mandates, candidates...</span>
            <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded font-mono text-slate-400">
              ⌘K
            </kbd>
          </button>

          {/* Right Action Tools: Role Switcher & User Profile */}
          <div className="flex items-center gap-3">
            {/* Live Role Switcher Dropdown (Allows evaluating all 7 roles seamlessly) */}
            <div className="relative flex items-center gap-1.5 bg-cream-light border border-cream-border rounded-lg px-2.5 py-1">
              <span className="text-[10px] text-slate-500 uppercase font-semibold hidden sm:inline">Role View:</span>
              <select
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as PlatformRole)}
                className="bg-transparent text-xs font-semibold text-navy focus:outline-none cursor-pointer"
                title="Switch active platform role view"
              >
                <option value="PLATFORM_ADMIN">Platform Admin</option>
                <option value="RECRUITER">Executive Recruiter</option>
                <option value="RESEARCH_ANALYST">Research Analyst</option>
                <option value="ACCOUNT_MANAGER">Account Manager</option>
                <option value="FIRM_USER">Law Firm Committee</option>
                <option value="CANDIDATE">Candidate Portal</option>
                <option value="COMPLIANCE_OFFICER">Compliance Officer</option>
              </select>
            </div>

            {/* Notification Indicator */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 rounded-lg text-slate-500 hover:text-navy hover:bg-cream-light transition relative"
                title="Notifications"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="absolute top-1 right-1 w-2 h-2 bg-coral rounded-full" />
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-elevated p-4 z-50 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 font-semibold text-navy">
                    <span>Notifications & Alerts</span>
                    <span className="text-[10px] text-coral font-mono">3 Unread</span>
                  </div>
                  <div className="py-2 space-y-2.5">
                    <div className="p-2 rounded-lg bg-cream-canvas hover:bg-cream-light cursor-pointer transition">
                      <div className="font-semibold text-navy">Stage 2 Consent Requested</div>
                      <div className="text-slate-500 text-[11px]">Apex Chambers submitted formal disclosure request for LP-MUM-MA-001.</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">12 minutes ago</div>
                    </div>
                    <div className="p-2 rounded-lg bg-cream-canvas hover:bg-cream-light cursor-pointer transition">
                      <div className="font-semibold text-navy">Ethical Wall Clearance Cleared</div>
                      <div className="text-slate-500 text-[11px]">No adverse client representations found for MND-2026-03.</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">1 hour ago</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Session Profile & Logout */}
            <div className="flex items-center gap-3 pl-2 border-l border-cream-border">
              <div className="text-right hidden lg:block leading-tight">
                <div className="text-xs font-semibold text-navy">{user?.fullName || 'Eleanor Vance'}</div>
                <div className="text-[11px] text-slate-500 font-mono">{user?.email || 'eleanor.vance@legalpartner.com'}</div>
              </div>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
                title="Sign out of confidential session"
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>

        {/* WORKSPACE VIEW CONTENT AREA */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#FBF9F5]">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* VIEW 1: OVERVIEW DASHBOARD */}
            {activeView === 'overview' && (
              <div className="space-y-6">
                {/* Institutional KPI Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-xl border border-cream-border shadow-card">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Lateral Mandates</div>
                    <div className="text-3xl font-serif font-bold text-navy mt-2">12</div>
                    <div className="text-xs text-emerald-600 mt-1 font-medium flex items-center gap-1">
                      <span>&uarr; 3 new</span>
                      <span className="text-slate-400 font-normal">Tier-1 Indian partnerships</span>
                    </div>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-cream-border shadow-card">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Vetted Partner Candidates</div>
                    <div className="text-3xl font-serif font-bold text-navy mt-2">48</div>
                    <div className="text-xs text-slate-500 mt-1">100% Anonymised in discovery stage</div>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-cream-border shadow-card">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Portable Book Pipeline</div>
                    <div className="text-3xl font-serif font-bold text-navy mt-2">₹142 Cr</div>
                    <div className="text-xs text-amber-restrained mt-1 font-medium">84% with certified audit evidence</div>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-cream-border shadow-card">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Confidential Clearance</div>
                    <div className="text-3xl font-serif font-bold text-navy mt-2">100%</div>
                    <div className="text-xs text-emerald-600 mt-1 font-medium">Zero unauthorized disclosures</div>
                  </div>
                </div>

                {/* Lateral Placement Stage Tracker */}
                <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                    <div>
                      <h2 className="text-base font-serif font-bold text-navy">Confidential Placement Pipeline</h2>
                      <p className="text-xs text-slate-500">Active lateral searches categorized by staged disclosure progression.</p>
                    </div>
                    <div className="text-xs font-mono text-slate-400">Updated: Today, 16:45 IST</div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-cream-canvas p-4 rounded-lg border border-cream-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-navy uppercase font-mono">Stage 1</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800">18 Candidates</span>
                      </div>
                      <div className="text-xs font-semibold text-navy">Anonymised Discovery</div>
                      <p className="text-[11px] text-slate-500 mt-1">Only practice metrics, PQE and representative deals visible.</p>
                    </div>

                    <div className="bg-cream-canvas p-4 rounded-lg border border-cream-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-navy uppercase font-mono">Stage 2</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-subtle text-amber-900">7 Requests</span>
                      </div>
                      <div className="text-xs font-semibold text-navy">Consent & NDA Gated</div>
                      <p className="text-[11px] text-slate-500 mt-1">Bilateral non-disclosure execution and candidate approval pending.</p>
                    </div>

                    <div className="bg-cream-canvas p-4 rounded-lg border border-cream-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-navy uppercase font-mono">Stage 3</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900">4 Active</span>
                      </div>
                      <div className="text-xs font-semibold text-navy">Committee Diligence</div>
                      <p className="text-[11px] text-slate-500 mt-1">Structured decision packs, portability audits, and partner interviews.</p>
                    </div>

                    <div className="bg-cream-canvas p-4 rounded-lg border border-cream-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-navy uppercase font-mono">Stage 4</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-900">2 Offers</span>
                      </div>
                      <div className="text-xs font-semibold text-navy">Offer & Transition</div>
                      <p className="text-[11px] text-slate-500 mt-1">Notice period transition protocol and 365-day integration schedule.</p>
                    </div>
                  </div>
                </div>

                {/* Priority Quick Actions Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div
                    onClick={() => setActiveView('candidates')}
                    className="p-5 bg-white rounded-xl border border-cream-border hover:border-coral cursor-pointer transition shadow-card group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-coral-subtle text-coral flex items-center justify-center mb-3">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <h3 className="text-sm font-bold text-navy group-hover:text-coral transition">Candidate Discovery</h3>
                    <p className="text-xs text-slate-500 mt-1">Explore strictly anonymised partner profiles with certified portability scores.</p>
                  </div>

                  <div
                    onClick={() => setActiveView('mandates')}
                    className="p-5 bg-white rounded-xl border border-cream-border hover:border-coral cursor-pointer transition shadow-card group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center mb-3">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="text-sm font-bold text-navy group-hover:text-coral transition">Mandates & Search Briefs</h3>
                    <p className="text-xs text-slate-500 mt-1">Manage partner practice briefs, target compensation bands, and committee requirements.</p>
                  </div>

                  <div
                    onClick={() => setActiveView('portability')}
                    className="p-5 bg-white rounded-xl border border-cream-border hover:border-coral cursor-pointer transition shadow-card group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-subtle text-amber-900 flex items-center justify-center mb-3">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <h3 className="text-sm font-bold text-navy group-hover:text-coral transition">Portability Modeling</h3>
                    <p className="text-xs text-slate-500 mt-1">Audit 10 portability dimensions with conservative and expected revenue realization.</p>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 2: LAW FIRMS DIRECTORY */}
            {activeView === 'firms' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-serif font-bold text-navy">Law Firm Directory</h2>
                    <p className="text-xs text-slate-500">Tier-1 & Tier-2 corporate law firms with active partnership retaining agreements.</p>
                  </div>
                  <button className="px-4 py-2 bg-coral hover:bg-coral-hover text-white text-xs font-semibold rounded-lg transition shadow-sm">
                    + Register Law Firm
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {FIXTURE_FIRMS.map((firm) => (
                    <div key={firm.id} className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-navy text-white">
                            {firm.tier}
                          </span>
                          <h3 className="text-base font-bold text-navy mt-2">{firm.name}</h3>
                          <div className="text-xs text-slate-500">{firm.headquarters}</div>
                        </div>
                        <span className="text-xs font-mono font-bold text-coral">{firm.activeMandatesCount} Mandates</span>
                      </div>

                      <div className="pt-3 border-t border-cream-border space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Partnership Size:</span>
                          <span className="font-semibold text-navy">{firm.partnerCount} Equity & Salaried</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Model:</span>
                          <span className="font-semibold text-navy text-right">{firm.compensationModel}</span>
                        </div>
                      </div>

                      <div className="pt-2">
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1.5">Key Practice Strengths</div>
                        <div className="flex flex-wrap gap-1.5">
                          {firm.keyPractices.map((prac, i) => (
                            <span key={i} className="px-2 py-0.5 rounded text-[11px] bg-cream-canvas border border-cream-border text-navy font-medium">
                              {prac}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-cream-border">
                        <button
                          onClick={() => setActiveView('mandates')}
                          className="w-full py-2 rounded-lg border border-slate-200 hover:border-navy text-xs font-semibold text-navy transition"
                        >
                          View Active Firm Mandates
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 3: CANDIDATE DISCOVERY (Strictly Anonymised) */}
            {activeView === 'candidates' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-bold font-mono uppercase bg-emerald-100 text-emerald-800 rounded">
                        Stage 1 Discovery
                      </span>
                      <span className="text-xs text-slate-500 font-mono">Strictly Anonymised</span>
                    </div>
                    <h2 className="text-xl font-serif font-bold text-navy mt-1">Lateral Candidate Discovery</h2>
                    <p className="text-xs text-slate-500">Candidate names, current firms, and direct identifiers are cryptographically obscured.</p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Filter by practice area..."
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-navy"
                    />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-cream-border overflow-hidden shadow-card">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-cream-border bg-cream-canvas text-slate-500 uppercase font-semibold">
                          <th className="p-4">Reference ID</th>
                          <th className="p-4">Seniority & PQE</th>
                          <th className="p-4">Primary Practice & Sectors</th>
                          <th className="p-4">Target Location</th>
                          <th className="p-4">Portable Book</th>
                          <th className="p-4">Evidence Level</th>
                          <th className="p-4">Match Fit</th>
                          <th className="p-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-border">
                        {FIXTURE_CANDIDATES.map((cand) => (
                          <tr key={cand.id} className="hover:bg-cream-canvas/50 transition">
                            <td className="p-4 font-mono font-bold text-navy">
                              {cand.refCode}
                            </td>
                            <td className="p-4">
                              <div className="font-semibold text-navy">{cand.seniority}</div>
                              <div className="text-slate-500 text-[11px]">{cand.pqe} PQE</div>
                            </td>
                            <td className="p-4">
                              <div className="font-semibold text-navy">{cand.primaryPractice}</div>
                              <div className="text-slate-500 text-[11px] truncate max-w-xs">{cand.sectors.join(', ')}</div>
                            </td>
                            <td className="p-4 text-slate-700">{cand.targetLocation}</td>
                            <td className="p-4 font-semibold text-navy">{cand.portableBookRange}</td>
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border ${getEvidenceBadge(cand.portabilityEvidence)}`}>
                                {cand.portabilityEvidence}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-navy">{cand.matchScore}%</span>
                                <div className="w-12 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-coral h-full" style={{ width: `${cand.matchScore}%` }} />
                                </div>
                              </div>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => {
                                  setSelectedCandidateRef(cand.refCode);
                                  setActiveView('candidate-profile');
                                }}
                                className="px-3 py-1.5 rounded-md bg-navy hover:bg-navy-surface text-white text-xs font-semibold transition"
                              >
                                View Brief
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 4: CANDIDATE PROFILE & STRUCTURED BRIEF */}
            {activeView === 'candidate-profile' && (
              <div className="space-y-6">
                {/* Candidate Header Bar */}
                <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-coral px-2.5 py-0.5 rounded bg-coral-subtle border border-coral/30">
                        {selectedCandidate.refCode}
                      </span>
                      <span className="text-xs text-slate-500">&bull;</span>
                      <span className="text-xs font-semibold text-slate-600">{selectedCandidate.mobilityStatus}</span>
                    </div>
                    <h2 className="text-2xl font-serif font-bold text-navy mt-1">
                      Candidate Brief: {selectedCandidate.seniority} ({selectedCandidate.pqe})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedCandidate.primaryPractice} &bull; Target Location: {selectedCandidate.targetLocation}
                    </p>
                  </div>

                  {/* Partitioned Stage 2 Identity Disclosure Lock */}
                  <div className="p-4 rounded-xl border border-cream-border bg-cream-canvas max-w-sm">
                    <div className="flex items-center gap-2 mb-1.5">
                      <svg className="w-4 h-4 text-amber-restrained" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <span className="text-xs font-bold text-navy uppercase font-mono">Stage 2 Identity Lock</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mb-3">
                      {stage2ConsentGranted
                        ? 'Consent granted by candidate. Full verified identity and references unlocked for hiring committee.'
                        : 'Full legal name and firm affiliation require candidate consent and executed bilateral NDA.'}
                    </p>
                    <button
                      onClick={() => setStage2ConsentGranted(!stage2ConsentGranted)}
                      className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold transition ${
                        stage2ConsentGranted
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-navy text-white hover:bg-navy-surface'
                      }`}
                    >
                      {stage2ConsentGranted ? 'Consent Granted (Revoke)' : 'Request Candidate Consent'}
                    </button>
                  </div>
                </div>

                {/* Unlocked / Locked Identification Box */}
                {stage2ConsentGranted && (
                  <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-950 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="text-[10px] font-mono uppercase font-bold tracking-wider text-emerald-800">
                        Disclosed Legal Identity (Audit Logged)
                      </div>
                      <div className="text-base font-bold mt-0.5">Adv. Siddharth Ramanathan</div>
                      <div className="text-xs text-emerald-800">Senior Equity Partner &bull; Shardul & Associates M&A Practice</div>
                    </div>
                    <div className="text-xs font-mono text-emerald-800 bg-emerald-100/80 px-3 py-1.5 rounded-md border border-emerald-200">
                      NDA Executed: 2026-02-18 &bull; Authorization: LP-AUTH-8821
                    </div>
                  </div>
                )}

                {/* Candidate Overview Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white p-5 rounded-xl border border-cream-border shadow-card">
                    <span className="text-xs text-slate-500 uppercase font-semibold">Portable Book Size</span>
                    <div className="text-2xl font-serif font-bold text-navy mt-1">{selectedCandidate.portableBookRange}</div>
                    <span className={`inline-block mt-2 px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded border ${getEvidenceBadge(selectedCandidate.portabilityEvidence)}`}>
                      {selectedCandidate.portabilityEvidence} Evidence
                    </span>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-cream-border shadow-card">
                    <span className="text-xs text-slate-500 uppercase font-semibold">Fit Alignment</span>
                    <div className="text-2xl font-serif font-bold text-coral mt-1">{selectedCandidate.matchScore}%</div>
                    <div className="text-xs text-slate-500 mt-2">Zero ethics or regulatory disclosures</div>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-cream-border shadow-card">
                    <span className="text-xs text-slate-500 uppercase font-semibold">Sector Expertise</span>
                    <div className="text-sm font-semibold text-navy mt-1">{selectedCandidate.sectors.join(', ')}</div>
                    <div className="text-xs text-slate-500 mt-2">Secondary: {selectedCandidate.secondaryPractice}</div>
                  </div>
                </div>

                {/* Representative Public Deals ($50M - $400M) */}
                <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                  <h3 className="text-base font-serif font-bold text-navy">Representative Public Transactions & Matters</h3>
                  <p className="text-xs text-slate-500">Lawfully public or anonymised deal structures verified via SEBI/CCI regulatory filings.</p>

                  <div className="space-y-3">
                    {selectedCandidate.verifiedMatters.map((matter, idx) => (
                      <div key={idx} className="p-4 rounded-lg bg-cream-canvas border border-cream-border flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-coral">{matter.year}</span>
                            <span className="text-xs text-slate-400">&bull;</span>
                            <span className="text-xs font-bold text-navy">{matter.title}</span>
                          </div>
                          <p className="text-xs text-slate-500">{matter.nature}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono font-bold text-navy bg-white px-2.5 py-1 rounded border border-cream-border">
                            {matter.value}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Hiring Committee Observations & Deliberation */}
                <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                  <h3 className="text-base font-serif font-bold text-navy">Committee Deliberation & Observations</h3>
                  <div className="space-y-2">
                    {committeeNotes.map((note, i) => (
                      <div key={i} className="p-3 rounded-lg bg-cream-canvas text-xs text-slate-700 border border-cream-border">
                        &bull; {note}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newNoteInput}
                      onChange={(e) => setNewNoteInput(e.target.value)}
                      placeholder="Add formal hiring committee remark or diligence condition..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-navy bg-white"
                    />
                    <button
                      onClick={() => {
                        if (!newNoteInput.trim()) return;
                        setCommitteeNotes([...committeeNotes, `${newNoteInput.trim()} (${roleConfig.name})`]);
                        setNewNoteInput('');
                      }}
                      className="px-4 py-2 bg-navy hover:bg-navy-surface text-white text-xs font-semibold rounded-lg transition"
                    >
                      Record Note
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 5: MANDATES & SEARCH BRIEFS */}
            {activeView === 'mandates' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-serif font-bold text-navy">Active Partner Mandates</h2>
                    <p className="text-xs text-slate-500">Confidential executive search specifications from retained law firm clients.</p>
                  </div>
                  <button className="px-4 py-2 bg-coral hover:bg-coral-hover text-white text-xs font-semibold rounded-lg transition shadow-sm">
                    + New Retained Mandate
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {FIXTURE_MANDATES.map((mnd) => (
                    <div key={mnd.id} className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-mono font-bold text-coral uppercase bg-coral-subtle px-2 py-0.5 rounded">
                          {mnd.urgency} Priority
                        </span>
                        <span className="text-xs font-mono text-slate-400">{mnd.ref}</span>
                      </div>

                      <div>
                        <h3 className="text-base font-serif font-bold text-navy">{mnd.title}</h3>
                        <div className="text-xs text-slate-600 font-medium mt-0.5">{mnd.firmName}</div>
                        <div className="text-xs text-slate-400">{mnd.location}</div>
                      </div>

                      <div className="pt-3 border-t border-cream-border space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Target Seniority:</span>
                          <span className="font-semibold text-navy">{mnd.targetPqe}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Origination Target:</span>
                          <span className="font-semibold text-navy">{mnd.bookRequirement}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Draw / Band:</span>
                          <span className="font-semibold text-navy">{mnd.compensationBand}</span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-cream-border flex items-center justify-between">
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                          {mnd.matchedCandidatesCount} Matched Candidates
                        </span>
                        <button
                          onClick={() => setActiveView('matching')}
                          className="text-xs font-bold text-navy hover:text-coral transition"
                        >
                          Review Shortlist &rarr;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 6: MATCHING & SHORTLISTING (Transparent Criteria & Recruiter Approval) */}
            {activeView === 'matching' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-serif font-bold text-navy">Explainable Matching & Recruiter Approval</h2>
                  <p className="text-xs text-slate-500">
                    FR-2.5 Compliance: Rules-based match scoring with transparent criteria breakdown, gap notes, and explicit recruiter sign-off.
                  </p>
                </div>

                <div className="space-y-4">
                  {FIXTURE_CANDIDATES.map((cand) => (
                    <div key={cand.id} className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-coral">{cand.refCode}</span>
                            <span className="text-xs text-slate-400">&bull;</span>
                            <span className="text-xs font-semibold text-navy">{cand.seniority} ({cand.pqe})</span>
                          </div>
                          <div className="text-sm font-bold text-navy mt-0.5">{cand.primaryPractice}</div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="text-xl font-bold font-serif text-navy">{cand.matchScore}%</div>
                            <div className="text-[10px] text-slate-500 uppercase font-mono">Weighted Fit Score</div>
                          </div>
                          <button
                            onClick={() =>
                              setRecruiterApproved((prev) => ({
                                ...prev,
                                [cand.refCode]: !prev[cand.refCode],
                              }))
                            }
                            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                              recruiterApproved[cand.refCode]
                                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                : 'bg-coral text-white hover:bg-coral-hover'
                            }`}
                          >
                            {recruiterApproved[cand.refCode] ? '✓ Recruiter Approved (FR-2.5)' : 'Pending Approval'}
                          </button>
                        </div>
                      </div>

                      {/* Transparent Scoring Criteria Breakdown */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-cream-border text-xs">
                        <div className="p-2.5 rounded-lg bg-cream-canvas">
                          <div className="text-slate-500 text-[11px]">Practice Fit (30%)</div>
                          <div className="font-bold text-navy mt-1">96% Match</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-cream-canvas">
                          <div className="text-slate-500 text-[11px]">Sector Fit (20%)</div>
                          <div className="font-bold text-navy mt-1">88% Match</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-cream-canvas">
                          <div className="text-slate-500 text-[11px]">PQE Fit (15%)</div>
                          <div className="font-bold text-navy mt-1">100% Target</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-cream-canvas">
                          <div className="text-slate-500 text-[11px]">Location (15%)</div>
                          <div className="font-bold text-navy mt-1">100% Onsite</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-cream-canvas">
                          <div className="text-slate-500 text-[11px]">Portability (20%)</div>
                          <div className="font-bold text-navy mt-1">92% Audited</div>
                        </div>
                      </div>

                      {/* Gap Notes */}
                      <div className="text-xs bg-cream-light p-3 rounded-lg border border-cream-border text-slate-600 flex items-start gap-2">
                        <span className="font-bold text-navy">Identified Transition Gap:</span>
                        <span>Candidate requires a 120-day notice period. Non-compete covenants are restricted under Section 27 of the Indian Contract Act.</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 7: INTERVIEW PIPELINE */}
            {activeView === 'interviews' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-serif font-bold text-navy">Lateral Interview Pipeline</h2>
                    <p className="text-xs text-slate-500">Manage confidential multi-stage evaluation sessions with partner hiring committees.</p>
                  </div>
                  <button className="px-4 py-2 bg-coral hover:bg-coral-hover text-white text-xs font-semibold rounded-lg transition shadow-sm">
                    + Schedule Lateral Interview
                  </button>
                </div>

                <div className="space-y-4">
                  {FIXTURE_INTERVIEWS.map((interview) => (
                    <div key={interview.id} className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-navy">{interview.candidateRef}</span>
                            <span className="text-xs text-slate-400">&bull;</span>
                            <span className="text-xs font-semibold text-slate-600">{interview.mandateRef}</span>
                          </div>
                          <h3 className="text-base font-bold text-navy mt-0.5">{interview.stage}</h3>
                          <div className="text-xs text-slate-500">{interview.firmName}</div>
                        </div>

                        <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-cream-canvas border border-cream-border text-navy">
                          {interview.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-cream-border text-xs">
                        <div>
                          <span className="text-slate-400 text-[11px] block">Scheduled Time</span>
                          <span className="font-semibold text-navy">{interview.scheduledDate}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[11px] block">Meeting Modality</span>
                          <span className="font-semibold text-navy">{interview.mode}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[11px] block">Interviewer / Panel</span>
                          <span className="font-semibold text-navy">{interview.interviewer}</span>
                        </div>
                      </div>

                      <div className="bg-cream-canvas p-3 rounded-lg text-xs text-slate-600 border border-cream-border">
                        <span className="font-bold text-navy">Pre-Interview Brief: </span>
                        {interview.notes}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 8: CONSENT & NDA MANAGEMENT */}
            {activeView === 'consent-nda' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-serif font-bold text-navy">Consent & NDA Governance Register</h2>
                  <p className="text-xs text-slate-500">
                    Rigorous DPDP Act 2023 compliance: Explicit bilateral non-disclosure agreements and candidate disclosure authorization tracking.
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-cream-border overflow-hidden shadow-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-cream-border bg-cream-canvas text-slate-500 uppercase font-semibold">
                        <th className="p-4">Authorization ID</th>
                        <th className="p-4">Candidate Ref</th>
                        <th className="p-4">Authorised Firm</th>
                        <th className="p-4">Bilateral NDA Status</th>
                        <th className="p-4">Stage-2 Consent</th>
                        <th className="p-4">Audit Timestamp</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-border">
                      <tr className="hover:bg-cream-canvas/50">
                        <td className="p-4 font-mono font-bold text-navy">AUTH-2026-091</td>
                        <td className="p-4 font-mono text-coral font-bold">LP-MUM-MA-001</td>
                        <td className="p-4 font-semibold text-navy">Apex Chambers Legal LLP</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold font-mono text-[10px]">
                            EXECUTED &amp; SEALED
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold font-mono text-[10px]">
                            EXPLICIT CONSENT
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 font-mono">2026-02-18 11:20 IST</td>
                        <td className="p-4 text-right">
                          <button className="text-xs text-red-600 hover:underline font-semibold">Withdraw Consent</button>
                        </td>
                      </tr>
                      <tr className="hover:bg-cream-canvas/50">
                        <td className="p-4 font-mono font-bold text-navy">AUTH-2026-092</td>
                        <td className="p-4 font-mono text-coral font-bold">LP-DEL-BF-002</td>
                        <td className="p-4 font-semibold text-navy">Shardul Sterling &amp; Partners</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold font-mono text-[10px]">
                            PENDING COUNTERSIGN
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold font-mono text-[10px]">
                            AWAITING CANDIDATE
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 font-mono">2026-02-22 14:10 IST</td>
                        <td className="p-4 text-right">
                          <button className="text-xs text-navy hover:underline font-semibold">Send Reminder</button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW 9: CONFLICT MANAGEMENT */}
            {activeView === 'conflicts' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-serif font-bold text-navy">Confidential Conflict Checks &amp; Ethical Walls</h2>
                  <p className="text-xs text-slate-500">
                    Automated adverse party screening against current active matters, institutional clients, and regulatory restrictions.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                    <h3 className="text-base font-serif font-bold text-navy">Adverse Party Screening: LP-MUM-MA-001</h3>
                    <p className="text-xs text-slate-500">Screening against Apex Chambers Legal LLP client rosters.</p>

                    <div className="space-y-2 text-xs">
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center justify-between">
                        <div>
                          <div className="font-bold">Project Falcon Sovereign Buyout</div>
                          <div className="text-[11px] text-emerald-800">Buy-side counsel representation</div>
                        </div>
                        <span className="font-mono font-bold text-[10px] bg-emerald-200/80 px-2 py-0.5 rounded text-emerald-900">
                          NO CONFLICT
                        </span>
                      </div>

                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center justify-between">
                        <div>
                          <div className="font-bold">Domestic Conglomerate ₹120M Carve-out</div>
                          <div className="text-[11px] text-emerald-800">Target company advisory</div>
                        </div>
                        <span className="font-mono font-bold text-[10px] bg-emerald-200/80 px-2 py-0.5 rounded text-emerald-900">
                          CLEARED
                        </span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="text-[11px] font-bold text-navy mb-1">Ethical Wall Status:</div>
                      <div className="p-3 rounded-lg bg-cream-canvas text-xs text-slate-600 border border-cream-border">
                        Zero direct adversity identified. Firm Risk Management Committee granted conditional clearance for Stage 3 discussions.
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                    <h3 className="text-base font-serif font-bold text-navy">Initiate New Conflict Check</h3>
                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1">Candidate Reference</label>
                        <select className="w-full p-2 rounded-lg border border-slate-200 bg-white">
                          <option>LP-MUM-MA-001</option>
                          <option>LP-DEL-BF-002</option>
                          <option>LP-BLR-TC-003</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1">Target Law Firm</label>
                        <select className="w-full p-2 rounded-lg border border-slate-200 bg-white">
                          <option>Apex Chambers Legal LLP</option>
                          <option>Shardul Sterling &amp; Partners</option>
                          <option>Trilegal Horizon Advisors</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1">Upload Anonymised Adverse Client Roster</label>
                        <input type="file" className="w-full p-2 rounded-lg border border-dashed border-slate-300 text-slate-500 bg-cream-canvas" />
                      </div>
                      <button className="w-full py-2 bg-navy hover:bg-navy-surface text-white font-semibold rounded-lg transition">
                        Run Ethical Wall Audit
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 10: PARTNER PORTABILITY ASSESSMENT */}
            {activeView === 'portability' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-serif font-bold text-navy">10-Dimension Partner Portability Model</h2>
                    <p className="text-xs text-slate-500">
                      Rigorous evidence-labeled methodology evaluating real portable revenue, team following, and transition risks.
                    </p>
                  </div>

                  {/* Scenario Toggle */}
                  <div className="flex items-center gap-1 bg-cream-canvas p-1 rounded-lg border border-cream-border">
                    <button
                      onClick={() => setPortabilityScenario('conservative')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                        portabilityScenario === 'conservative'
                          ? 'bg-navy text-white shadow-sm'
                          : 'text-slate-600 hover:text-navy'
                      }`}
                    >
                      Conservative (75%)
                    </button>
                    <button
                      onClick={() => setPortabilityScenario('expected')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                        portabilityScenario === 'expected'
                          ? 'bg-navy text-white shadow-sm'
                          : 'text-slate-600 hover:text-navy'
                      }`}
                    >
                      Expected (100%)
                    </button>
                    <button
                      onClick={() => setPortabilityScenario('optimistic')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                        portabilityScenario === 'optimistic'
                          ? 'bg-navy text-white shadow-sm'
                          : 'text-slate-600 hover:text-navy'
                      }`}
                    >
                      Optimistic (115%)
                    </button>
                  </div>
                </div>

                {/* Scenario Summary Card */}
                <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <div className="text-xs text-slate-500 uppercase font-semibold">Evaluated Candidate</div>
                      <div className="text-lg font-serif font-bold text-navy mt-1">
                        {selectedCandidate.refCode} ({selectedCandidate.seniority})
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{selectedCandidate.primaryPractice}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 uppercase font-semibold">Scenario Realization Target</div>
                      <div className="text-2xl font-serif font-bold text-coral mt-1">
                        ₹{(14 * getScenarioMultiplier()).toFixed(1)} Cr Projected
                      </div>
                      <div className="text-xs text-slate-500 mt-1">Base audited range: ₹12 Cr – ₹16 Cr</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 uppercase font-semibold">Evidence Confidence Index</div>
                      <div className="text-2xl font-serif font-bold text-emerald-700 mt-1">87.4 / 100</div>
                      <div className="text-xs text-slate-500 mt-1">6 Dimensions certified by audit</div>
                    </div>
                  </div>
                </div>

                {/* 10 Portability Dimensions Table with Evidence Badges */}
                <div className="bg-white rounded-xl border border-cream-border overflow-hidden shadow-card">
                  <div className="p-4 bg-cream-canvas border-b border-cream-border flex justify-between items-center text-xs">
                    <span className="font-bold text-navy">10 Comprehensive Portability Dimensions</span>
                    <span className="text-slate-500 font-mono">5 Evidence Tiers: Verified &bull; Candidate &bull; Firm &bull; Estimated &bull; Unverified</span>
                  </div>
                  <div className="divide-y divide-cream-border">
                    {selectedCandidate.portabilityMetrics.map((item, idx) => (
                      <div key={idx} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-cream-canvas/40 transition">
                        <div className="space-y-1 max-w-lg">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-slate-400">0{idx + 1}</span>
                            <span className="text-xs font-bold text-navy">{item.dimension}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border ${getEvidenceBadge(item.evidence)}`}>
                              {item.evidence}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">{item.notes}</p>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="w-32 bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-navy h-full" style={{ width: `${item.score}%` }} />
                          </div>
                          <span className="font-mono font-bold text-xs text-navy w-12 text-right">
                            {item.score} / 100
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 11: MARKET ANALYTICS */}
            {activeView === 'analytics' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-serif font-bold text-navy">Lateral Placement Market Intelligence</h2>
                  <p className="text-xs text-slate-500">Macro trends across partner lateral mobility, compensation shifts, and retention statistics.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                    <h3 className="text-base font-serif font-bold text-navy">Average Time to Lateral Hire</h3>
                    <div className="text-3xl font-serif font-bold text-navy">64 Days</div>
                    <p className="text-xs text-slate-500">From initial anonymised discovery to executed partnership deed.</p>

                    <div className="space-y-2 pt-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Stage 1 Anonymised Discovery</span>
                        <span className="font-mono font-semibold text-navy">14 Days</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Stage 2 Consent &amp; NDA Clearance</span>
                        <span className="font-mono font-semibold text-navy">8 Days</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Stage 3 Committee Diligence &amp; Interviews</span>
                        <span className="font-mono font-semibold text-navy">28 Days</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Stage 4 Offer &amp; Notice Transition</span>
                        <span className="font-mono font-semibold text-navy">14 Days</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                    <h3 className="text-base font-serif font-bold text-navy">Post-Placement Retention Rate (365-Day)</h3>
                    <div className="text-3xl font-serif font-bold text-emerald-700">96.2%</div>
                    <p className="text-xs text-slate-500">Measured across 26 lateral partner placements in Tier-1 corporate law firms.</p>

                    <div className="pt-2 space-y-2 text-xs">
                      <div className="p-3 rounded-lg bg-cream-canvas border border-cream-border">
                        <div className="font-bold text-navy">Disciplined Integration Check-ins</div>
                        <div className="text-slate-500 text-[11px] mt-0.5">Formal check-ins completed at 30, 90, 180, and 365 days post-joining.</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 12: SECURE MESSAGING */}
            {activeView === 'messages' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-serif font-bold text-navy">Confidential Encrypted Communications</h2>
                  <p className="text-xs text-slate-500">
                    End-to-end encrypted direct channel between verified executive recruiter and law firm hiring committee.
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-cream-border shadow-card flex flex-col h-[520px]">
                  {/* Channel Header */}
                  <div className="p-4 border-b border-cream-border flex items-center justify-between bg-cream-canvas">
                    <div>
                      <div className="text-xs font-bold text-navy">Mandate #LP-MND-MUM-2026-01 &bull; Apex Chambers Legal LLP</div>
                      <div className="text-[11px] text-slate-500">Subject: Candidate LP-MUM-MA-001 Stage 2 Briefing</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-emerald-100 text-emerald-800 font-bold">
                      ENCRYPTED CHANNEL
                    </span>
                  </div>

                  {/* Chat Message List */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {chatMessages.map((msg, idx) => (
                      <div key={idx} className="p-3.5 rounded-lg bg-cream-canvas border border-cream-border max-w-xl space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-navy">{msg.sender}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{msg.time}</span>
                        </div>
                        <div className="text-[10px] text-coral font-medium">{msg.role}</div>
                        <p className="text-xs text-slate-700 mt-1">{msg.text}</p>
                      </div>
                    ))}
                  </div>

                  {/* Chat Input Bar */}
                  <div className="p-4 border-t border-cream-border bg-white flex gap-2">
                    <input
                      type="text"
                      value={messageDraft}
                      onChange={(e) => setMessageDraft(e.target.value)}
                      placeholder="Type secure message to hiring committee..."
                      className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-navy"
                    />
                    <button
                      onClick={() => {
                        if (!messageDraft.trim()) return;
                        setChatMessages((prev) => [
                          ...prev,
                          {
                            sender: user?.fullName || 'Eleanor Vance',
                            role: roleConfig.name,
                            time: 'Just now',
                            text: messageDraft.trim(),
                          },
                        ]);
                        setMessageDraft('');
                      }}
                      className="px-5 py-2 bg-coral hover:bg-coral-hover text-white text-xs font-semibold rounded-lg transition"
                    >
                      Send Message
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 13: IMMUTABLE AUDIT LOGS */}
            {activeView === 'audit-logs' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-serif font-bold text-navy">Immutable Compliance Audit Trails</h2>
                  <p className="text-xs text-slate-500">
                    Cryptographically append-only audit trail meeting ISO 27001 §A.12.4 and DPDP Act 2023 statutory mandates.
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-cream-border overflow-hidden shadow-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-cream-border bg-cream-canvas text-slate-500 uppercase font-semibold">
                        <th className="p-4">Event Ref</th>
                        <th className="p-4">Timestamp (UTC)</th>
                        <th className="p-4">Actor</th>
                        <th className="p-4">Action</th>
                        <th className="p-4">Entity / Scope</th>
                        <th className="p-4">Regulatory Standard</th>
                        <th className="p-4 text-right">Integrity Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-border">
                      {FIXTURE_AUDIT_LOGS.map((log) => (
                        <tr key={log.id} className="hover:bg-cream-canvas/50">
                          <td className="p-4 font-mono font-bold text-navy">{log.id}</td>
                          <td className="p-4 font-mono text-slate-500">{log.timestamp}</td>
                          <td className="p-4 font-mono text-slate-700">{log.actor}</td>
                          <td className="p-4 font-bold text-navy">{log.action}</td>
                          <td className="p-4 text-slate-600">{log.entity}</td>
                          <td className="p-4 font-mono text-slate-500">{log.isoStandard}</td>
                          <td className="p-4 text-right">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800">
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW 14: SETTINGS & ROLE SCOPE MATRIX */}
            {activeView === 'settings' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-serif font-bold text-navy">Security Governance &amp; Role Scoping</h2>
                  <p className="text-xs text-slate-500">Permission boundaries and data-visibility governance across the 7 platform roles.</p>
                </div>

                <div className="bg-white rounded-xl border border-cream-border p-6 shadow-card space-y-4">
                  <h3 className="text-base font-serif font-bold text-navy">Active Role: {roleConfig.name}</h3>
                  <p className="text-xs text-slate-600">{roleConfig.description}</p>

                  <div className="pt-3 border-t border-cream-border">
                    <div className="text-xs uppercase font-bold text-slate-500 mb-3">Permitted Workspace Views for this Role</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {roleConfig.permittedViews.map((v, i) => (
                        <div key={i} className="p-3 rounded-lg bg-cream-canvas border border-cream-border text-xs">
                          <div className="font-bold text-navy capitalize">{v.replace('-', ' ')}</div>
                          <div className="text-[10px] text-emerald-600 font-mono mt-0.5">✓ AUTHORIZED</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* 3. GLOBAL SEARCH MODAL (CMD + K)                                     */}
      {/* -------------------------------------------------------------------- */}
      {searchModalOpen && (
        <div className="fixed inset-0 bg-navy/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20 p-4">
          <div className="bg-white w-full max-w-xl rounded-xl shadow-elevated border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-cream-border flex items-center gap-3">
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search candidates, mandates, firms, conflict checks..."
                className="flex-1 text-sm text-navy placeholder-slate-400 focus:outline-none"
              />
              <button
                onClick={() => setSearchModalOpen(false)}
                className="text-xs font-mono text-slate-400 hover:text-navy px-1.5 py-0.5 rounded border border-slate-200"
              >
                ESC
              </button>
            </div>
            <div className="p-4 max-h-80 overflow-y-auto space-y-2 text-xs">
              <div className="text-[10px] font-bold uppercase text-slate-400 font-mono">Suggested Results</div>
              <div
                onClick={() => {
                  setSelectedCandidateRef('LP-MUM-MA-001');
                  setActiveView('candidate-profile');
                  setSearchModalOpen(false);
                }}
                className="p-2.5 rounded-lg hover:bg-cream-canvas cursor-pointer flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-navy">Candidate LP-MUM-MA-001</div>
                  <div className="text-slate-500 text-[11px]">Equity Partner &bull; Corporate M&A / PE (Mumbai)</div>
                </div>
                <span className="text-[10px] font-mono text-coral font-bold">₹12 Cr – ₹16 Cr Book</span>
              </div>
              <div
                onClick={() => {
                  setActiveView('mandates');
                  setSearchModalOpen(false);
                }}
                className="p-2.5 rounded-lg hover:bg-cream-canvas cursor-pointer flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-navy">Mandate LP-MND-MUM-2026-01</div>
                  <div className="text-slate-500 text-[11px]">Apex Chambers Legal LLP &bull; Corporate M&A Partner</div>
                </div>
                <span className="text-[10px] font-mono text-navy font-bold">Active Interviews</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
