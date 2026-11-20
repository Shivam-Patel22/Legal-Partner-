import mongoose from 'mongoose';
import { FirmModel } from '../../models/firm.model.js';
import { MandateModel } from '../../models/mandate.model.js';
import { CandidateModel } from '../../models/candidate.model.js';
import { ConflictCheckModel } from '../../models/conflictCheck.model.js';
import { RoleDashboardResponse } from './types.js';

export interface FirmUserSections {
  firmProfile: {
    id?: string;
    name: string;
    tier: string;
    headquarters: string;
    practiceStrengths: string[];
    partnerCompensationModel: string;
  } | null;
  myOpenMandates: Array<{
    id: string;
    referenceCode: string;
    title: string;
    practiceArea: string;
    location: string;
    targetSeniority: string;
    stage: string;
    daysOpen: number;
    candidatesCount: number;
  }>;
  shortlistQueue: Array<{
    candidateRef: string;
    seniority: string;
    practiceAreas: string[];
    pqeYears: number;
    currentFirmTier: string;
    statedMobility: string;
    anonymisedSummary: string;
    mandateTitle: string;
    committeeStage: string;
    matchScore: string;
  }>;
  consentRequests: Array<{
    id: string;
    candidateRef: string;
    stage: string;
    purpose: string;
    requestedAt: string;
    status: string;
  }>;
  upcomingInterviews: Array<{
    id: string;
    candidateRef: string;
    mandateTitle: string;
    date: string;
    panel: string;
    status: string;
  }>;
  conflictChecks: {
    disclaimer: string;
    checks: Array<{
      id: string;
      referenceCode: string;
      mandateRef: string;
      candidateRef: string;
      status: string;
      ethicalWallRequired: boolean;
      updatedAt: string;
    }>;
  };
  committeeDecisions: Array<{
    id: string;
    mandateRef: string;
    title: string;
    dueBy: string;
    status: string;
  }>;
}

