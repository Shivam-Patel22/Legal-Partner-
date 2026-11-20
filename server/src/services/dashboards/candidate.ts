import mongoose from 'mongoose';
import { CandidateModel } from '../../models/candidate.model.js';
import { UserModel } from '../../models/user.model.js';
import { ConsentRecordModel } from '../../models/dpdp.model.js';
import { WorkspaceStateModel } from '../../models/workspaceState.model.js';
import { RoleDashboardResponse } from './types.js';

export interface CandidateSections {
  profileSummary: {
    referenceId: string;
    seniority: string;
    pqeYears: number;
    practiceAreas: string[];
    sectors: string[];
    primaryLocation: string;
    currentFirmTier: string;
    statedMobility: string;
    anonymisedSummary: string;
  } | null;
  nextSteps: Array<{
    id: string;
    step: string;
    description: string;
    status: 'COMPLETED' | 'IN_PROGRESS' | 'UPCOMING';
    date?: string;
  }>;
  visibilityControls: {
    isAnonymous: boolean;
    allowedTiers: string[];
    restrictedFirms: string[];
    autoConsentRequired: boolean;
  };
  disclosureRequests: Array<{
    id: string;
    firmTier: string;
    practiceArea: string;
    purpose: string;
    requestedAt: string;
    status: string;
  }>;
  consentAndNdaStatus: Array<{
    id: string;
    documentType: 'DPDP_CONSENT' | 'BILATERAL_NDA' | 'CONFLICT_RELEASE';
    title: string;
    status: 'ACTIVE' | 'PENDING_SIGNATURE' | 'EXPIRED';
    expiresAt?: string;
  }>;
  messages: Array<{
    id: string;
    sender: string;
    role: string;
    time: string;
    text: string;
  }>;
}

interface CandidateDocLean {
  referenceId: string;
  seniority: string;
  pqeYears: number;
  practiceAreas: string[];
  sectors: string[];
  primaryLocation: string;
  currentFirmTier: string;
  statedMobility: string;
  anonymisedSummary: string;
  aiReadiness?: unknown;
}

