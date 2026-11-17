'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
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
    name: 'Recruiter / Senior Consultant',
    badge: 'Senior Placement Lead',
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
    badge: 'AmLaw / Magic Circle Portal',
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
    name: 'Clifford Chance LLP',
    tier: 'Magic Circle (City)',
    headquarters: 'London, UK / New York',
    partnerCount: 580,
    compensationModel: 'Modified Lockstep (70/30)',
    keyPractices: ['Private Equity', 'Cross-Border M&A', 'Banking & Finance'],
    activeMandatesCount: 4,
  },
  {
    id: 'FIRM-002',
    name: 'Latham & Watkins LLP',
    tier: 'AmLaw 25 UK/US',
    headquarters: 'London / New York / Paris',
    partnerCount: 820,
    compensationModel: 'Merit-Weighted Partnership Points',
    keyPractices: ['Leveraged Finance', 'Capital Markets', 'White Collar Investigations'],
    activeMandatesCount: 6,
  },
  {
    id: 'FIRM-003',
    name: 'Freshfields Bruckhaus Deringer',
    tier: 'Magic Circle',
    headquarters: 'London (100 Bishopsgate)',
    partnerCount: 460,
    compensationModel: 'Lockstep with Super-Points Retention Pool',
    keyPractices: ['Antitrust & Competition', 'Global Investigations', 'Energy Transition'],
    activeMandatesCount: 3,
  },
];

const FIXTURE_CANDIDATES = [
  {
    id: 'cand-001',
    refCode: 'REF-7718',
    seniority: 'Equity Partner',
    pqe: '16 Years',
    primaryPractice: 'Private Equity / Cross-Border M&A',
    secondaryPractice: 'Leveraged Buyouts & Infrastructure',
    sectors: ['Technology', 'Financial Sponsors', 'Energy'],
    targetLocation: 'London (City) / New York',
    portableBookRange: '£4.5M – £6.0M',
    portabilityEvidence: 'verified' as const,
    mobilityStatus: 'Actively Exploring (90-day notice)',
    stage: 'Stage 2: Consent Requested',
    matchScore: 96,
    verifiedMatters: [
      {
        title: 'Lead Sponsor Counsel on $1.8B Pan-European Software Rollup',
        year: '2025',
        value: '$1,800,000,000',
        nature: 'Multi-jurisdictional private equity platform acquisition with debt syndication.',
      },
      {
        title: 'Advised Infrastructure Fund on £450M UK Offshore Wind Transmission Divestment',
        year: '2024',
        value: '£450,000,000',
        nature: 'Regulated asset carve-out with Ofgem clearance.',
      },
      {
        title: 'Structured €320M Cross-Border Preferred Equity Investment for Global Sovereign Fund',
        year: '2024',
        value: '€320,000,000',
        nature: 'Complex minority governance, liquidity rights, and exit put-options.',
      },
    ],
    portabilityMetrics: [
      { dimension: 'Direct Portable Origination', score: 94, evidence: 'verified', notes: 'Certified fee audit records for 3 consecutive fiscal years' },
      { dimension: 'Institutional Client Portability', score: 90, evidence: 'verified', notes: 'Lead relationship partner on 3 tier-1 private equity houses' },
      { dimension: 'Non-Compete Covenants & Enforceability', score: 82, evidence: 'candidate-reported', notes: '90-day notice with standard non-solicitation covenants' },
      { dimension: 'Billing Realization Rate', score: 93, evidence: 'verified', notes: 'Audited 94% collected realization across top 10 clients' },
      { dimension: 'Core Associate Following', score: 86, evidence: 'estimated', notes: 'Potential 2 Senior Associates and 1 Counsel team transition' },
      { dimension: 'Panel Portability Confidence', score: 88, evidence: 'candidate-reported', notes: 'Direct panel invitation expected within 90 days of move' },
      { dimension: 'Client Revenue Concentration', score: 76, evidence: 'verified', notes: 'Top 3 clients account for 48% of annual origination' },
      { dimension: 'Dispute / Ethics Clearances', score: 100, evidence: 'verified', notes: 'Impeccable SRA certificate; zero recorded professional misconduct claims' },
      { dimension: 'Cross-Border Referral Flow', score: 85, evidence: 'estimated', notes: 'Strong transatlantic US-firm inbound referral relationships' },
      { dimension: 'Cultural & Practice Integration Fit', score: 91, evidence: 'firm-reported', notes: 'Matches AmLaw tier-1 collegiate partnership ethos' },
    ],
  },
  {
    id: 'cand-002',
    refCode: 'REF-8104',
    seniority: 'Senior Partner',
    pqe: '19 Years',
    primaryPractice: 'Global Financial Investigations / White Collar',
    secondaryPractice: 'SFO & DoJ Defense / Regulatory Compliance',
    sectors: ['Investment Banking', 'Aerospace & Defense', 'Extractive'],
    targetLocation: 'London (City) / Washington DC',
    portableBookRange: '£4.0M+',
    portabilityEvidence: 'verified' as const,
    mobilityStatus: 'Discreetly Receptive',
    stage: 'Stage 3: Formal Conflict Audit',
    matchScore: 92,
    verifiedMatters: [
      {
        title: 'Lead Defense for FTSE 100 Entity in Multi-Year SFO Bribery Investigation',
        year: '2025',
        value: '£250M Exposure',
        nature: 'Deferred Prosecution Agreement (DPA) resolution with zero individual convictions.',
      },
      {
        title: 'Counsel to Global Asset Manager on Transatlantic Sanctions Compliance Audit',
        year: '2024',
        value: '$600M AUM Audit',
        nature: 'Internal investigation across UK, EU, and US regulatory interfaces.',
      },
    ],
    portabilityMetrics: [
      { dimension: 'Direct Portable Origination', score: 88, evidence: 'verified', notes: 'Audited annual billings by partner accounting' },
      { dimension: 'Institutional Client Portability', score: 84, evidence: 'candidate-reported', notes: 'Senior GC personal advisory relationships' },
      { dimension: 'Non-Compete Covenants & Enforceability', score: 80, evidence: 'candidate-reported', notes: '180-day partnership deed notice period' },
      { dimension: 'Billing Realization Rate', score: 95, evidence: 'verified', notes: '96% cash collection on litigation retainers' },
      { dimension: 'Core Associate Following', score: 72, evidence: 'estimated', notes: 'Individual partner transition preferred' },
      { dimension: 'Panel Portability Confidence', score: 85, evidence: 'estimated', notes: 'Litigation specialist retention expected' },
      { dimension: 'Client Revenue Concentration', score: 80, evidence: 'verified', notes: 'Balanced across 7 multinational corporate clients' },
      { dimension: 'Dispute / Ethics Clearances', score: 98, evidence: 'verified', notes: 'Adversary conflict screening required on active Kirkland matter' },
      { dimension: 'Cross-Border Referral Flow', score: 92, evidence: 'verified', notes: 'Extensive US white collar counsel relationships' },
      { dimension: 'Cultural & Practice Integration Fit', score: 86, evidence: 'firm-reported', notes: 'Strong institutional gravitas' },
    ],
  },
  {
    id: 'cand-003',
    refCode: 'REF-7933',
    seniority: 'Practice Head',
    pqe: '15 Years',
    primaryPractice: 'Restructuring & Special Situations',
    secondaryPractice: 'Distressed Debt & High-Yield Workouts',
    sectors: ['Private Credit', 'Special Situations', 'Real Estate'],
    targetLocation: 'London / Frankfurt',
    portableBookRange: '£2.8M – £3.5M',
    portabilityEvidence: 'candidate-reported' as const,
    mobilityStatus: 'High Conviction Move',
    stage: 'Stage 4: Partnership Board Vote',
    matchScore: 89,
    verifiedMatters: [
      {
        title: 'Advised Ad-Hoc Creditor Group on €780M Cross-Border Financial Restructuring',
        year: '2025',
        value: '€780,000,000',
        nature: 'UK Restructuring Plan (Part 26A) with cross-class cram-down confirmation.',
      },
    ],
    portabilityMetrics: [
      { dimension: 'Direct Portable Origination', score: 82, evidence: 'candidate-reported', notes: 'Audited historical billings pending secondary sign-off' },
      { dimension: 'Institutional Client Portability', score: 88, evidence: 'verified', notes: 'Direct fund sponsor credit relationships' },
      { dimension: 'Non-Compete Covenants & Enforceability', score: 86, evidence: 'verified', notes: 'Standard 90-day garden leave clause' },
      { dimension: 'Billing Realization Rate', score: 91, evidence: 'verified', notes: '92% realization rate' },
      { dimension: 'Core Associate Following', score: 78, evidence: 'candidate-reported', notes: '1 Managing Associate team transition' },
      { dimension: 'Panel Portability Confidence', score: 84, evidence: 'estimated', notes: 'Credit fund panels portable' },
      { dimension: 'Client Revenue Concentration', score: 82, evidence: 'verified', notes: 'Top 3 clients account for 38% of book' },
      { dimension: 'Dispute / Ethics Clearances', score: 100, evidence: 'verified', notes: 'Clean regulatory certificate' },
      { dimension: 'Cross-Border Referral Flow', score: 88, evidence: 'verified', notes: 'Continental European credit fund connections' },
      { dimension: 'Cultural & Practice Integration Fit', score: 90, evidence: 'firm-reported', notes: 'High partner synergy' },
    ],
  },
];