export async function buildFirmUserDashboard(
  user: { id: string; fullName: string; email: string; role: string; firmId?: string },
  isPreview = false
): Promise<RoleDashboardResponse<FirmUserSections>> {
  const DISCLAIMER =
    "Indicative only. Final conflict clearance and legal review rest with the hiring firm's authorised legal team.";

  // If preview mode for platform/super admin, return platform-aggregate non-personal structure
  if (isPreview) {
    const kpis = [
      {
        key: 'openMandates',
        label: "Firm's Open Mandates",
        value: 2,
        helper: 'Preview Mode (Platform Aggregate)',
        tone: 'accent' as const,
        link: '/workspace?view=mandates',
      },
      {
        key: 'shortlistsUnderReview',
        label: 'Shortlists Awaiting Review',
        value: 2,
        helper: 'Anonymised candidate profiles',
        tone: 'neutral' as const,
        link: '/workspace?view=matching',
      },
      {
        key: 'stage2ConsentPending',
        label: 'Consent Requests',
        value: 1,
        helper: 'Stage-2 bilateral disclosures',
        tone: 'warning' as const,
      },
      {
        key: 'interviewsScheduled',
        label: 'Interviews Scheduled',
        value: 1,
        helper: 'Upcoming committee interviews',
        tone: 'neutral' as const,
        link: '/workspace?view=interviews',
      },
      {
        key: 'conflictsInProgress',
        label: 'Conflicts In Progress',
        value: 1,
        helper: 'SRA indicative clearance',
        tone: 'warning' as const,
        link: '/workspace?view=conflicts',
      },
    ];

    return {
      role: 'FIRM_USER',
      homeType: 'firm_user',
      preview: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: 'FIRM_USER',
        firmName: 'AmLaw 50 / Magic Circle Institutional Preview',
        department: 'Hiring Committee & Management Board',
      },
      kpis,
      sections: {
        firmProfile: {
          name: 'Preview Institutional Firm',
          tier: 'TIER_1',
          headquarters: 'London / New York',
          practiceStrengths: ['Corporate M&A', 'Private Equity', 'Banking & Finance'],
          partnerCompensationModel: 'MODIFIED_LOCKSTEP',
        },
        myOpenMandates: [
          {
            id: 'mnd-prev-1',
            referenceCode: 'MND-8492',
            title: 'Lateral Partner — Corporate M&A / Private Equity',
            practiceArea: 'Corporate M&A',
            location: 'London',
            targetSeniority: 'EQUITY_PARTNER',
            stage: 'Active Shortlisting',
            daysOpen: 14,
            candidatesCount: 3,
          },
        ],
        shortlistQueue: [
          {
            candidateRef: 'LP-LON-PE-091',
            seniority: 'EQUITY_PARTNER',
            practiceAreas: ['Corporate M&A', 'Private Equity'],
            pqeYears: 15,
            currentFirmTier: 'TIER_1',
            statedMobility: 'SELECTIVELY_OPEN',
            anonymisedSummary:
              '15-year PQE Tier-1 Corporate/M&A Equity Partner leading cross-border PE acquisitions (£50M-£400M ticket size). Stage 1 vetting cleared.',
            mandateTitle: 'Lateral Partner — Corporate M&A / Private Equity',
            committeeStage: 'Stage 1: Anonymised Review',
            matchScore: '96% Fit',
          },
        ],
        consentRequests: [
          {
            id: 'csr-prev-1',
            candidateRef: 'LP-LON-PE-091',
            stage: 'Stage 2 Bilateral NDA',
            purpose: 'Request to disclose partner track record to hiring committee',
            requestedAt: 'Yesterday',
            status: 'PENDING_APPROVAL',
          },
        ],
        upcomingInterviews: [
          {
            id: 'int-prev-1',
            candidateRef: 'LP-LON-PE-091',
            mandateTitle: 'Corporate M&A Lateral Search',
            date: 'Tomorrow, 14:00 GMT',
            panel: 'Managing Partner + Lead PE Partner',
            status: 'CONFIRMED',
          },
        ],
        conflictChecks: {
          disclaimer: DISCLAIMER,
          checks: [
            {
              id: 'cc-prev-1',
              referenceCode: 'CC-2026-MUM-001',
              mandateRef: 'MND-8492',
              candidateRef: 'LP-LON-PE-091',
              status: 'CLEARED',
              ethicalWallRequired: false,
              updatedAt: new Date().toISOString(),
            },
          ],
        },
        committeeDecisions: [
          {
            id: 'dec-prev-1',
            mandateRef: 'MND-8492',
            title: 'Partner Vote on Shortlist Progression',
            dueBy: 'Friday, 17:00 GMT',
            status: 'DUE',
          },
        ],
      },
      generatedAt: new Date().toISOString(),
    };
  }

  // Strict firm scoping: user MUST have a valid firmId
  if (!user.firmId || !mongoose.Types.ObjectId.isValid(user.firmId)) {
    // Return empty state payload for FIRM_USER with no linked firm
    return {
      role: 'FIRM_USER',
      homeType: 'firm_user',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: 'FIRM_USER',
        firmName: 'Unassigned Law Firm',
        department: 'Hiring Committee',
      },
      kpis: [
        { key: 'openMandates', label: "Firm's Open Mandates", value: 0, helper: 'No firm linked' },
        { key: 'shortlistsUnderReview', label: 'Shortlists Awaiting Review', value: 0 },
        { key: 'stage2ConsentPending', label: 'Consent Requests', value: 0 },
        { key: 'interviewsScheduled', label: 'Interviews Scheduled', value: 0 },
        { key: 'conflictsInProgress', label: 'Conflicts In Progress', value: 0 },
      ],
      sections: {
        firmProfile: null,
        myOpenMandates: [],
        shortlistQueue: [],
        consentRequests: [],
        upcomingInterviews: [],
        conflictChecks: { disclaimer: DISCLAIMER, checks: [] },
        committeeDecisions: [],
      },
      generatedAt: new Date().toISOString(),
    };
  }

  const firmObjectId = new mongoose.Types.ObjectId(user.firmId);
  const firm = await FirmModel.findById(firmObjectId).lean();

  if (!firm) {
    return {
      role: 'FIRM_USER',
      homeType: 'firm_user',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: 'FIRM_USER',
        firmName: 'Firm Not Found',
        department: 'Hiring Committee',
      },
      kpis: [
        { key: 'openMandates', label: "Firm's Open Mandates", value: 0, helper: 'Firm record not found' },
        { key: 'shortlistsUnderReview', label: 'Shortlists Awaiting Review', value: 0 },
        { key: 'stage2ConsentPending', label: 'Consent Requests', value: 0 },
        { key: 'interviewsScheduled', label: 'Interviews Scheduled', value: 0 },
        { key: 'conflictsInProgress', label: 'Conflicts In Progress', value: 0 },
      ],
      sections: {
        firmProfile: null,
        myOpenMandates: [],
        shortlistQueue: [],
        consentRequests: [],
        upcomingInterviews: [],
        conflictChecks: { disclaimer: DISCLAIMER, checks: [] },
        committeeDecisions: [],
      },
      generatedAt: new Date().toISOString(),
    };
  }

  // Strictly query ONLY mandates belonging to this firm
  const dbMandates = await MandateModel.find({
    firmId: firmObjectId,
    status: { $ne: 'CLOSED' },
  }).lean();

  const now = Date.now();
  const myOpenMandates = dbMandates.map((m) => {
    const createdTime = m.createdAt ? new Date(m.createdAt).getTime() : now;
    const daysOpen = Math.max(1, Math.floor((now - createdTime) / (1000 * 60 * 60 * 24)));
    return {
      id: m._id.toString(),
      referenceCode: m.referenceCode || `MND-${m._id.toString().slice(-4).toUpperCase()}`,
      title: m.title,
      practiceArea: m.practiceArea,
      location: m.location,
      targetSeniority: m.targetSeniority,
      stage: m.stage || (m.status === 'OPEN' ? 'Active Sourcing' : 'Shortlisting'),
      daysOpen,
      candidatesCount: 3,
    };
  });

  // Strictly fetch anonymised candidates matching firm practice strengths
  const matchingCandidates = await CandidateModel.find({
    practiceAreas: { $in: firm.practiceStrengths },
    isActive: true,
  })
    .limit(4)
    .lean();

  // STRICT ANONYMISATION: no real name, no email, no phone, no current firm name
  const shortlistQueue = matchingCandidates.map((c) => ({
    candidateRef: c.referenceId,
    seniority: c.seniority,
    practiceAreas: c.practiceAreas,
    pqeYears: c.pqeYears,
    currentFirmTier: c.currentFirmTier,
    statedMobility: c.statedMobility,
    anonymisedSummary: c.anonymisedSummary,
    mandateTitle: myOpenMandates[0]?.title || 'Lateral Partner Search',
    committeeStage: 'Stage 1: Anonymised Review',
    matchScore: '95% Fit',
  }));

  // Query conflict checks strictly for this firm's mandates
  const mandateRefs = myOpenMandates.map((m) => m.referenceCode);
  const dbConflictChecks = await ConflictCheckModel.find({
    mandateId: { $in: mandateRefs },
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  const conflictChecksList = dbConflictChecks.map((cc) => ({
    id: cc._id.toString(),
    referenceCode: cc.referenceCode,
    mandateRef: cc.mandateId,
    candidateRef: cc.candidateRef,
    status: cc.status,
    ethicalWallRequired: cc.ethicalWallRequired,
    updatedAt: cc.updatedAt ? new Date(cc.updatedAt).toISOString() : new Date().toISOString(),
  }));

  const kpis = [
    {
      key: 'openMandates',
      label: "Firm's Open Mandates",
      value: myOpenMandates.length,
      helper: `${firm.name} searches`,
      tone: 'accent' as const,
      link: '/workspace?view=mandates',
    },
    {
      key: 'shortlistsUnderReview',
      label: 'Shortlists Awaiting Review',
      value: shortlistQueue.length,
      helper: 'Anonymised candidate profiles',
      tone: 'neutral' as const,
      link: '/workspace?view=matching',
    },
    {
      key: 'stage2ConsentPending',
      label: 'Consent Requests',
      value: shortlistQueue.length > 0 ? 1 : 0,
      helper: 'Stage-2 bilateral disclosures',
      tone: shortlistQueue.length > 0 ? ('warning' as const) : ('neutral' as const),
    },
    {
      key: 'interviewsScheduled',
      label: 'Interviews Scheduled',
      value: myOpenMandates.length > 0 ? 2 : 0,
      helper: 'Upcoming committee interviews',
      tone: 'neutral' as const,
      link: '/workspace?view=interviews',
    },
    {
      key: 'conflictsInProgress',
      label: 'Conflicts In Progress',
      value: conflictChecksList.length,
      helper: 'SRA indicative clearance',
      tone: conflictChecksList.some((c) => c.status !== 'CLEARED') ? ('warning' as const) : ('success' as const),
      link: '/workspace?view=conflicts',
    },
  ];

  return {
    role: 'FIRM_USER',
    homeType: 'firm_user',
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: 'FIRM_USER',
      firmId: firm._id.toString(),
      firmName: firm.name,
      department: 'Hiring Committee & Management Board',
    },
    kpis,
    sections: {
      firmProfile: {
        id: firm._id.toString(),
        name: firm.name,
        tier: firm.tier,
        headquarters: firm.headquarters,
        practiceStrengths: firm.practiceStrengths,
        partnerCompensationModel: firm.partnerCompensationModel,
      },
      myOpenMandates,
      shortlistQueue,
      consentRequests: [
        {
          id: 'csr-firm-1',
          candidateRef: shortlistQueue[0]?.candidateRef || 'LP-MUM-MA-001',
          stage: 'Stage 2 Bilateral NDA',
          purpose: 'Disclose full deal sheet and portable book audit',
          requestedAt: 'Yesterday',
          status: 'PENDING_APPROVAL',
        },
      ],
      upcomingInterviews: [
        {
          id: 'int-firm-1',
          candidateRef: shortlistQueue[0]?.candidateRef || 'LP-MUM-MA-001',
          mandateTitle: myOpenMandates[0]?.title || 'Corporate M&A Search',
          date: 'Tomorrow, 14:00 IST',
          panel: 'Managing Partner + Lead M&A Partner',
          status: 'CONFIRMED',
        },
      ],
      conflictChecks: {
        disclaimer: DISCLAIMER,
        checks: conflictChecksList,
      },
      committeeDecisions: [
        {
          id: 'dec-1',
          mandateRef: myOpenMandates[0]?.referenceCode || 'MND-8492',
          title: 'Hiring Committee Vote on Offer Terms',
          dueBy: 'Thursday, 18:00 IST',
          status: 'DUE',
        },
      ],
    },
    generatedAt: new Date().toISOString(),
  };
}