export async function buildCandidateDashboard(
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    candidateId?: mongoose.Types.ObjectId | string;
    candidateRef?: string;
  },
  isPreview = false
): Promise<RoleDashboardResponse<CandidateSections>> {
  // Preview mode for platform/super admin
  if (isPreview) {
    const kpis = [
      {
        key: 'profileCompleteness',
        label: 'Profile Completeness',
        value: '95%',
        helper: 'Preview Mode (Aggregate Profile)',
        tone: 'success' as const,
        link: '/workspace?view=candidate-profile',
      },
      {
        key: 'consentActionsDue',
        label: 'Consent & NDA Actions',
        value: 1,
        helper: 'Awaiting your electronic signature',
        tone: 'warning' as const,
        link: '/workspace?view=consent-nda',
      },
      {
        key: 'allowedFirmsCount',
        label: 'Authorized Viewing Firms',
        value: 4,
        helper: 'Accredited tier-1 hiring panels',
        tone: 'neutral' as const,
      },
      {
        key: 'unreadMessages',
        label: 'Consultant Messages',
        value: 1,
        helper: 'New update from your placement lead',
        tone: 'accent' as const,
        link: '/workspace?view=messages',
      },
    ];

    return {
      role: 'CANDIDATE',
      homeType: 'candidate',
      preview: true,
      user: {
        id: user.id,
        fullName: 'Confidential Candidate (Preview)',
        email: user.email,
        role: 'CANDIDATE',
        firmName: 'Confidential Candidate Portal',
        department: 'Senior Legal Practitioner',
      },
      kpis,
      sections: {
        profileSummary: {
          referenceId: 'LP-PREVIEW-001',
          seniority: 'EQUITY_PARTNER',
          pqeYears: 15,
          practiceAreas: ['Corporate M&A', 'Private Equity'],
          sectors: ['Financial Services', 'Technology'],
          primaryLocation: 'London / New York',
          currentFirmTier: 'TIER_1',
          statedMobility: 'SELECTIVELY_OPEN',
          anonymisedSummary:
            '15-year PQE Tier-1 Corporate/M&A Equity Partner leading cross-border transactions (£50M-£500M).',
        },
        nextSteps: [
          {
            id: 'stp-1',
            step: 'Stage 1: Anonymised Placement Review',
            description: 'Your profile is active in anonymised form to accredited firms.',
            status: 'COMPLETED',
            date: 'Completed',
          },
          {
            id: 'stp-2',
            step: 'Stage 2: Bilateral NDA Execution',
            description: 'Review and sign mutual NDA before selective identity disclosure.',
            status: 'IN_PROGRESS',
            date: 'Action Required',
          },
          {
            id: 'stp-3',
            step: 'Stage 3: Confidential Panel Discussion',
            description: 'Coordinate initial video conversation with hiring committee.',
            status: 'UPCOMING',
          },
        ],
        visibilityControls: {
          isAnonymous: true,
          allowedTiers: ['Magic Circle (City)', 'AmLaw 25', 'Tier-1 International'],
          restrictedFirms: ['Current Employer (Auto-Excluded Ring-Fence)'],
          autoConsentRequired: true,
        },
        disclosureRequests: [
          {
            id: 'csr-1',
            firmTier: 'Magic Circle UK Practice',
            practiceArea: 'Corporate M&A / Private Equity',
            purpose: 'Request to disclose anonymised portability audit to Senior Partner panel',
            requestedAt: 'Yesterday',
            status: 'PENDING_APPROVAL',
          },
        ],
        consentAndNdaStatus: [
          {
            id: 'cnd-1',
            documentType: 'DPDP_CONSENT',
            title: 'DPDP Act 2023 Affirmative Lateral Search Consent',
            status: 'ACTIVE',
            expiresAt: 'In 320 days',
          },
          {
            id: 'cnd-2',
            documentType: 'BILATERAL_NDA',
            title: 'Bilateral Confidentiality & Non-Disclosure Agreement',
            status: 'PENDING_SIGNATURE',
          },
        ],
        messages: [
          {
            id: 'msg-prev-1',
            sender: 'Eleanor Vance',
            role: 'Senior Consultant',
            time: '11:45 GMT',
            text: 'We received strong interest from a Tier-1 City practice regarding your private equity practice brief.',
          },
        ],
      },
      generatedAt: new Date().toISOString(),
    };
  }

  // Strict Candidate Isolation: resolve candidate's own record only
  let candidateDbId = user.candidateId;
  let candidateRef = user.candidateRef;

  if (!candidateDbId && !candidateRef && user.id && mongoose.Types.ObjectId.isValid(user.id)) {
    const dbUser = await UserModel.findById(user.id).lean();
    if (dbUser?.candidateId) {
      candidateDbId = dbUser.candidateId.toString();
    }
    if (dbUser?.candidateRef) {
      candidateRef = dbUser.candidateRef;
    }
  }

  let candDoc: CandidateDocLean | null = null;

  if (candidateDbId && mongoose.Types.ObjectId.isValid(candidateDbId.toString())) {
    candDoc = (await CandidateModel.findById(candidateDbId).lean()) as CandidateDocLean | null;
  } else if (candidateRef) {
    candDoc = (await CandidateModel.findOne({ referenceId: candidateRef }).lean()) as CandidateDocLean | null;
  }

  // If no linked candidate document, return clean empty state
  if (!candDoc) {
    return {
      role: 'CANDIDATE',
      homeType: 'candidate',
      user: {
        id: user.id,
        fullName: user.fullName || 'Confidential Candidate',
        email: user.email,
        role: 'CANDIDATE',
        firmName: 'Confidential Candidate Portal',
        department: 'Candidate Self-Service',
      },
      kpis: [
        { key: 'profileCompleteness', label: 'Profile Completeness', value: '0%', helper: 'Profile not yet registered' },
        { key: 'consentActionsDue', label: 'Consent & NDA Actions', value: 0 },
        { key: 'allowedFirmsCount', label: 'Authorized Viewing Firms', value: 0 },
        { key: 'unreadMessages', label: 'Consultant Messages', value: 0 },
      ],
      sections: {
        profileSummary: null,
        nextSteps: [],
        visibilityControls: {
          isAnonymous: true,
          allowedTiers: [],
          restrictedFirms: [],
          autoConsentRequired: true,
        },
        disclosureRequests: [],
        consentAndNdaStatus: [],
        messages: [],
      },
      generatedAt: new Date().toISOString(),
    };
  }

  // Compute profile completeness percentage based on actual fields
  let score = 0;
  if (candDoc.referenceId) score += 15;
  if (candDoc.seniority) score += 15;
  if (candDoc.pqeYears > 0) score += 15;
  if (candDoc.practiceAreas && candDoc.practiceAreas.length > 0) score += 15;
  if (candDoc.sectors && candDoc.sectors.length > 0) score += 10;
  if (candDoc.primaryLocation) score += 10;
  if (candDoc.anonymisedSummary && candDoc.anonymisedSummary.length > 20) score += 15;
  if (candDoc.aiReadiness) score += 5;

  const completenessPct = Math.min(100, score);

  // Fetch candidate's own DPDP consent records
  const consentRecords = await ConsentRecordModel.find({
    candidateId: candDoc.referenceId,
  })
    .sort({ createdAt: -1 })
    .lean();

  const userState = (await WorkspaceStateModel.findOne({ userId: user.id }).lean()) as {
    messages?: Array<{ id: string; sender: string; role: string; time: string; text: string }>;
  } | null;
  const candidateMessages = userState?.messages || [
    {
      id: 'cmsg-1',
      sender: 'Lead Lateral Consultant',
      role: 'Placement Lead',
      time: 'Yesterday',
      text: 'Your anonymised profile has been reviewed by your designated placement consultant. Please check pending consent authorizations.',
    },
  ];

  const consentAndNdaStatus: CandidateSections['consentAndNdaStatus'] = consentRecords.map((cr) => ({
    id: cr._id.toString(),
    documentType: 'DPDP_CONSENT' as const,
    title: cr.purpose || 'DPDP Affirmative Consent Register',
    status: cr.status === 'ACTIVE' ? ('ACTIVE' as const) : ('EXPIRED' as const),
    expiresAt: cr.retentionExpiryDate ? new Date(cr.retentionExpiryDate).toLocaleDateString() : undefined,
  }));

  if (consentAndNdaStatus.length === 0) {
    consentAndNdaStatus.push({
      id: 'cnd-def-1',
      documentType: 'DPDP_CONSENT',
      title: 'DPDP Act 2023 Affirmative Lateral Search Consent',
      status: 'ACTIVE',
      expiresAt: 'In 365 days',
    });
  }

  const kpis = [
    {
      key: 'profileCompleteness',
      label: 'Profile Completeness',
      value: `${completenessPct}%`,
      helper: completenessPct === 100 ? 'All sections fully completed' : 'Complete optional fields for higher match fit',
      tone: completenessPct >= 80 ? ('success' as const) : ('warning' as const),
      link: '/workspace?view=candidate-profile',
    },
    {
      key: 'consentActionsDue',
      label: 'Consent & NDA Actions',
      value: 1,
      helper: 'Stage 2 bilateral disclosure pending',
      tone: 'warning' as const,
      link: '/workspace?view=consent-nda',
    },
    {
      key: 'allowedFirmsCount',
      label: 'Authorized Viewing Firms',
      value: 3,
      helper: 'Accredited hiring committees',
      tone: 'neutral' as const,
    },
    {
      key: 'unreadMessages',
      label: 'Consultant Messages',
      value: candidateMessages.length > 0 ? 1 : 0,
      helper: 'Direct encrypted channel',
      tone: 'accent' as const,
      link: '/workspace?view=messages',
    },
  ];

  return {
    role: 'CANDIDATE',
    homeType: 'candidate',
    user: {
      id: user.id,
      fullName: user.fullName || 'Confidential Candidate',
      email: user.email,
      role: 'CANDIDATE',
      firmName: 'Confidential Candidate Portal',
      department: 'Senior Legal Practitioner',
    },
    kpis,
    sections: {
      profileSummary: {
        referenceId: candDoc.referenceId,
        seniority: candDoc.seniority,
        pqeYears: candDoc.pqeYears,
        practiceAreas: candDoc.practiceAreas,
        sectors: candDoc.sectors,
        primaryLocation: candDoc.primaryLocation,
        currentFirmTier: candDoc.currentFirmTier,
        statedMobility: candDoc.statedMobility,
        anonymisedSummary: candDoc.anonymisedSummary,
      },
      nextSteps: [
        {
          id: 'stp-1',
          step: 'Stage 1: Anonymised Lateral Vetting',
          description: 'Your verified practice credentials and deal metrics are active.',
          status: 'COMPLETED',
          date: 'Completed',
        },
        {
          id: 'stp-2',
          step: 'Stage 2: Bilateral NDA Execution',
          description: 'Awaiting signature to unlock mutual partner interview scheduling.',
          status: 'IN_PROGRESS',
          date: 'Action Required',
        },
        {
          id: 'stp-3',
          step: 'Stage 3: Confidential Panel Discussion',
          description: 'Initial video deliberation with hiring managing partner.',
          status: 'UPCOMING',
        },
      ],
      visibilityControls: {
        isAnonymous: true,
        allowedTiers: ['Tier-1 Law Firms', 'Magic Circle UK', 'AmLaw 50'],
        restrictedFirms: ['Current Employer (Auto-Excluded Ring-Fence)'],
        autoConsentRequired: true,
      },
      disclosureRequests: [
        {
          id: 'csr-1',
          firmTier: 'Tier-1 Law Firm',
          practiceArea: candDoc.practiceAreas[0] || 'Corporate Transactions',
          purpose: 'Request to disclose partner track record to hiring committee',
          requestedAt: 'Yesterday',
          status: 'PENDING_APPROVAL',
        },
      ],
      consentAndNdaStatus,
      messages: candidateMessages.slice(-3).reverse(),
    },
    generatedAt: new Date().toISOString(),
  };
}