const STITCH_MANDATES = [
  {
    ref: 'MND-8492',
    practice: 'Private Equity / M&A',
    sub: 'Cross-Border Buyouts',
    tier: 'AmLaw 25 UK/US',
    book: '£3.5M - £5.0M',
    candidatesCount: 4,
    stage: 'Portability Audit',
    stageIcon: 'analytics',
    status: 'Confidential Active',
    statusClass: 'bg-[#F1F5F9] text-[#14213D] border border-[#CBD5E1]',
    dot: 'bg-emerald-600',
  },
  {
    ref: 'MND-8104',
    practice: 'Global Financial Investigations',
    sub: 'White Collar / SFO Regs',
    tier: 'Magic Circle (City)',
    book: '£4.0M+',
    candidatesCount: 2,
    stage: 'Formal Conflict',
    stageIcon: 'gavel',
    status: 'SRA Flagged',
    statusClass: 'bg-red-50 text-red-800 border border-red-200',
    dot: 'bg-emerald-600',
  },
  {
    ref: 'MND-7933',
    practice: 'Restructuring & Special Situations',
    sub: 'Distressed Debt Lead',
    tier: 'AmLaw 50 NY Base',
    book: '£2.8M - £3.5M',
    candidatesCount: 5,
    stage: 'Partner Board Vote',
    stageIcon: 'how_to_reg',
    status: 'Advanced',
    statusClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    dot: 'bg-emerald-600',
  },
  {
    ref: 'MND-7718',
    practice: 'IP Tech & AI Governance',
    sub: 'Transatlantic Advisory',
    tier: 'Premier Tech Boutique',
    book: '£2.0M - £3.0M',
    candidatesCount: 3,
    stage: 'Staged NDA',
    stageIcon: 'vpn_key',
    status: 'Consent Hold',
    statusClass: 'bg-amber-50 text-amber-900 border border-amber-200',
    dot: 'bg-amber-500',
  },
  {
    ref: 'MND-8551',
    practice: 'Energy Transition & Infra Funds',
    sub: 'Renewables Project Fin',
    tier: 'AmLaw 20 UK',
    book: '£4.5M - £6.0M',
    candidatesCount: 2,
    stage: 'Offer Signed / Delib',
    stageIcon: 'draw',
    status: 'Signing Pack',
    statusClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    dot: 'bg-emerald-600',
  },
  {
    ref: 'MND-8602',
    practice: 'Antitrust & Competition',
    sub: 'CMA & DG COMP Liaison',
    tier: 'Magic Circle (Brussels/Lon)',
    book: '£3.0M - £4.2M',
    candidatesCount: 6,
    stage: 'Active Sourcing',
    stageIcon: 'explore',
    status: 'Confidential Active',
    statusClass: 'bg-[#F1F5F9] text-[#14213D] border border-[#CBD5E1]',
    dot: 'bg-emerald-600',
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

  // Layout & Navigation State: Automatic Hover Expansion & Manual Pinning
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);

  const isSidebarExpanded = sidebarPinned || sidebarHovered || sidebarFocused;
  const sidebarCollapsed = !isSidebarExpanded;

  const toggleSidebarPin = (e?: React.MouseEvent<HTMLButtonElement>) => {
    setSidebarPinned((prev) => !prev);
    if (e && e.detail > 0) {
      e.currentTarget.blur();
      setSidebarFocused(false);
    }
  };

  const handleNavSelect = (view: WorkspaceView, e?: React.MouseEvent<HTMLButtonElement>) => {
    setActiveView(view);
    if (e && e.detail > 0) {
      e.currentTarget.blur();
      setSidebarFocused(false);
    }
  };

  const [activeView, setActiveView] = useState<WorkspaceView>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Mandates State & Creation Modal
  const [mandates, setMandates] = useState<Array<typeof STITCH_MANDATES[0]>>(STITCH_MANDATES);
  const [mandateModalOpen, setMandateModalOpen] = useState(false);
  const [mandateSubmitting, setMandateSubmitting] = useState(false);
  const [mandateFormError, setMandateFormError] = useState<string | null>(null);
  const [mandateFormSuccess, setMandateFormSuccess] = useState<string | null>(null);
  const [newMandateForm, setNewMandateForm] = useState({
    title: '',
    firmName: 'Clifford Chance LLP',
    clientFirmTier: 'Magic Circle',
    practiceArea: 'Private Equity / M&A',
    sectors: 'Cross-Border Buyouts, Sponsor Finance',
    targetSeniority: 'Equity Partner',
    location: 'London',
    bookRequirement: '£4.0M - £6.0M',
    minPqeYears: 12,
    description: '',
  });

  // Compliance & SRA Governance States
  const [conflictChecks, setConflictChecks] = useState<Array<{
    id: string;
    referenceCode: string;
    mandateId: string;
    candidateRef: string;
    practiceArea: string;
    adverseParties: string[];
    screeningScope: 'FULL_LATERAL_CLEARANCE' | 'STAGE_2_LIMITED' | 'ETHICAL_WALL_SCREENING';
    status: 'CLEARED' | 'POTENTIAL_ADVERSE_CONFLICT' | 'ETHICAL_WALL_REQUIRED' | 'PENDING_REVIEW';
    notes: string;
    loggedByName: string;
    loggedByRole: string;
    ethicalWallRequired: boolean;
    auditHash: string;
    createdAt: string | Date;
  }>>([
    {
      id: 'cc-mem-1',
      referenceCode: 'CC-2024-1102',
      mandateId: 'MND-8492',
      candidateRef: 'REF-7718',
      practiceArea: 'Private Equity / Cross-Border M&A',
      adverseParties: ['Project Falcon Buyout Consortium', 'Apex Capital Partners'],
      screeningScope: 'FULL_LATERAL_CLEARANCE',
      status: 'CLEARED',
      notes: 'Adverse party screening completed across active firm corporate matters. Zero direct adverse conflicts found.',
      loggedByName: 'Eleanor Vance',
      loggedByRole: 'COMPLIANCE_OFFICER',
      ethicalWallRequired: false,
      auditHash: '8f9b44123c12a789ef45601234567890abcdef1234567890abcdef1234567890',
      createdAt: '2024-09-10T11:42:08Z',
    },
    {
      id: 'cc-mem-2',
      referenceCode: 'CC-2024-1103',
      mandateId: 'MND-8104',
      candidateRef: 'REF-9021',
      practiceArea: 'White Collar & Regulatory Enforcement',
      adverseParties: ['Kirkland & Ellis LLP', 'SFO Co-Defendant Entity'],
      screeningScope: 'ETHICAL_WALL_SCREENING',
      status: 'POTENTIAL_ADVERSE_CONFLICT',
      notes: 'Adversary conflict flagged for Kirkland & Ellis on active White Collar litigation matter. Ethical wall protocol required.',
      loggedByName: 'Julian Sterling',
      loggedByRole: 'RECRUITER',
      ethicalWallRequired: true,
      auditHash: 'c77e441099e4bb1200112233445566778899aabbccddeeff0011223344556677',
      createdAt: '2024-09-11T08:02:11Z',
    },
    {
      id: 'cc-mem-3',
      referenceCode: 'CC-2024-1104',
      mandateId: 'MND-7703',
      candidateRef: 'REF-6419',
      practiceArea: 'Antitrust & Competition',
      adverseParties: ['European Competition Commission Inquirer', 'Telecom Consortium'],
      screeningScope: 'STAGE_2_LIMITED',
      status: 'CLEARED',
      notes: 'Stage 2 bilateral review cleared under SRA Rule 6.2 confidentiality perimeter.',
      loggedByName: 'Sarah Jenkins',
      loggedByRole: 'FIRM_USER',
      ethicalWallRequired: false,
      auditHash: 'a20199e43b12cc889900112233445566778899aabbccddeeff00112233445566',
      createdAt: '2024-09-12T09:15:33Z',
    },
  ]);
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [conflictSubmitting, setConflictSubmitting] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [conflictSuccess, setConflictSuccess] = useState<string | null>(null);
  const [conflictForm, setConflictForm] = useState({
    mandateId: 'MND-8492',
    candidateRef: 'REF-7718',
    practiceArea: 'Private Equity / Cross-Border M&A',
    adverseParties: '',
    screeningScope: 'FULL_LATERAL_CLEARANCE' as 'FULL_LATERAL_CLEARANCE' | 'STAGE_2_LIMITED' | 'ETHICAL_WALL_SCREENING',
    status: 'CLEARED' as 'CLEARED' | 'POTENTIAL_ADVERSE_CONFLICT' | 'ETHICAL_WALL_REQUIRED' | 'PENDING_REVIEW',
    notes: '',
  });

  const [exportingAuditPack, setExportingAuditPack] = useState(false);
  const [auditFeedback, setAuditFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<{
    time: string;
    hash: string;
    event: string;
    desc: string;
    isAlert?: boolean;
  }>>([
    {
      time: '11:42:08 GMT',
      hash: 'HASH: 8f9b...3c12',
      event: 'DISCLOSURE_PERMIT_GRANTED',
      desc: 'Ref Candidate REF-5502 to Latham & Watkins PE Practice.',
      isAlert: false,
    },
    {
      time: '09:15:33 GMT',
      hash: 'HASH: a201...99e4',
      event: 'PORTABLE_BOOK_RE-VERIFIED',
      desc: '£4.2M audited billings verified by PwC Partner Accounting.',
      isAlert: false,
    },
    {
      time: '08:02:11 GMT',
      hash: 'HASH: c77e...4410',
      event: 'SRA_CONFLICT_INTERCEPT',
      desc: 'Automated adversary lock applied on mandate MND-8104.',
      isAlert: true,
    },
  ]);

  // Interactive View States
  const [selectedCandidateRef, setSelectedCandidateRef] = useState<string>('REF-7718');
  const [portabilityScenario, setPortabilityScenario] = useState<'conservative' | 'expected' | 'optimistic'>('expected');
  const [recruiterApproved, setRecruiterApproved] = useState<Record<string, boolean>>({
    'REF-7718': true,
    'REF-8104': false,
    'REF-7933': true,
  });
  const [stage2ConsentGranted, setStage2ConsentGranted] = useState<boolean>(false);
  const [committeeNotes, setCommitteeNotes] = useState<string[]>([
    'Candidate REF-7718 demonstrates tier-1 regulatory handling with £5.2M audited portable book.',
    'Notice period transition covenant requires proactive client communication on Lateral Day 1.',
  ]);
  const [newNoteInput, setNewNoteInput] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; time: string; text: string; role: string }>>([
    {
      sender: 'Marcus Chen',
      role: 'Managing Partner (Clifford Chance)',
      time: '14:20 GMT',
      text: 'We reviewed the candidate brief for REF-7718. The practice synergy with our London Private Equity team is exceptional.',
    },
    {
      sender: 'Eleanor Vance',
      role: 'Recruiter / Senior Consultant',
      time: '14:35 GMT',
      text: 'Glad to hear. We have verified the £4.5M - £6.0M book audit with certified PwC partner accounting. Shall we trigger the Stage 2 bilateral consent request?',
    },
    {
      sender: 'Marcus Chen',
      role: 'Managing Partner (Clifford Chance)',
      time: '14:48 GMT',
      text: 'Yes, proceed with Stage 2 disclosure request under our active bilateral NDA.',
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

      // Default session
      const demoUser: UserSession = {
        id: 'usr-demo-001',
        email: 'eleanor.vance@legalpartner.com',
        role: 'RECRUITER',
        fullName: 'Eleanor Vance',
        firmName: 'Apex Legal Advisory',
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
    sessionStorage.clear();
    router.push('/');
  };

  /* -------------------------------------------------------------------------- */
  /*                             MANDATE INTEGRATION                            */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    async function loadMandates() {
      try {
        const res = await apiClient<Array<typeof STITCH_MANDATES[0]>>('/mandates');
        if (res.success && res.data && res.data.length > 0) {
          setMandates((prev) => {
            const apiRefs = new Set(res.data!.map((m) => m.ref));
            const remaining = prev.filter((m) => !apiRefs.has(m.ref));
            return [...res.data!, ...remaining];
          });
        }
      } catch {
        // Fall back gracefully to local fixtures
      }
    }
    async function loadConflictChecks() {
      try {
        const res = await apiClient<typeof conflictChecks>('/compliance/conflict-checks');
        if (res.success && res.data && res.data.length > 0) {
          setConflictChecks(res.data);
        }
      } catch {
        // Fall back gracefully to initial fixtures
      }
    }
    loadMandates();
    loadConflictChecks();
  }, []);

  const handleCreateMandate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMandateFormError(null);
    setMandateFormSuccess(null);

    const isAuthorized = ['PLATFORM_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER', 'FIRM_USER'].includes(activeRole);
    if (!isAuthorized) {
      setMandateFormError(`Access denied: Role '${activeRole}' does not have permission to create retained mandates.`);
      return;
    }

    if (!newMandateForm.title.trim()) {
      setMandateFormError('Mandate title is required.');
      return;
    }
    if (!newMandateForm.practiceArea.trim()) {
      setMandateFormError('Practice area is required.');
      return;
    }
    if (!newMandateForm.location.trim()) {
      setMandateFormError('Target location is required.');
      return;
    }
    if (!newMandateForm.description.trim() || newMandateForm.description.trim().length < 10) {
      setMandateFormError('Mandate description must be at least 10 characters.');
      return;
    }

    setMandateSubmitting(true);
    try {
      const res = await apiClient<typeof STITCH_MANDATES[0]>('/mandates', {
        method: 'POST',
        body: JSON.stringify({
          title: newMandateForm.title.trim(),
          firmName: newMandateForm.firmName.trim(),
          clientFirmTier: newMandateForm.clientFirmTier,
          practiceArea: newMandateForm.practiceArea.trim(),
          sectors: newMandateForm.sectors,
          targetSeniority: newMandateForm.targetSeniority,
          location: newMandateForm.location.trim(),
          bookRequirement: newMandateForm.bookRequirement.trim() || '£3.5M - £5.0M',
          minPqeYears: Number(newMandateForm.minPqeYears) || 8,
          description: newMandateForm.description.trim(),
        }),
      });

      if (!res.success || !res.data) {
        setMandateFormError(res.error?.message || 'Failed to create mandate. Please check your inputs.');
        setMandateSubmitting(false);
        return;
      }

      const created = res.data;
      setMandateFormSuccess(`Mandate ${created.ref} registered successfully.`);
      setMandates((prev) => [created, ...prev.filter((m) => m.ref !== created.ref)]);

      setTimeout(() => {
        setMandateModalOpen(false);
        setMandateSubmitting(false);
        setMandateFormSuccess(null);
        setNewMandateForm({
          title: '',
          firmName: 'Clifford Chance LLP',
          clientFirmTier: 'Magic Circle',
          practiceArea: 'Private Equity / M&A',
          sectors: 'Cross-Border Buyouts, Sponsor Finance',
          targetSeniority: 'Equity Partner',
          location: 'London',
          bookRequirement: '£4.0M - £6.0M',
          minPqeYears: 12,
          description: '',
        });
      }, 700);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error occurred while connecting to mandate service.';
      setMandateFormError(message);
      setMandateSubmitting(false);
    }
  };

  const handleExportAuditPack = async () => {
    if (exportingAuditPack) return;

    const isAuthorized = ['PLATFORM_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER', 'COMPLIANCE_OFFICER', 'FIRM_USER'].includes(activeRole);
    if (!isAuthorized) {
      setAuditFeedback({
        type: 'error',
        message: `Access denied: Role '${activeRole}' does not have SRA audit pack export authorization.`,
      });
      setTimeout(() => setAuditFeedback(null), 4000);
      return;
    }

    setExportingAuditPack(true);
    try {
      const res = await apiClient<{
        auditPackId: string;
        verificationSignature?: { integrityHash: string };
        [key: string]: unknown;
      }>('/compliance/sra-audit-pack');

      if (!res.success || !res.data) {
        setAuditFeedback({
          type: 'error',
          message: res.error?.message || 'Failed to generate SRA Audit Pack.',
        });
        setExportingAuditPack(false);
        setTimeout(() => setAuditFeedback(null), 4000);
        return;
      }

      // Download the audit pack as structured JSON
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sra-compliance-audit-pack-Q3-2024-${Date.now().toString().slice(-4)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const nowTime = new Date().toLocaleTimeString('en-GB') + ' GMT';
      const hash = res.data.verificationSignature?.integrityHash || '8f9b4412';
      setAuditLogs((prev) => [
        {
          time: nowTime,
          hash: `HASH: ${hash.slice(0, 4)}...${hash.slice(-4)}`,
          event: 'SRA_AUDIT_PACK_EXPORTED',
          desc: `Regulatory dossier generated for Q3 2024 (${user?.fullName || 'Authorized Officer'}).`,
          isAlert: false,
        },
        ...prev,
      ]);

      setAuditFeedback({
        type: 'success',
        message: 'SRA Audit Pack exported & downloaded successfully.',
      });
      setTimeout(() => setAuditFeedback(null), 4000);
    } catch {
      setAuditFeedback({
        type: 'error',
        message: 'Network error generating SRA Audit Pack.',
      });
      setTimeout(() => setAuditFeedback(null), 4000);
    } finally {
      setExportingAuditPack(false);
    }
  };

  const handleLogConflictCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    setConflictSuccess(null);

    const isAuthorized = ['PLATFORM_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER', 'COMPLIANCE_OFFICER', 'FIRM_USER'].includes(activeRole);
    if (!isAuthorized) {
      setConflictError(`Access denied: Role '${activeRole}' does not have permission to log lateral conflict checks.`);
      return;
    }

    if (!conflictForm.mandateId.trim()) {
      setConflictError('Target Mandate reference is required.');
      return;
    }
    if (!conflictForm.candidateRef.trim()) {
      setConflictError('Candidate reference code is required.');
      return;
    }
    if (!conflictForm.adverseParties.trim()) {
      setConflictError('At least one adverse party or corporate entity is required for screening.');
      return;
    }

    setConflictSubmitting(true);
    try {
      const res = await apiClient<(typeof conflictChecks)[0]>('/compliance/conflict-checks', {
        method: 'POST',
        body: JSON.stringify({
          mandateId: conflictForm.mandateId.trim(),
          candidateRef: conflictForm.candidateRef.trim(),
          practiceArea: conflictForm.practiceArea.trim(),
          adverseParties: conflictForm.adverseParties.split(',').map((s) => s.trim()).filter(Boolean),
          screeningScope: conflictForm.screeningScope,
          status: conflictForm.status,
          notes: conflictForm.notes.trim(),
        }),
      });

      if (!res.success || !res.data) {
        setConflictError(res.error?.message || 'Failed to record conflict check. Please check inputs.');
        setConflictSubmitting(false);
        return;
      }

      const recorded = res.data;
      setConflictSuccess(`Conflict check ${recorded.referenceCode} logged & cryptographic seal generated (${recorded.status}).`);
      setConflictChecks((prev) => [recorded, ...prev.filter((c) => c.referenceCode !== recorded.referenceCode)]);

      const nowTime = new Date().toLocaleTimeString('en-GB') + ' GMT';
      setAuditLogs((prev) => [
        {
          time: nowTime,
          hash: `HASH: ${recorded.auditHash ? recorded.auditHash.slice(0, 4) + '...' + recorded.auditHash.slice(-4) : '8f9b...3c12'}`,
          event: recorded.status === 'CLEARED' ? 'LATERAL_CONFLICT_CLEARED' : 'SRA_CONFLICT_INTERCEPT',
          desc: `${recorded.screeningScope.replace(/_/g, ' ')} • Mandate ${recorded.mandateId} • Cand ${recorded.candidateRef}`,
          isAlert: recorded.status !== 'CLEARED',
        },
        ...prev,
      ]);

      setTimeout(() => {
        setConflictModalOpen(false);
        setConflictSubmitting(false);
        setConflictSuccess(null);
        setConflictForm({
          mandateId: 'MND-8492',
          candidateRef: 'REF-7718',
          practiceArea: 'Private Equity / Cross-Border M&A',
          adverseParties: '',
          screeningScope: 'FULL_LATERAL_CLEARANCE',
          status: 'CLEARED',
          notes: '',
        });
      }, 1400);
    } catch {
      setConflictError('Network error connecting to compliance service.');
      setConflictSubmitting(false);
    }
  };

  const selectedCandidate = useMemo(
    () => FIXTURE_CANDIDATES.find((c) => c.refCode === selectedCandidateRef) || FIXTURE_CANDIDATES[0],
    [selectedCandidateRef]
  );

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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#14213D] border-t-[#FF6B5B] rounded-full animate-spin mx-auto mb-4" />
          <h2 className="text-sm font-semibold tracking-wide text-[#14213D] uppercase">Legal Partner</h2>
          <p className="text-xs text-[#64748B] mt-1 font-mono">Loading Executive Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#334155] font-sans antialiased">
      {/* -------------------------------------------------------------------- */}
      {/* 1. LEFT SIDEBAR (Hover-Expand & Manual Pinning Navigation)           */}
      {/* -------------------------------------------------------------------- */}
      <div
        className={`${
          sidebarPinned ? 'w-72 max-sm:w-16' : 'w-16'
        } transition-[width] duration-300 ease-in-out shrink-0 relative z-50 h-screen`}
      >
        <aside
          onMouseEnter={() => setSidebarHovered(true)}
          onMouseLeave={(e) => {
            setSidebarHovered(false);
            setSidebarFocused(false);
            if (e.currentTarget.contains(document.activeElement)) {
              (document.activeElement as HTMLElement)?.blur();
            }
          }}
          onFocus={() => setSidebarFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setSidebarFocused(false);
            }
          }}
          className={`${
            isSidebarExpanded ? 'w-72 max-w-[85vw] shadow-xl' : 'w-16 shadow-none'
          } absolute top-0 left-0 flex flex-col bg-white text-[#334155] transition-[width,box-shadow] duration-300 ease-in-out border-r border-[#E2E8F0] select-none z-50 h-screen overflow-x-hidden`}
        >
          {/* Brand Header */}
          <div className="h-16 flex items-center px-4 border-b border-[#E2E8F0] bg-[#F1F5F9]/40 justify-between shrink-0">
            {!sidebarCollapsed ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded bg-[#14213D] flex items-center justify-center font-serif text-white font-bold text-base shrink-0 shadow-sm">
                  LP
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-serif text-sm font-bold text-[#14213D] tracking-tight truncate">
                    Legal Partner
                  </span>
                  <span className="text-[10px] text-[#64748B] uppercase tracking-wider font-semibold truncate font-mono">
                    Institutional Placements
                  </span>
                </div>
              </div>
            ) : (
              <button
                onClick={(e) => toggleSidebarPin(e)}
                className="w-8 h-8 rounded bg-[#14213D] flex items-center justify-center font-serif text-white font-bold text-base mx-auto hover:bg-[#000A24] transition shadow-xs"
                title="Expand & Pin Sidebar"
                aria-label="Expand & Pin Sidebar"
              >
                LP
              </button>
            )}

            {!sidebarCollapsed && (
              <button
                onClick={(e) => toggleSidebarPin(e)}
                className={`p-1.5 rounded transition shrink-0 ${
                  sidebarPinned
                    ? 'bg-[#14213D] text-white hover:bg-[#000A24] shadow-xs'
                    : 'text-[#64748B] hover:text-[#14213D] hover:bg-[#F1F5F9]'
                }`}
                title={sidebarPinned ? 'Unpin sidebar (auto-collapse on mouse leave)' : 'Pin sidebar open'}
                aria-label={sidebarPinned ? 'Unpin sidebar' : 'Pin sidebar open'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
                </svg>
              </button>
            )}
          </div>

        {/* Partner Search Suite Badge */}
        {!sidebarCollapsed && (
          <div className="px-4 pt-3 pb-2">
            <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#F1F5F9] rounded border border-[#E2E8F0] text-xs">
              <div className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                <span className="text-[11px] uppercase font-semibold text-[#64748B] truncate">
                  Partner Search Suite
                </span>
              </div>
              <span className="text-[11px] text-[#64748B] font-mono font-bold">v4.2</span>
            </div>
          </div>
        )}

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto py-2 px-3 space-y-4">
          {/* Section 1: Primary Operations */}
          <div>
            {!sidebarCollapsed && (
              <span className="px-2 text-[10px] uppercase font-bold text-[#94A3B8] tracking-wider block mb-1">
                Primary Operations
              </span>
            )}
            <div className="space-y-0.5">
              {roleConfig.permittedViews.includes('overview') && (
                <button
                  onClick={(e) => handleNavSelect('overview', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'overview'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Overview"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  {!sidebarCollapsed && <span>Overview</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('firms') && (
                <button
                  onClick={(e) => handleNavSelect('firms', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'firms'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Firms"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  {!sidebarCollapsed && <span>Firms</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('candidates') && (
                <button
                  onClick={(e) => handleNavSelect('candidates', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'candidates'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Candidates"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  {!sidebarCollapsed && <span>Candidates</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('mandates') && (
                <button
                  onClick={(e) => handleNavSelect('mandates', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'mandates'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Mandates"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  {!sidebarCollapsed && <span>Mandates</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('matching') && (
                <button
                  onClick={(e) => handleNavSelect('matching', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'matching'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Shortlists & Matching"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  {!sidebarCollapsed && <span>Shortlists &amp; Matching</span>}
                </button>
              )}
            </div>
          </div>

          {/* Section 2: Governance & Pipeline */}
          <div>
            {!sidebarCollapsed && (
              <span className="px-2 text-[10px] uppercase font-bold text-[#94A3B8] tracking-wider block mb-1">
                Governance &amp; Pipeline
              </span>
            )}
            <div className="space-y-0.5">
              {roleConfig.permittedViews.includes('interviews') && (
                <button
                  onClick={(e) => handleNavSelect('interviews', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'interviews'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Interviews"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {!sidebarCollapsed && <span>Interviews</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('consent-nda') && (
                <button
                  onClick={(e) => handleNavSelect('consent-nda', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'consent-nda'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Consent & NDA"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  {!sidebarCollapsed && <span>Consent &amp; NDA</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('conflicts') && (
                <button
                  onClick={(e) => handleNavSelect('conflicts', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'conflicts'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Conflict Checks"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                  </svg>
                  {!sidebarCollapsed && <span>Conflict Checks</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('portability') && (
                <button
                  onClick={(e) => handleNavSelect('portability', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'portability'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Portability"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                  </svg>
                  {!sidebarCollapsed && <span>Portability Model</span>}
                </button>
              )}
            </div>
          </div>

          {/* Section 3: Intelligence & Security */}
          <div>
            {!sidebarCollapsed && (
              <span className="px-2 text-[10px] uppercase font-bold text-[#94A3B8] tracking-wider block mb-1">
                Intelligence &amp; Security
              </span>
            )}
            <div className="space-y-0.5">
              {roleConfig.permittedViews.includes('analytics') && (
                <button
                  onClick={(e) => handleNavSelect('analytics', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'analytics'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Market Analytics"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                  </svg>
                  {!sidebarCollapsed && <span>Market Analytics</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('messages') && (
                <button
                  onClick={(e) => handleNavSelect('messages', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'messages'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Secure Messages"
                >
                  <div className="relative shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-[#FF6B5B] rounded-full" />
                  </div>
                  {!sidebarCollapsed && <span>Secure Messages</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('audit-logs') && (
                <button
                  onClick={(e) => handleNavSelect('audit-logs', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'audit-logs'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Audit Logs"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  {!sidebarCollapsed && <span>Audit Logs</span>}
                </button>
              )}

              {roleConfig.permittedViews.includes('settings') && (
                <button
                  onClick={(e) => handleNavSelect('settings', e)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                    activeView === 'settings'
                      ? 'bg-[#14213D] text-white font-semibold shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D]'
                  }`}
                  title="Settings & Access"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                  {!sidebarCollapsed && <span>Settings &amp; Access</span>}
                </button>
              )}
            </div>
          </div>
        </nav>

        {/* Audited Session Footer */}
        {!sidebarCollapsed && (
          <div className="p-3 border-t border-[#E2E8F0] bg-[#F1F5F9]/30 text-xs text-[#64748B]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B] uppercase">
              <span>Audited Session</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            </div>
            <div className="font-mono text-[10px] text-[#475569] mt-0.5 truncate">
              SESSION-TLS1.3-4096 &bull; ISO 27001
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Backdrop Overlay for Expanded Sidebar */}
      {isSidebarExpanded && (
        <div
          onClick={() => {
            setSidebarPinned(false);
            setSidebarHovered(false);
            setSidebarFocused(false);
          }}
          className="fixed inset-0 bg-black/25 z-40 sm:hidden transition-opacity"
          aria-hidden="true"
        />
      )}
    </div>

      {/* -------------------------------------------------------------------- */}
      {/* 2. MAIN APPLICATION CONTENT AREA                                     */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* FIXED HEADER */}
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-3 sm:px-6 md:px-8 flex items-center justify-between gap-2 sm:gap-4 shrink-0 z-40 shadow-subtle min-w-0">
          {/* Left: Global Search & Security Tag */}
          <div className="flex items-center gap-2 sm:gap-4 flex-1 max-w-2xl min-w-0">
            <div className="relative w-full max-w-md min-w-0">
              <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClick={() => setSearchModalOpen(true)}
                placeholder="Search by Ref ID, Practice Area, Mandate #..."
                className="w-full h-9 pl-9 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] placeholder-[#94A3B8] focus:outline-none focus:border-[#14213D] focus:ring-1 focus:ring-[#14213D] transition truncate"
              />
            </div>
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 bg-[#F1F5F9] rounded border border-[#E2E8F0] whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-[#14213D]">
                ENCRYPTED &bull; RESTRICTED ACCESS (ISO 27001)
              </span>
            </div>
          </div>

          {/* Right: Role Switcher, Notifications & Profile */}
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 border border-amber-300/80 text-xs font-semibold transition"
              title="Open Super Admin Panel"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>Super Admin</span>
            </Link>

            {/* Live Role Switcher Dropdown */}
            <div className="hidden md:flex items-center gap-2 pl-3 pr-2 py-1 bg-[#F8FAFC] rounded border border-[#E2E8F0]">
              <div className="flex flex-col text-right">
                <span className="text-[10px] uppercase font-semibold text-[#64748B]">Active Role Scope</span>
                <select
                  value={activeRole}
                  onChange={(e) => setActiveRole(e.target.value as PlatformRole)}
                  className="bg-transparent text-xs font-semibold text-[#14213D] focus:outline-none cursor-pointer"
                  title="Switch platform role view"
                >
                  <option value="RECRUITER">Recruiter / Senior Consultant</option>
                  <option value="FIRM_USER">Law Firm Hiring Committee</option>
                  <option value="CANDIDATE">Candidate Confidential Portal</option>
                  <option value="COMPLIANCE_OFFICER">Compliance &amp; Ethics Officer</option>
                  <option value="PLATFORM_ADMIN">Platform Administrator</option>
                  <option value="RESEARCH_ANALYST">Research Analyst</option>
                  <option value="ACCOUNT_MANAGER">Client Account Manager</option>
                </select>
              </div>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-1.5 rounded text-[#64748B] hover:text-[#14213D] hover:bg-[#F1F5F9] transition relative"
                title="Notifications"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FF6B5B] text-[9px] font-bold text-white">
                  3
                </span>
              </button>

              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-80 bg-white border border-[#E2E8F0] rounded-lg shadow-elevated p-4 z-50 text-xs"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0] font-semibold text-[#14213D]">
                      <span>Notifications &amp; Alerts</span>
                      <span className="text-[10px] text-[#FF6B5B] font-mono">3 Unread</span>
                    </div>
                    <div className="py-2 space-y-2">
                      <div className="p-2 rounded bg-[#F8FAFC] hover:bg-[#F1F5F9] cursor-pointer transition">
                        <div className="font-semibold text-[#14213D]">Stage 2 Consent Requested</div>
                        <div className="text-[#64748B] text-[11px]">Clifford Chance submitted formal disclosure request for REF-7718.</div>
                        <div className="text-[10px] text-[#94A3B8] mt-1 font-mono">12 minutes ago</div>
                      </div>
                      <div className="p-2 rounded bg-[#F8FAFC] hover:bg-[#F1F5F9] cursor-pointer transition">
                        <div className="font-semibold text-[#14213D]">SRA Adversary Conflict Intercept</div>
                        <div className="text-[#64748B] text-[11px]">Automated adversary flag on MND-8104 White Collar litigation.</div>
                        <div className="text-[10px] text-[#94A3B8] mt-1 font-mono">1 hour ago</div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="h-6 w-px bg-[#E2E8F0]" />

            {/* User Session Profile & Sign Out */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col text-right hidden sm:flex leading-tight">
                <span className="text-xs font-semibold text-[#14213D]">{user?.fullName || 'Eleanor Vance'}</span>
                <span className="text-[11px] text-[#64748B]">{user?.firmName || 'Apex Legal Advisory'}</span>
              </div>
              <button
                onClick={handleLogout}
                className="px-2.5 py-1 rounded border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155] text-xs font-medium transition"
                title="Sign out of confidential session"
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>

        {/* WORKSPACE CANVAS */}
        <main className="flex-1 overflow-y-auto bg-[#F8FAFC]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="w-full"
            >
              {/* VIEW: OVERVIEW (Full Google Stitch 12-Column Split Layout) */}
              {activeView === 'overview' && (
                <div className="flex flex-col w-full">
                  {/* Top Command & Action Bar */}
                  <div className="w-full bg-white px-3 sm:px-6 md:px-8 py-3.5 sm:py-4 border-b border-[#E2E8F0] shadow-2xs">
                    <div className="max-w-[1600px] mx-auto flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 sm:gap-4">
                      <div className="flex flex-col min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">Institutional Governance</span>
                          <span className="text-[#CBD5E1] font-mono">/</span>
                          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-mono text-[#14213D] font-bold">
                            ID: EX-DASH-9042
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1">
                          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#14213D] tracking-tight leading-tight break-words">
                            Executive Placement Dashboard
                          </h1>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F1F5F9] text-[#14213D] text-xs font-semibold whitespace-nowrap border border-[#E2E8F0] shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            <span>Q3 2024 (Active)</span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Action Controls */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:flex-wrap gap-2 sm:gap-2.5 w-full 2xl:w-auto 2xl:self-center shrink-0">
                        <motion.button
                          whileHover={{ scale: 1.015 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={handleExportAuditPack}
                          disabled={exportingAuditPack}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition shadow-2xs border border-[#E2E8F0]/80 disabled:opacity-75 cursor-pointer w-full sm:w-auto text-center"
                        >
                          <span className="text-emerald-700">&check;</span>
                          <span>{exportingAuditPack ? 'Exporting SRA Audit Pack...' : 'Export SRA Audit Pack'}</span>
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.015 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => {
                            setConflictError(null);
                            setConflictSuccess(null);
                            setConflictModalOpen(true);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition shadow-2xs border border-[#E2E8F0]/80 cursor-pointer w-full sm:w-auto text-center"
                        >
                          <svg className="w-3.5 h-3.5 text-[#14213D] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                          </svg>
                          <span>Log Lateral Conflict Check</span>
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.015 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => setMandateModalOpen(true)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition shadow-2xs w-full sm:w-auto text-center"
                        >
                          <span className="text-[#FF6B5B] font-bold">+</span>
                          <span>New Confidential Mandate</span>
                        </motion.button>
                      </div>
                    </div>
                  </div>

              {/* Primary Workspace Canvas */}
              <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 md:px-8 py-4 sm:py-6 flex flex-col gap-4 sm:gap-6 min-w-0">
                {/* Institutional Metrics Overview */}
                <div className="w-full">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 min-[1800px]:grid-cols-7 gap-3.5">
                    {/* Metric 1 */}
                    <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="text-[11px] uppercase tracking-wider font-semibold">Active Mandates</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-mono text-2xl font-bold text-[#14213D]">24</span>
                        <span className="text-[10px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-semibold border border-[#E2E8F0]/60 whitespace-nowrap">
                          Retained
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] mt-1 leading-snug">6 Magic Circle &bull; 12 AmLaw</span>
                    </div>

                    {/* Metric 2 */}
                    <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="text-[11px] uppercase tracking-wider font-semibold">Active Review</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-mono text-2xl font-bold text-[#14213D]">88</span>
                        <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-mono font-semibold whitespace-nowrap">
                          100% Anonymized
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Vetted Equity Partners</span>
                    </div>

                    {/* Metric 3 */}
                    <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="text-[11px] uppercase tracking-wider font-semibold">Advanced Stage</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-mono text-2xl font-bold text-[#14213D]">19</span>
                        <span className="text-[10px] text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded font-mono font-semibold whitespace-nowrap">
                          +3 this wk
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Shortlists Signed-off</span>
                    </div>

                    {/* Metric 4 */}
                    <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="text-[11px] uppercase tracking-wider font-semibold">Interviews</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-mono text-2xl font-bold text-[#14213D]">7</span>
                        <span className="text-[10px] text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono whitespace-nowrap border border-[#E2E8F0]/60">
                          Fortnight
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] mt-1 leading-snug">3 Round-Two &bull; 4 Dinners</span>
                    </div>

                    {/* Metric 5 */}
                    <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="text-[11px] uppercase tracking-wider font-semibold">Pending Consent</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-mono text-2xl font-bold text-[#FF6B5B]">5</span>
                        <span className="text-[10px] text-[#FF6B5B] bg-[#FF6B5B]/10 px-1.5 py-0.5 rounded font-mono font-bold whitespace-nowrap">
                          Action Reqd
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Identity Release Holds</span>
                    </div>

                    {/* Metric 6 */}
                    <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="text-[11px] uppercase tracking-wider font-semibold">Conflict Checks</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-mono text-2xl font-bold text-[#14213D]">{conflictChecks.length}</span>
                        <span className="text-[10px] text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded font-mono font-semibold whitespace-nowrap">
                          SRA / Cleared
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Active Firm Audits</span>
                    </div>

                    {/* Metric 7 */}
                    <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="text-[11px] uppercase tracking-wider font-semibold">YTD Placed</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-mono text-2xl font-bold text-emerald-700">14</span>
                        <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-mono font-semibold whitespace-nowrap">
                          £3.4M Avg
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Total Portable: £47.6M</span>
                    </div>
                  </div>
                </div>

                {/* Editorial Dossier Banner Highlight (Warm Desk Cream #F4EDE0) */}
                <div className="w-full bg-[#F4EDE0] rounded-lg p-4 sm:p-5 border border-[#E2D9CB] shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="p-2 bg-white rounded text-[#14213D] shadow-xs shrink-0 mt-0.5">
                      <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#14213D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] uppercase font-bold text-[#14213D] tracking-wider font-mono">
                          High Confidentiality Protocol
                        </span>
                        <span className="font-mono text-xs text-[#64748B]">SEC-AMLAW-2024-V3</span>
                      </div>
                      <p className="font-serif text-sm sm:text-base text-[#14213D] italic mt-1 leading-relaxed">
                        &ldquo;Lateral transitions in AmLaw 25 UK/US Private Equity Practices require dual-anonymized book evaluation before disclosure of lead mandates.&rdquo;
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-start xl:self-center text-xs text-[#64748B] pt-2 xl:pt-0 border-t xl:border-t-0 border-[#E2D9CB]/60">
                    <span className="break-words sm:whitespace-nowrap">Last SRA Compliance Run: Today, 08:30 GMT</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                  </div>
                </div>

                {/* ------------------------------------------------------------- */}
                {/* ROW 1: Full-Width Active Partner Mandates Pipeline            */}
                {/* ------------------------------------------------------------- */}
                <div className="w-full bg-white rounded-lg p-3.5 sm:p-5 border border-[#E2E8F0] shadow-sm min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-[#E2E8F0] gap-3">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D] leading-snug break-words">
                        Active Partner Mandates Pipeline
                      </h2>
                      <span className="text-[11px] font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#E2E8F0]/60 whitespace-nowrap shrink-0">
                        6 Shown / 24 Total
                      </span>
                    </div>
                    <div className="flex items-center self-start sm:self-auto shrink-0 w-full sm:w-auto">
                      <button
                        onClick={(e) => handleNavSelect('mandates', e)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-semibold text-[#14213D] transition border border-[#E2E8F0]/60 whitespace-nowrap shadow-2xs w-full sm:w-auto"
                      >
                        <span>View All Mandates</span>
                        <span>&rarr;</span>
                      </button>
                    </div>
                  </div>

                  {/* Data Table */}
                  <div className="overflow-x-auto mt-3.5 border border-[#E2E8F0] rounded-lg">
                    <table className="w-full text-left text-xs border-collapse min-w-[760px] lg:min-w-0">
                      <thead>
                        <tr className="bg-[#F1F5F9] text-[#64748B] uppercase tracking-wider text-[11px] font-semibold border-b border-[#E2E8F0]">
                          <th className="py-2.5 px-3 rounded-tl whitespace-nowrap w-[120px]">Mandate Ref</th>
                          <th className="py-2.5 px-3 whitespace-nowrap min-w-[200px]">Target Practice</th>
                          <th className="py-2.5 px-3 whitespace-nowrap w-[130px]">Client Firm Tier</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap w-[120px]">Required Book</th>
                          <th className="py-2.5 px-3 text-center whitespace-nowrap w-[85px]">Candidates</th>
                          <th className="py-2.5 px-3 whitespace-nowrap w-[130px]">Current Stage</th>
                          <th className="py-2.5 px-3 rounded-tr text-right whitespace-nowrap w-[130px]">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {mandates.map((mnd) => (
                          <tr key={mnd.ref} className="hover:bg-[#F8FAFC] transition">
                            <td className="py-2.5 px-3 font-mono font-semibold text-[#14213D] whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${mnd.dot} shrink-0`} />
                                <span>{mnd.ref}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-[#14213D] whitespace-nowrap">{mnd.practice}</div>
                              <div className="text-[11px] text-[#64748B] whitespace-nowrap mt-0.5">{mnd.sub}</div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="inline-block px-2 py-0.5 rounded bg-[#F1F5F9] text-[11px] font-medium text-[#14213D] border border-[#E2E8F0]/60 whitespace-nowrap">
                                {mnd.tier}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#14213D] whitespace-nowrap">
                              {mnd.book}
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <span className="inline-block px-2.5 py-0.5 rounded bg-blue-100 text-blue-900 font-bold font-mono text-[11px]">
                                {mnd.candidatesCount}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="text-[11px] font-medium text-[#14213D] whitespace-nowrap">{mnd.stage}</span>
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <span className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded whitespace-nowrap ${mnd.statusClass}`}>
                                {mnd.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Table Bottom Bar */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pt-3 mt-2.5 border-t border-[#E2E8F0] text-xs text-[#64748B] gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                      <span className="break-words">All 6 active rows audited under ISO 27001 data-redaction policies.</span>
                    </div>
                    <span className="text-[11px] font-mono text-[#94A3B8] shrink-0">Page 1 of 4</span>
                  </div>
                </div>

                {/* ------------------------------------------------------------- */}
                {/* ROW 2: Sensitive Clearances & Interviews & Strategy           */}
                {/* ------------------------------------------------------------- */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-start">
                  {/* Sensitive Clearances Card */}
                  <div className="bg-white rounded-lg p-3.5 sm:p-5 border border-[#E2E8F0] shadow-sm min-w-0">
                    <div className="flex flex-wrap items-center justify-between pb-3.5 border-b border-[#E2E8F0] gap-2">
                      <h3 className="font-serif text-base font-bold text-[#14213D] leading-none">
                        Sensitive Clearances
                      </h3>
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-red-100 text-red-800 border border-red-200 shrink-0">
                        2 Action Flags
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 mt-3.5">
                      {/* Sensitive Item 1 */}
                      <div className="p-3 sm:p-3.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-2.5 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] uppercase font-bold text-[#F4A261] font-mono">
                            Consent Disclosure Request
                          </span>
                          <span className="text-[10px] font-mono text-[#64748B] bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0] shrink-0">
                            T-MINUS 4h
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] leading-relaxed break-words">
                          Candidate <span className="font-mono font-semibold bg-[#F1F5F9] px-1 py-0.5 rounded text-[#14213D]">REF-7718</span> has cleared blind screen. Requesting formal identity release to:
                        </p>
                        <div className="p-2 rounded bg-white border border-[#E2E8F0] text-xs font-semibold text-[#14213D] flex flex-col sm:flex-row justify-between sm:items-center gap-1 min-w-0">
                          <span className="break-words">Freshfields Bruckhaus Deringer</span>
                          <span className="text-[10px] text-[#64748B] font-normal shrink-0">London M&amp;A Exec</span>
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-1">
                          <button
                            onClick={() => {
                              setSelectedCandidateRef('REF-7718');
                              setActiveView('candidate-profile');
                            }}
                            className="flex-1 h-8 px-3 rounded bg-[#14213D] text-white text-xs font-semibold hover:bg-[#000A24] transition shadow-2xs whitespace-nowrap text-center"
                          >
                            Review &amp; Authorize
                          </button>
                          <button className="h-8 px-3.5 rounded border border-[#E2E8F0] bg-white text-xs font-medium text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#14213D] transition whitespace-nowrap text-center">
                            Defer
                          </button>
                        </div>
                      </div>

                      {/* Sensitive Item 2 */}
                      <div className="p-3 sm:p-3.5 rounded bg-red-50/70 border border-red-200/90 flex flex-col gap-2 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] uppercase font-bold text-red-800 font-mono">
                            SRA Clearance Intercept
                          </span>
                          <span className="text-[10px] font-mono text-red-700 font-bold bg-white px-1.5 py-0.5 rounded border border-red-200 shrink-0">
                            MND-8104
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] leading-relaxed break-words">
                          Adversary conflict flagged for <strong className="text-[#14213D]">Kirkland &amp; Ellis</strong> on active White Collar litigation matter.
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#64748B] pt-1.5 border-t border-red-200/60">
                          <span className="text-[11px] font-medium text-[#64748B]">Ethical Wall Audit Pending</span>
                          <button
                            onClick={(e) => handleNavSelect('conflicts', e)}
                            className="font-semibold text-[#14213D] hover:underline text-xs"
                          >
                            Open Legal Memo &rarr;
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Upcoming Partner Interviews & Strategy Meetings */}
                  <div className="bg-white rounded-lg p-3.5 sm:p-5 border border-[#E2E8F0] shadow-sm min-w-0">
                    <div className="flex flex-wrap items-center justify-between pb-3.5 border-b border-[#E2E8F0] gap-2">
                      <h3 className="font-serif text-base font-bold text-[#14213D] leading-none">
                        Interviews &amp; Strategy
                      </h3>
                      <span className="text-[10px] font-mono font-semibold text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#E2E8F0]/60 shrink-0">
                        7 Scheduled
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 mt-3.5">
                      <div className="p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-1.5 hover:border-[#CBD5E1] transition-colors min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-[#14213D]">Tomorrow, 19:30 GMT</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] font-mono font-bold text-[#475569] shrink-0">
                            DINNER
                          </span>
                        </div>
                        <div className="text-xs font-medium text-[#14213D] leading-snug break-words">
                          Candidate REF-9021 &times; AmLaw 20 Managing Partner
                        </div>
                        <div className="flex flex-wrap items-center justify-between text-[#64748B] text-[11px] pt-1 border-t border-[#E2E8F0]/60 gap-1">
                          <span className="truncate pr-2 max-w-[200px] sm:max-w-none">Private Dining Room, The Ned (London)</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold shrink-0">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>NDAs Signed</span>
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-1.5 hover:border-[#CBD5E1] transition-colors min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-[#14213D]">Thu 12 Sep, 14:00 EST</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] font-mono font-bold text-[#475569] shrink-0">
                            ROUND 2
                          </span>
                        </div>
                        <div className="text-xs font-medium text-[#14213D] leading-snug break-words">
                          Candidate REF-6419 &times; Practice Steering Committee
                        </div>
                        <div className="flex flex-wrap items-center justify-between text-[#64748B] text-[11px] pt-1 border-t border-[#E2E8F0]/60 gap-1">
                          <span className="truncate pr-2 max-w-[200px] sm:max-w-none">Encrypted Zoom Vault (ID #4992)</span>
                          <span className="font-mono text-[10px] text-[#64748B] bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0] shrink-0">
                            AES-256
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-1.5 hover:border-[#CBD5E1] transition-colors min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-[#14213D]">Fri 13 Sep, 08:30 BST</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] font-mono font-bold text-[#475569] shrink-0">
                            BREAKFAST
                          </span>
                        </div>
                        <div className="text-xs font-medium text-[#14213D] leading-snug break-words">
                          Candidate REF-3301 &times; Magic Circle Senior Partner
                        </div>
                        <div className="flex flex-wrap items-center justify-between text-[#64748B] text-[11px] pt-1 border-t border-[#E2E8F0]/60 gap-1">
                          <span className="truncate pr-2 max-w-[200px] sm:max-w-none">Clifford Chance Executive Suite</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold shrink-0">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>Audited</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ------------------------------------------------------------- */}
                {/* ROW 3: Mandate Stage Progression & Immutable Audit Log        */}
                {/* ------------------------------------------------------------- */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
                  {/* Mandate Stage Progression Model */}
                  <div className="lg:col-span-8 min-w-0">
                    <div className="bg-white rounded-lg p-3.5 sm:p-5 border border-[#E2E8F0] shadow-sm min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-[#E2E8F0]">
                        <div className="flex flex-col min-w-0">
                          <h3 className="font-serif text-base font-bold text-[#14213D] leading-snug break-words">
                            Mandate Stage Progression Model
                          </h3>
                          <span className="text-xs text-[#64748B] mt-1 break-words">
                            Lateral Equity Partner Placement Protocol (Strict Standard Flow)
                          </span>
                        </div>
                        <span className="font-mono text-xs text-[#64748B] bg-[#F1F5F9] px-2.5 py-1 rounded border border-[#E2E8F0]/60 whitespace-nowrap self-start sm:self-center shrink-0">
                          24 Mandates Distributed
                        </span>
                      </div>

                      {/* 6-Stage Step Track */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-2.5 mt-4">
                        <div className="flex flex-col justify-between p-2.5 sm:p-3 rounded bg-[#F1F5F9] border border-[#E2E8F0] min-h-[105px] sm:min-h-[110px]">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono font-bold text-[#64748B]">01</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            </div>
                            <span className="text-xs font-bold text-[#14213D] block mt-1.5 truncate">Sourcing</span>
                            <span className="text-[11px] text-[#64748B] leading-tight block truncate">Blind outreach</span>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] flex items-baseline justify-between text-xs">
                            <span className="font-bold text-[#14213D]">5</span>
                            <span className="text-[10px] text-[#64748B]">mandates</span>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between p-2.5 sm:p-3 rounded bg-[#F1F5F9] border border-[#E2E8F0] min-h-[105px] sm:min-h-[110px]">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono font-bold text-[#64748B]">02</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            </div>
                            <span className="text-xs font-bold text-[#14213D] block mt-1.5 truncate">Staged NDA</span>
                            <span className="text-[11px] text-[#64748B] leading-tight block truncate">Two-way escrow</span>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] flex items-baseline justify-between text-xs">
                            <span className="font-bold text-[#14213D]">6</span>
                            <span className="text-[10px] text-[#64748B]">mandates</span>
                          </div>
                        </div>

                        {/* Active Stage Highlight */}
                        <div className="flex flex-col justify-between p-2.5 sm:p-3 rounded bg-[#14213D] text-white shadow-sm min-h-[105px] sm:min-h-[110px] border border-[#14213D]">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono font-bold text-[#FF6B5B] truncate">03 ACTIVE</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                            </div>
                            <span className="text-xs font-bold text-white block mt-1.5 truncate">Portability Audit</span>
                            <span className="text-[11px] text-[#CBD5E1] leading-tight block truncate">Book verifications</span>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-white/20 flex items-baseline justify-between text-xs">
                            <span className="font-bold text-white">7</span>
                            <span className="text-[10px] text-[#CBD5E1]">mandates</span>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between p-2.5 sm:p-3 rounded bg-[#F1F5F9] border border-[#E2E8F0] min-h-[105px] sm:min-h-[110px]">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono font-bold text-[#64748B]">04</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                            </div>
                            <span className="text-xs font-bold text-[#14213D] block mt-1.5 truncate">Formal Conflict</span>
                            <span className="text-[11px] text-[#64748B] leading-tight block truncate">SRA &amp; Bar check</span>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] flex items-baseline justify-between text-xs">
                            <span className="font-bold text-[#14213D]">3</span>
                            <span className="text-[10px] text-[#64748B]">mandates</span>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between p-2.5 sm:p-3 rounded bg-[#F1F5F9] border border-[#E2E8F0] min-h-[105px] sm:min-h-[110px]">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono font-bold text-[#64748B]">05</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-[#64748B]" />
                            </div>
                            <span className="text-xs font-bold text-[#14213D] block mt-1.5 truncate">Board Vote</span>
                            <span className="text-[11px] text-[#64748B] leading-tight block truncate">Senior committee</span>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] flex items-baseline justify-between text-xs">
                            <span className="font-bold text-[#14213D]">2</span>
                            <span className="text-[10px] text-[#64748B]">mandates</span>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between p-2.5 sm:p-3 rounded bg-[#F1F5F9] border border-[#E2E8F0] min-h-[105px] sm:min-h-[110px]">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono font-bold text-[#64748B]">06</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            </div>
                            <span className="text-xs font-bold text-[#14213D] block mt-1.5 truncate">Offer Signed</span>
                            <span className="text-[11px] text-[#64748B] leading-tight block truncate">Execution pack</span>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] flex items-baseline justify-between text-xs">
                            <span className="font-bold text-[#14213D]">1</span>
                            <span className="text-[10px] text-[#64748B]">mandate</span>
                          </div>
                        </div>
                      </div>

                      {/* Mini Bar Visualization / Audit Integrity Index */}
                      <div className="mt-4 p-3.5 sm:p-4 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
                        <div className="flex flex-col max-w-sm min-w-0">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                            Audit Integrity Index
                          </span>
                          <span className="font-serif text-base sm:text-lg font-bold text-[#14213D] mt-0.5 break-words">
                            99.4% Regulatory Adherence
                          </span>
                          <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed break-words">
                            Zero un-redacted book leaks recorded over 38 consecutive placements.
                          </p>
                        </div>
                        <div className="flex items-end gap-2 sm:gap-2.5 h-12 shrink-0 self-start md:self-auto overflow-x-auto max-w-full">
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-5 bg-[#CBD5E1] h-7 rounded-t" />
                            <span className="text-[10px] text-[#64748B] font-mono">S1</span>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-5 bg-[#CBD5E1] h-9 rounded-t" />
                            <span className="text-[10px] text-[#64748B] font-mono">S2</span>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-5 bg-[#14213D] h-12 rounded-t" />
                            <span className="text-[10px] text-[#14213D] font-mono font-bold">S3</span>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-5 bg-[#64748B] h-5 rounded-t" />
                            <span className="text-[10px] text-[#64748B] font-mono">S4</span>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-5 bg-[#64748B] h-4 rounded-t" />
                            <span className="text-[10px] text-[#64748B] font-mono">S5</span>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-5 bg-emerald-600 h-3 rounded-t" />
                            <span className="text-[10px] text-[#64748B] font-mono">S6</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Immutable Audit Log Feed */}
                  <div className="lg:col-span-4 min-w-0">
                    <div className="bg-white rounded-lg p-3.5 sm:p-5 border border-[#E2E8F0] shadow-sm min-w-0">
                      <div className="flex flex-wrap items-center justify-between pb-3.5 border-b border-[#E2E8F0] gap-2">
                        <h3 className="font-serif text-base font-bold text-[#14213D] leading-none">
                          Immutable Audit Log
                        </h3>
                        <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-bold border border-emerald-200 shrink-0">
                          SYNCED
                        </span>
                      </div>

                      <div className="flex flex-col gap-2 mt-3.5 font-mono text-xs">
                        {auditLogs.slice(0, 4).map((log, idx) => (
                          <div key={idx} className="p-2 sm:p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-1 hover:border-[#CBD5E1] transition-colors min-w-0">
                            <div className="flex items-center justify-between text-[#64748B] text-[10px] gap-1">
                              <span className="whitespace-nowrap">{log.time}</span>
                              <span className="bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0] whitespace-nowrap truncate max-w-[120px]">{log.hash}</span>
                            </div>
                            <div className={`font-bold text-[11px] break-words ${log.isAlert ? 'text-red-800' : 'text-[#14213D]'}`}>{log.event}</div>
                            <div className="text-[11px] text-[#64748B] leading-snug break-words">
                              {log.desc}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3.5 pt-2.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                        <span className="font-mono text-[11px] text-[#94A3B8]">Genesis Block #4492</span>
                        <button
                          onClick={(e) => handleNavSelect('audit-logs', e)}
                          className="font-semibold text-[#14213D] hover:underline text-xs"
                        >
                          Verify Merkle Tree &rarr;
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: FIRMS */}
          {activeView === 'firms' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#14213D]">Enrolled Law Firms</h2>
                  <p className="text-xs text-[#64748B]">AmLaw 50 and Magic Circle partner retaining agreements.</p>
                </div>
                <button className="px-4 py-2 bg-[#14213D] text-white rounded text-xs font-semibold hover:bg-[#000A24] transition">
                  + Register Law Firm
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {FIXTURE_FIRMS.map((firm) => (
                  <div key={firm.id} className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#14213D] text-white">
                          {firm.tier}
                        </span>
                        <h3 className="text-base font-bold text-[#14213D] mt-2">{firm.name}</h3>
                        <div className="text-xs text-[#64748B]">{firm.headquarters}</div>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#FF6B5B]">{firm.activeMandatesCount} Mandates</span>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Partnership Size:</span>
                        <span className="font-semibold text-[#14213D]">{firm.partnerCount} Equity &amp; Salaried</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Model:</span>
                        <span className="font-semibold text-[#14213D] text-right">{firm.compensationModel}</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="text-[10px] uppercase font-bold text-[#94A3B8] mb-1.5">Key Practice Strengths</div>
                      <div className="flex flex-wrap gap-1.5">
                        {firm.keyPractices.map((prac, i) => (
                          <span key={i} className="px-2 py-0.5 rounded text-[11px] bg-[#F1F5F9] border border-[#E2E8F0] text-[#14213D] font-medium">
                            {prac}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0]">
                      <button
                        onClick={() => setActiveView('mandates')}
                        className="w-full py-2 rounded border border-[#E2E8F0] hover:border-[#14213D] text-xs font-semibold text-[#14213D] transition"
                      >
                        View Active Firm Mandates
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW: CANDIDATES */}
          {activeView === 'candidates' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold font-mono uppercase bg-emerald-100 text-emerald-800 rounded">
                      Stage 1 Discovery
                    </span>
                    <span className="text-xs text-[#64748B] font-mono">100% Anonymised</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#14213D] mt-1">Lateral Candidate Discovery</h2>
                  <p className="text-xs text-[#64748B]">All candidate names and current firms are cryptographically obscured.</p>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-[#E2E8F0] shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] uppercase font-semibold">
                        <th className="p-4 whitespace-nowrap">Reference ID</th>
                        <th className="p-4 whitespace-nowrap">Seniority &amp; PQE</th>
                        <th className="p-4 min-w-[220px]">Primary Practice &amp; Sectors</th>
                        <th className="p-4 whitespace-nowrap">Target Location</th>
                        <th className="p-4 whitespace-nowrap">Portable Book</th>
                        <th className="p-4 whitespace-nowrap">Evidence Level</th>
                        <th className="p-4 whitespace-nowrap">Match Fit</th>
                        <th className="p-4 text-right whitespace-nowrap min-w-[120px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {FIXTURE_CANDIDATES.map((cand) => (
                        <tr key={cand.id} className="hover:bg-[#F8FAFC] transition">
                          <td className="p-4 font-mono font-bold text-[#14213D] whitespace-nowrap">{cand.refCode}</td>
                          <td className="p-4 whitespace-nowrap">
                            <div className="font-semibold text-[#14213D]">{cand.seniority}</div>
                            <div className="text-[#64748B] text-[11px]">{cand.pqe} PQE</div>
                          </td>
                          <td className="p-4">
                            <div className="font-semibold text-[#14213D]">{cand.primaryPractice}</div>
                            <div className="text-[#64748B] text-[11px] truncate max-w-xs">{cand.sectors.join(', ')}</div>
                          </td>
                          <td className="p-4 text-[#334155] whitespace-nowrap">{cand.targetLocation}</td>
                          <td className="p-4 font-mono font-semibold text-[#14213D] whitespace-nowrap">{cand.portableBookRange}</td>
                          <td className="p-4 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border ${getEvidenceBadge(cand.portabilityEvidence)}`}>
                              {cand.portabilityEvidence}
                            </span>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#14213D]">{cand.matchScore}%</span>
                              <div className="w-12 bg-[#F1F5F9] h-1.5 rounded-full overflow-hidden">
                                <div className="bg-[#14213D] h-full" style={{ width: `${cand.matchScore}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-right whitespace-nowrap">
                            <button
                              onClick={() => {
                                setSelectedCandidateRef(cand.refCode);
                                setActiveView('candidate-profile');
                              }}
                              className="px-3 py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition whitespace-nowrap inline-flex items-center justify-center"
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

          {/* VIEW: CANDIDATE PROFILE & BRIEF */}
          {activeView === 'candidate-profile' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
              <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#14213D] px-2.5 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0]">
                      {selectedCandidate.refCode}
                    </span>
                    <span className="text-xs text-[#64748B]">&bull;</span>
                    <span className="text-xs font-semibold text-[#64748B]">{selectedCandidate.mobilityStatus}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#14213D] mt-1">
                    Candidate Brief: {selectedCandidate.seniority} ({selectedCandidate.pqe})
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {selectedCandidate.primaryPractice} &bull; Target Location: {selectedCandidate.targetLocation}
                  </p>
                </div>

                {/* Partitioned Stage 2 Identity Disclosure Lock */}
                <div className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] max-w-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-[#14213D] uppercase font-mono">Stage 2 Identity Lock</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mb-2.5">
                    {stage2ConsentGranted
                      ? 'Consent granted by candidate. Full verified identity and references unlocked for hiring committee.'
                      : 'Full legal name and firm affiliation require candidate consent and executed bilateral NDA.'}
                  </p>
                  <button
                    onClick={() => setStage2ConsentGranted(!stage2ConsentGranted)}
                    className={`w-full py-1.5 px-3 rounded text-xs font-semibold transition ${
                      stage2ConsentGranted
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-[#14213D] text-white hover:bg-[#000A24]'
                    }`}
                  >
                    {stage2ConsentGranted ? 'Consent Granted (Revoke)' : 'Request Candidate Consent'}
                  </button>
                </div>
              </div>

              {stage2ConsentGranted && (
                <div className="p-4 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-950 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-mono uppercase font-bold tracking-wider text-emerald-800">
                      Disclosed Legal Identity (Audit Logged)
                    </div>
                    <div className="text-base font-bold mt-0.5">Adv. Charles Worthington KC</div>
                    <div className="text-xs text-emerald-800">Senior Equity Partner &bull; AmLaw 25 London Corporate Practice</div>
                  </div>
                  <div className="text-xs font-mono text-emerald-800 bg-emerald-100/80 px-3 py-1.5 rounded border border-emerald-200">
                    NDA Executed: 2026-02-18 &bull; Authorization: LP-AUTH-8821
                  </div>
                </div>
              )}

              {/* Verified Matters */}
              <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-3">
                <h3 className="font-serif text-lg font-bold text-[#14213D]">Representative Public Transactions &amp; Matters</h3>
                <div className="space-y-2.5">
                  {selectedCandidate.verifiedMatters.map((matter, idx) => (
                    <div key={idx} className="p-4 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#14213D]">{matter.year}</span>
                          <span className="text-xs font-bold text-[#14213D]">{matter.title}</span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">{matter.nature}</p>
                      </div>
                      <div className="font-mono font-bold text-xs text-[#14213D] bg-white px-2.5 py-1 rounded border border-[#E2E8F0] shrink-0">
                        {matter.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Deliberations */}
              <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-3">
                <h3 className="font-serif text-lg font-bold text-[#14213D]">Committee Deliberation &amp; Observations</h3>
                <div className="space-y-2">
                  {committeeNotes.map((note, i) => (
                    <div key={i} className="p-3 rounded bg-[#F8FAFC] text-xs text-[#334155] border border-[#E2E8F0]">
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
                    className="flex-1 px-3 py-2 rounded border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#14213D]"
                  />
                  <button
                    onClick={() => {
                      if (!newNoteInput.trim()) return;
                      setCommitteeNotes([...committeeNotes, `${newNoteInput.trim()} (${roleConfig.name})`]);
                      setNewNoteInput('');
                    }}
                    className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition"
                  >
                    Record Note
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: MANDATES */}
          {activeView === 'mandates' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#14213D]">Active Partner Mandates</h2>
                  <p className="text-xs text-[#64748B]">Executive search briefs from retained law firm clients.</p>
                </div>
                <button
                  onClick={() => {
                    if (!['PLATFORM_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER', 'FIRM_USER'].includes(activeRole)) {
                      alert(`Access restricted: Role '${activeRole}' does not have permission to create retained mandates.`);
                      return;
                    }
                    setMandateFormError(null);
                    setMandateFormSuccess(null);
                    setMandateModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition"
                >
                  + New Retained Mandate
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {mandates.map((mnd) => (
                  <div key={mnd.ref} className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
                    <div className="flex justify-between items-start">
                      <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${mnd.statusClass}`}>
                        {mnd.status}
                      </span>
                      <span className="text-xs font-mono text-[#64748B]">{mnd.ref}</span>
                    </div>

                    <div>
                      <h3 className="font-serif text-base font-bold text-[#14213D]">{mnd.practice}</h3>
                      <div className="text-xs text-[#64748B] font-medium mt-0.5">{mnd.sub}</div>
                      <div className="text-xs text-[#94A3B8]">{mnd.tier}</div>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Required Book:</span>
                        <span className="font-mono font-bold text-[#14213D]">{mnd.book}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Current Stage:</span>
                        <span className="font-semibold text-[#14213D]">{mnd.stage}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                      <span className="text-xs font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {mnd.candidatesCount} Matched Candidates
                      </span>
                      <button
                        onClick={() => setActiveView('matching')}
                        className="text-xs font-bold text-[#14213D] hover:underline"
                      >
                        Review Shortlist &rarr;
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW: MATCHING & SHORTLISTING */}
          {activeView === 'matching' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#14213D]">Explainable Matching &amp; Recruiter Approval</h2>
                <p className="text-xs text-[#64748B]">
                  FR-2.5 Compliance: Rules-based match scoring with transparent criteria breakdown, gap notes, and explicit recruiter sign-off.
                </p>
              </div>

              <div className="space-y-4">
                {FIXTURE_CANDIDATES.map((cand) => (
                  <div key={cand.id} className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-[#14213D]">{cand.refCode}</span>
                          <span className="text-xs text-[#64748B]">&bull;</span>
                          <span className="text-xs font-semibold text-[#14213D]">{cand.seniority} ({cand.pqe})</span>
                        </div>
                        <div className="text-sm font-bold text-[#14213D] mt-0.5">{cand.primaryPractice}</div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-xl font-bold font-serif text-[#14213D]">{cand.matchScore}%</div>
                          <div className="text-[10px] text-[#64748B] uppercase font-mono">Weighted Fit Score</div>
                        </div>
                        <button
                          onClick={() =>
                            setRecruiterApproved((prev) => ({
                              ...prev,
                              [cand.refCode]: !prev[cand.refCode],
                            }))
                          }
                          className={`px-4 py-2 rounded text-xs font-semibold transition ${
                            recruiterApproved[cand.refCode]
                              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                              : 'bg-[#FF6B5B] text-white hover:bg-[#FA5846]'
                          }`}
                        >
                          {recruiterApproved[cand.refCode] ? '✓ Recruiter Approved (FR-2.5)' : 'Pending Approval'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-[#E2E8F0] text-xs">
                      <div className="p-2.5 rounded bg-[#F8FAFC]">
                        <div className="text-[#64748B] text-[11px]">Practice Fit (30%)</div>
                        <div className="font-bold text-[#14213D] mt-1">96% Match</div>
                      </div>
                      <div className="p-2.5 rounded bg-[#F8FAFC]">
                        <div className="text-[#64748B] text-[11px]">Sector Fit (20%)</div>
                        <div className="font-bold text-[#14213D] mt-1">88% Match</div>
                      </div>
                      <div className="p-2.5 rounded bg-[#F8FAFC]">
                        <div className="text-[#64748B] text-[11px]">PQE Fit (15%)</div>
                        <div className="font-bold text-[#14213D] mt-1">100% Target</div>
                      </div>
                      <div className="p-2.5 rounded bg-[#F8FAFC]">
                        <div className="text-[#64748B] text-[11px]">Location (15%)</div>
                        <div className="font-bold text-[#14213D] mt-1">100% Onsite</div>
                      </div>
                      <div className="p-2.5 rounded bg-[#F8FAFC]">
                        <div className="text-[#64748B] text-[11px]">Portability (20%)</div>
                        <div className="font-bold text-[#14213D] mt-1">94% Audited</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW: PORTABILITY */}
          {activeView === 'portability' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#14213D]">10-Dimension Partner Portability Model</h2>
                  <p className="text-xs text-[#64748B]">
                    Rigorous evidence-labeled methodology evaluating real portable revenue, team following, and transition risks.
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-white p-1 rounded border border-[#E2E8F0]">
                  <button
                    onClick={() => setPortabilityScenario('conservative')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                      portabilityScenario === 'conservative'
                        ? 'bg-[#14213D] text-white'
                        : 'text-[#64748B] hover:text-[#14213D]'
                    }`}
                  >
                    Conservative (75%)
                  </button>
                  <button
                    onClick={() => setPortabilityScenario('expected')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                      portabilityScenario === 'expected'
                        ? 'bg-[#14213D] text-white'
                        : 'text-[#64748B] hover:text-[#14213D]'
                    }`}
                  >
                    Expected (100%)
                  </button>
                  <button
                    onClick={() => setPortabilityScenario('optimistic')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                      portabilityScenario === 'optimistic'
                        ? 'bg-[#14213D] text-white'
                        : 'text-[#64748B] hover:text-[#14213D]'
                    }`}
                  >
                    Optimistic (115%)
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <div className="text-xs text-[#64748B] uppercase font-semibold">Evaluated Candidate</div>
                    <div className="font-serif text-lg font-bold text-[#14213D] mt-1">
                      {selectedCandidate.refCode} ({selectedCandidate.seniority})
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5">{selectedCandidate.primaryPractice}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748B] uppercase font-semibold">Scenario Realization Target</div>
                    <div className="font-mono text-2xl font-bold text-[#14213D] mt-1">
                      £{(5.2 * getScenarioMultiplier()).toFixed(2)}M Projected
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5">Base audited range: £4.5M – £6.0M</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748B] uppercase font-semibold">Evidence Confidence Index</div>
                    <div className="font-mono text-2xl font-bold text-emerald-700 mt-1 whitespace-nowrap">91.2 / 100</div>
                    <div className="text-xs text-[#64748B] mt-0.5">6 Dimensions certified by audit</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden shadow-sm">
                <div className="p-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex justify-between items-center text-xs">
                  <span className="font-bold text-[#14213D]">10 Comprehensive Portability Dimensions</span>
                  <span className="text-[#64748B] font-mono">5 Evidence Tiers: Verified &bull; Candidate &bull; Firm &bull; Estimated &bull; Unverified</span>
                </div>
                <div className="divide-y divide-[#E2E8F0]">
                  {selectedCandidate.portabilityMetrics.map((item, idx) => (
                    <div key={idx} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition">
                      <div className="space-y-1 max-w-lg">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#94A3B8]">0{idx + 1}</span>
                          <span className="text-xs font-bold text-[#14213D]">{item.dimension}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border ${getEvidenceBadge(item.evidence)}`}>
                            {item.evidence}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B]">{item.notes}</p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="w-32 bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                          <div className="bg-[#14213D] h-full" style={{ width: `${item.score}%` }} />
                        </div>
                        <span className="font-mono font-bold text-xs text-[#14213D] w-20 text-right whitespace-nowrap shrink-0">
                          {item.score} / 100
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW: INTERVIEWS, CONSENT, CONFLICTS, ANALYTICS, MESSAGES, AUDIT-LOGS, SETTINGS */}
          {activeView === 'interviews' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#14213D]">Lateral Interview Pipeline</h2>
              <p className="text-xs text-[#64748B]">Multi-stage partner screening and committee dinners.</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-lg border border-[#E2E8F0] shadow-sm space-y-2">
                  <span className="text-[10px] font-mono font-bold bg-[#14213D] text-white px-2 py-0.5 rounded">DINNER</span>
                  <div className="font-bold text-sm text-[#14213D]">Candidate REF-7718 &times; Clifford Chance</div>
                  <div className="text-xs text-[#64748B]">Private Dining Room, The Ned (London)</div>
                  <div className="text-[11px] text-emerald-700 font-semibold pt-2 border-t border-[#E2E8F0]">&check; Bilateral NDAs Sealed</div>
                </div>
              </div>
            </div>
          )}

          {activeView === 'consent-nda' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#14213D]">Consent &amp; NDA Governance Register</h2>
              <p className="text-xs text-[#64748B]">DPDP Act 2023 &amp; SRA compliance tracking.</p>
              <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 shadow-sm text-xs">
                <div className="flex justify-between items-center py-2 border-b border-[#E2E8F0]">
                  <span className="font-mono font-bold text-[#14213D]">AUTH-2026-091 &bull; REF-7718</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold font-mono text-[10px]">EXECUTED &amp; SEALED</span>
                </div>
              </div>
            </div>
          )}

          {activeView === 'conflicts' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#14213D]">Confidential Conflict Checks &amp; Ethical Walls</h2>
                  <p className="text-xs text-[#64748B]">Automated adverse party screening against active firm matters under SRA Standards &amp; Regulations 2019.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConflictError(null);
                    setConflictSuccess(null);
                    setConflictModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-[#14213D] text-white text-xs font-semibold rounded hover:bg-[#000A24] transition shadow-2xs flex items-center gap-1.5 self-start sm:self-auto shrink-0"
                >
                  <span className="text-[#FF6B5B] font-bold">+</span>
                  <span>Log Lateral Conflict Check</span>
                </button>
              </div>

              <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-3">
                {conflictChecks.map((check) => (
                  <div
                    key={check.id}
                    className="p-3.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs hover:border-[#CBD5E1] transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-mono font-bold text-[#14213D]">{check.referenceCode}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] font-mono text-[#475569]">
                          Mandate: {check.mandateId}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] font-mono text-[#475569]">
                          Candidate: {check.candidateRef}
                        </span>
                        <span className="text-[11px] font-semibold text-[#14213D]">{check.practiceArea}</span>
                      </div>
                      <div className="text-[#334155] text-xs">
                        <strong className="text-[#14213D]">Adverse Parties Screened:</strong>{' '}
                        {Array.isArray(check.adverseParties) ? check.adverseParties.join(', ') : check.adverseParties}
                      </div>
                      {check.notes && (
                        <div className="text-[11px] text-[#64748B] italic leading-snug">
                          {check.notes}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 self-end md:self-auto">
                      <span className="font-mono text-[10px] text-[#94A3B8]">
                        HASH: {check.auditHash ? check.auditHash.slice(0, 8) + '...' : '8f9b...'}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border whitespace-nowrap ${
                          check.status === 'CLEARED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : check.status === 'POTENTIAL_ADVERSE_CONFLICT'
                            ? 'bg-red-50 text-red-800 border-red-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {check.status === 'CLEARED'
                          ? 'CLEARED'
                          : check.status === 'POTENTIAL_ADVERSE_CONFLICT'
                          ? 'ADVERSE CONFLICT'
                          : check.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeView === 'analytics' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#14213D]">Lateral Placement Market Intelligence</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
                  <div className="text-xs font-semibold text-[#64748B] uppercase">Average Time to Hire</div>
                  <div className="font-mono text-3xl font-bold text-[#14213D] mt-1">64 Days</div>
                </div>
                <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
                  <div className="text-xs font-semibold text-[#64748B] uppercase">365-Day Retention Rate</div>
                  <div className="font-mono text-3xl font-bold text-emerald-700 mt-1">96.2%</div>
                </div>
              </div>
            </div>
          )}

          {activeView === 'messages' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#14213D]">Confidential Encrypted Communications</h2>
              <div className="bg-white rounded-lg border border-[#E2E8F0] shadow-sm flex flex-col h-[520px]">
                <div className="p-4 border-b border-[#E2E8F0] flex justify-between items-center bg-[#F1F5F9]">
                  <span className="text-xs font-bold text-[#14213D]">Mandate #MND-8492 &bull; Clifford Chance</span>
                  <span className="text-[10px] font-mono uppercase bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                    ENCRYPTED CHANNEL
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className="p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0] max-w-xl text-xs space-y-1">
                      <div className="flex justify-between text-[#64748B]">
                        <span className="font-bold text-[#14213D]">{msg.sender}</span>
                        <span className="text-[10px] font-mono">{msg.time}</span>
                      </div>
                      <p className="text-[#334155]">{msg.text}</p>
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t border-[#E2E8F0] flex gap-2">
                  <input
                    type="text"
                    value={messageDraft}
                    onChange={(e) => setMessageDraft(e.target.value)}
                    placeholder="Type secure message to committee..."
                    className="flex-1 px-3 py-2 rounded border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#14213D]"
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
                    className="px-4 py-2 bg-[#14213D] text-white text-xs font-semibold rounded hover:bg-[#000A24] transition"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeView === 'audit-logs' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#14213D]">Immutable Compliance Audit Trails</h2>
              <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm font-mono text-xs space-y-2">
                <div className="p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between items-center">
                  <span>DISCLOSURE_PERMIT_GRANTED &bull; REF-5502 &bull; HASH: 8f9b...3c12</span>
                  <span className="text-emerald-700 font-bold">&check; SYNCED</span>
                </div>
                <div className="p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between items-center">
                  <span>PORTABLE_BOOK_RE-VERIFIED &bull; £4.2M &bull; HASH: a201...99e4</span>
                  <span className="text-emerald-700 font-bold">&check; SYNCED</span>
                </div>
              </div>
            </div>
          )}

          {activeView === 'settings' && (
            <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#14213D]">Security Governance &amp; Role Scoping</h2>
              <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
                <div className="text-xs font-bold text-[#14213D] mb-1">Active Role: {roleConfig.name}</div>
                <p className="text-xs text-[#64748B] mb-4">{roleConfig.description}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {roleConfig.permittedViews.map((v, i) => (
                    <div key={i} className="p-2.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-xs">
                      <div className="font-bold text-[#14213D] capitalize">{v.replace('-', ' ')}</div>
                      <div className="text-[10px] text-emerald-700 font-mono mt-0.5">&check; AUTHORIZED</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* 3. GLOBAL SEARCH MODAL (CMD + K)                                     */}
      {/* -------------------------------------------------------------------- */}
      <AnimatePresence>
        {searchModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-[#14213D]/60 backdrop-blur-xs z-50 flex items-start justify-center pt-20 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-white w-full max-w-xl rounded-lg shadow-elevated border border-[#E2E8F0] overflow-hidden"
            >
              <div className="p-4 border-b border-[#E2E8F0] flex items-center gap-3">
                <svg className="w-4 h-4 text-[#94A3B8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search candidates, mandates, firms, conflict checks..."
                  className="flex-1 text-sm text-[#14213D] placeholder-[#94A3B8] focus:outline-none"
                />
                <button
                  onClick={() => setSearchModalOpen(false)}
                  className="text-xs font-mono text-[#64748B] hover:text-[#14213D] px-1.5 py-0.5 rounded border border-[#E2E8F0]"
                >
                  ESC
                </button>
              </div>
              <div className="p-4 max-h-80 overflow-y-auto space-y-2 text-xs">
                <div className="text-[10px] font-bold uppercase text-[#94A3B8] font-mono">Suggested Results</div>
                <div
                  onClick={() => {
                    setSelectedCandidateRef('REF-7718');
                    setActiveView('candidate-profile');
                    setSearchModalOpen(false);
                  }}
                  className="p-2.5 rounded hover:bg-[#F8FAFC] cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#14213D]">Candidate REF-7718</div>
                    <div className="text-[#64748B] text-[11px]">Equity Partner &bull; Private Equity / M&amp;A (London)</div>
                  </div>
                  <span className="text-[10px] font-mono text-[#14213D] font-bold">£4.5M – £6.0M Book</span>
                </div>
                <div
                  onClick={() => {
                    setActiveView('mandates');
                    setSearchModalOpen(false);
                  }}
                  className="p-2.5 rounded hover:bg-[#F8FAFC] cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#14213D]">Mandate MND-8492</div>
                    <div className="text-[#64748B] text-[11px]">Clifford Chance &bull; Private Equity Lead</div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-700 font-bold">Portability Audit</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------- */}
      {/* 4. NEW RETAINED MANDATE MODAL                                        */}
      {/* -------------------------------------------------------------------- */}
      <AnimatePresence>
        {mandateModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-[#14213D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-white w-full max-w-2xl rounded-lg shadow-elevated border border-[#E2E8F0] overflow-hidden my-8"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    <span className="text-[10px] font-mono uppercase font-bold text-[#64748B] tracking-wider">
                      Executive Search Brief
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#14213D] mt-0.5">
                    + New Retained Mandate
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMandateModalOpen(false)}
                  className="w-7 h-7 rounded flex items-center justify-center text-[#64748B] hover:text-[#14213D] hover:bg-[#E2E8F0]/60 transition text-sm font-semibold"
                  aria-label="Close modal"
                >
                  ✕
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleCreateMandate} className="p-6 space-y-4 text-xs">
                {mandateFormError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded font-medium">
                    {mandateFormError}
                  </div>
                )}
                {mandateFormSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-medium flex items-center gap-2">
                    <span>✓</span> {mandateFormSuccess}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Mandate Title / Brief Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newMandateForm.title}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, title: e.target.value })}
                      placeholder="e.g. Lateral Partner — Private Equity / M&A"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Law Firm / Retaining Client <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newMandateForm.firmName}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, firmName: e.target.value })}
                      placeholder="e.g. Clifford Chance LLP"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Client Firm Tier
                    </label>
                    <select
                      value={newMandateForm.clientFirmTier}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, clientFirmTier: e.target.value })}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    >
                      <option value="Magic Circle">Magic Circle</option>
                      <option value="AmLaw 25 UK/US">AmLaw 25 UK/US</option>
                      <option value="AmLaw 50 NY Base">AmLaw 50 NY Base</option>
                      <option value="Tier-1 Boutique">Premier Tech / Dispute Boutique</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Primary Practice Area <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newMandateForm.practiceArea}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, practiceArea: e.target.value })}
                      placeholder="e.g. Private Equity / M&A"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Sub-Sectors &amp; Specializations
                    </label>
                    <input
                      type="text"
                      value={newMandateForm.sectors}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, sectors: e.target.value })}
                      placeholder="e.g. Sponsor Finance, Direct Lending, Buyouts"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Target Seniority <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={newMandateForm.targetSeniority}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, targetSeniority: e.target.value })}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    >
                      <option value="Equity Partner">Equity Partner (Full Lockstep)</option>
                      <option value="Fixed-Share Partner">Fixed-Share / Salaried Partner</option>
                      <option value="Senior Counsel">Senior Counsel / Practice Group Lead</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Target Location <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newMandateForm.location}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, location: e.target.value })}
                      placeholder="e.g. London / Continental EU"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Required Portable Book
                    </label>
                    <input
                      type="text"
                      value={newMandateForm.bookRequirement}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, bookRequirement: e.target.value })}
                      placeholder="e.g. £3.5M - £5.0M"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Minimum PQE Years
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={newMandateForm.minPqeYears}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, minPqeYears: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Mandate Scope &amp; Strategic Need <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={newMandateForm.description}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, description: e.target.value })}
                      placeholder="Specify lateral placement requirements, key institutional clients, lockstep equity parameters, and team integration goals..."
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={mandateSubmitting}
                    onClick={() => setMandateModalOpen(false)}
                    className="px-4 py-2 rounded border border-[#E2E8F0] hover:bg-[#F8FAFC] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={mandateSubmitting}
                    className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {mandateSubmitting ? (
                      <>
                        <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Create Retained Mandate'
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------- */}
      {/* 5. LATERAL CONFLICT CHECK MODAL                                      */}
      {/* -------------------------------------------------------------------- */}
      <AnimatePresence>
        {conflictModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-[#14213D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-white w-full max-w-2xl rounded-lg shadow-elevated border border-[#E2E8F0] overflow-hidden my-8"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-[10px] font-mono uppercase font-bold text-[#64748B] tracking-wider">
                      SRA Compliance &amp; Ethical Walls
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#14213D] mt-0.5">
                    Log Lateral Conflict Check
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setConflictModalOpen(false)}
                  className="w-7 h-7 rounded flex items-center justify-center text-[#64748B] hover:text-[#14213D] hover:bg-[#E2E8F0]/60 transition text-sm font-semibold"
                  aria-label="Close modal"
                >
                  ✕
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleLogConflictCheck} className="p-6 space-y-4 text-xs">
                {conflictError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded font-medium">
                    {conflictError}
                  </div>
                )}
                {conflictSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-medium flex items-center gap-2">
                    <span>✓</span> {conflictSuccess}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Target Mandate Reference <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={conflictForm.mandateId}
                      onChange={(e) => setConflictForm({ ...conflictForm, mandateId: e.target.value })}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    >
                      {mandates.map((m) => (
                        <option key={m.ref} value={m.ref}>
                          {m.ref} — {m.practice}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Candidate Reference Code <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={conflictForm.candidateRef}
                      onChange={(e) => setConflictForm({ ...conflictForm, candidateRef: e.target.value })}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    >
                      {FIXTURE_CANDIDATES.map((c) => (
                        <option key={c.refCode} value={c.refCode}>
                          {c.refCode} — {c.seniority} ({c.primaryPractice})
                        </option>
                      ))}
                      <option value="REF-9021">REF-9021 — Partner (White Collar Litigation)</option>
                      <option value="REF-6419">REF-6419 — Partner (Antitrust &amp; Competition)</option>
                      <option value="REF-3301">REF-3301 — Senior Partner (Corporate Finance)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Adverse Parties / Corporate Entities to Screen <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={conflictForm.adverseParties}
                      onChange={(e) => setConflictForm({ ...conflictForm, adverseParties: e.target.value })}
                      placeholder="e.g. Kirkland &amp; Ellis LLP, Sovereign Wealth Fund, Falcon Buyout Corp (comma-separated)"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Practice Area
                    </label>
                    <input
                      type="text"
                      required
                      value={conflictForm.practiceArea}
                      onChange={(e) => setConflictForm({ ...conflictForm, practiceArea: e.target.value })}
                      placeholder="e.g. Private Equity / Cross-Border M&amp;A"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Screening Scope / Regulatory Protocol
                    </label>
                    <select
                      value={conflictForm.screeningScope}
                      onChange={(e) =>
                        setConflictForm({
                          ...conflictForm,
                          screeningScope: e.target.value as 'FULL_LATERAL_CLEARANCE' | 'STAGE_2_LIMITED' | 'ETHICAL_WALL_SCREENING',
                        })
                      }
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    >
                      <option value="FULL_LATERAL_CLEARANCE">Full Lateral Clearance (SRA 2019 Rules)</option>
                      <option value="STAGE_2_LIMITED">Stage 2 Limited Adverse Screening</option>
                      <option value="ETHICAL_WALL_SCREENING">Ethical Wall / Information Barrier Audit</option>
                    </select>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="block text-[#14213D] font-semibold">
                      Conflict Screening Determination
                    </label>
                    <select
                      value={conflictForm.status}
                      onChange={(e) =>
                        setConflictForm({
                          ...conflictForm,
                          status: e.target.value as 'CLEARED' | 'POTENTIAL_ADVERSE_CONFLICT' | 'ETHICAL_WALL_REQUIRED' | 'PENDING_REVIEW',
                        })
                      }
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    >
                      <option value="CLEARED">CLEARED — Zero Direct Adverse Conflicts Found</option>
                      <option value="POTENTIAL_ADVERSE_CONFLICT">POTENTIAL ADVERSE CONFLICT — Immediate Intercept / Flag</option>
                      <option value="ETHICAL_WALL_REQUIRED">ETHICAL WALL REQUIRED — SRA Information Barrier Protocol</option>
                      <option value="PENDING_REVIEW">PENDING REVIEW — Awaiting General Counsel / Committee Sign-Off</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[#14213D] font-semibold">
                      Diligence Notes / Ethical Wall Protocol Summary
                    </label>
                    <textarea
                      rows={3}
                      value={conflictForm.notes}
                      onChange={(e) => setConflictForm({ ...conflictForm, notes: e.target.value })}
                      placeholder="Include matter numbers, adversary firm context, ethical wall ring-fencing steps, or clearance rationale..."
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={conflictSubmitting}
                    onClick={() => setConflictModalOpen(false)}
                    className="px-4 py-2 rounded border border-[#E2E8F0] hover:bg-[#F8FAFC] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={conflictSubmitting}
                    className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {conflictSubmitting ? (
                      <>
                        <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Recording Check...
                      </>
                    ) : (
                      'Record Conflict Check'
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SRA Audit Pack Export Feedback Notification */}
      {auditFeedback && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-lg shadow-lg border text-xs font-semibold flex items-center gap-2 ${
            auditFeedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          <span>{auditFeedback.type === 'success' ? '✓' : '⚠'}</span>
          <span>{auditFeedback.message}</span>
        </div>
      )}
    </div>
  );
}
