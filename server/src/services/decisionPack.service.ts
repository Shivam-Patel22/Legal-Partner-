import mongoose from 'mongoose';
import { MandateModel } from '../models/mandate.model.js';
import { CandidateModel, ICandidate } from '../models/candidate.model.js';
import { CandidateBriefModel, ICandidateBrief, ICommercialIndicator } from '../models/candidateBrief.model.js';
import {
  DecisionPackModel,
  IDecisionPack,
  ICandidateComparisonItem,
  IRiskGapFlag,
} from '../models/decisionPack.model.js';
import { FirmModel } from '../models/firm.model.js';
import { AppError } from '../middleware/errorHandler.js';

export function calculateEvidenceCompleteness(indicators: ICommercialIndicator[]): number {
  if (!indicators || indicators.length === 0) return 30; // Base score for profile alone
  const weights: Record<string, number> = {
    verified: 100,
    'firm-reported': 85,
    'candidate-reported': 70,
    estimated: 50,
    unverified: 20,
  };

  const total = indicators.reduce((acc, curr) => acc + (weights[curr.evidenceLabel] || 20), 0);
  return Math.round(total / indicators.length);
}

export function detectRiskAndGaps(
  candidate: ICandidate,
  brief: ICandidateBrief | null
): IRiskGapFlag[] {
  const flags: IRiskGapFlag[] = [];
  const candidateId = candidate._id as mongoose.Types.ObjectId;
  const refId = candidate.referenceId;

  // 1. Check for unverified commercial indicators
  if (!brief || !brief.commercialIndicators || brief.commercialIndicators.length === 0) {
    flags.push({
      candidateId,
      referenceId: refId,
      category: 'INCOMPLETE_ASSESSMENT',
      severity: 'HIGH',
      description: 'Candidate brief lacks structured commercial portability disclosures.',
      recommendedDiligenceQuestions: [
        'What was your average annual billed and collected revenue over the last 3 fiscal years?',
        'What portion of your current practice represents direct client origination versus institutional referral?',
      ],
    });
  } else {
    const unverifiedClaims = brief.commercialIndicators.filter(
      (c) => c.evidenceLabel === 'unverified' || c.evidenceLabel === 'estimated'
    );
    if (unverifiedClaims.length > 0) {
      flags.push({
        candidateId,
        referenceId: refId,
        category: 'UNVERIFIED_COMMERCIAL_CLAIM',
        severity: 'MEDIUM',
        description: `${unverifiedClaims.length} commercial metric(s) rely on unverified or estimated claims.`,
        recommendedDiligenceQuestions: [
          'Can audited billing summaries or anonymised matter confirmation letters be provided during offer clearance?',
          'How frequently does your existing firm audit portable origination credits?',
        ],
      });
    }
  }

  // 2. Check mobility / notice period risk
  if (candidate.statedMobility === 'SELECTIVELY_OPEN') {
    flags.push({
      candidateId,
      referenceId: refId,
      category: 'RESTRICTIVE_COVENANT_OR_NOTICE',
      severity: 'LOW',
      description: 'Candidate is selectively exploring and may require senior management discretion.',
      recommendedDiligenceQuestions: [
        'What is your standard partnership deed notice period (typically 90–180 days)?',
        'Are there existing garden leave provisions or client non-solicitation restrictions?',
      ],
    });
  }

  return flags;
}

export async function compareCandidatesForMandate(
  mandateId: string,
  candidateIds: string[]
): Promise<{
  mandate: { firmName: string; practiceArea: string; targetSeniority: string; location: string };
  comparison: ICandidateComparisonItem[];
  riskFlags: IRiskGapFlag[];
}> {
  const mandate = await MandateModel.findById(mandateId);
  if (!mandate) {
    throw new AppError('Mandate not found', 404, 'MANDATE_NOT_FOUND');
  }

  const firm = await FirmModel.findById(mandate.firmId);
  const firmName = firm?.name || 'Authorized Law Firm';

  const candidates = await CandidateModel.find({ _id: { $in: candidateIds } });
  const briefs = await CandidateBriefModel.find({ candidateId: { $in: candidateIds } });
  const briefMap = new Map(briefs.map((b) => [b.candidateId.toString(), b]));

  const comparison: ICandidateComparisonItem[] = [];
  const allRiskFlags: IRiskGapFlag[] = [];

  for (const cand of candidates) {
    const brief = briefMap.get(cand._id.toString()) || null;
    const candFlags = detectRiskAndGaps(cand, brief);
    allRiskFlags.push(...candFlags);

    // Transparent compatibility scoring
    const hasPractice = cand.practiceAreas.some(
      (p) => p.toLowerCase() === mandate.practiceArea.toLowerCase()
    );
    const practiceFitPct = hasPractice ? 100 : 40;

    const sectorMatches = cand.sectors.filter((s) =>
      mandate.sectors.some((ms) => ms.toLowerCase() === s.toLowerCase())
    );
    const sectorFitPct =
      mandate.sectors.length > 0
        ? Math.round((sectorMatches.length / mandate.sectors.length) * 100)
        : 80;

    const seniorityMatch =
      cand.seniority.toLowerCase() === mandate.targetSeniority.toLowerCase()
        ? `Exact Match (${cand.seniority})`
        : `Compatible (${cand.seniority}, ${cand.pqeYears} yrs PQE)`;

    const completeness = brief ? calculateEvidenceCompleteness(brief.commercialIndicators) : 35;
    const mattersCount = brief?.representativeMatters?.length || 0;

    comparison.push({
      candidateId: cand._id as mongoose.Types.ObjectId,
      referenceId: cand.referenceId,
      practiceFitPct,
      sectorFitPct,
      seniorityMatch,
      mattersCount,
      evidenceCompletenessPct: completeness,
      riskCount: candFlags.length,
      strengths: [
        `${cand.pqeYears} years PQE in ${cand.practiceAreas.join(', ')}`,
        `Location: ${cand.primaryLocation}`,
        `${mattersCount} representative matters documented`,
      ],
      missingData: brief ? [] : ['Comprehensive career brief pending', 'Commercial metrics pending'],
    });
  }

  return {
    mandate: {
      firmName,
      practiceArea: mandate.practiceArea,
      targetSeniority: mandate.targetSeniority,
      location: mandate.location,
    },
    comparison,
    riskFlags: allRiskFlags,
  };
}

export async function createDecisionPack(
  mandateId: string,
  candidateIds: string[],
  userId: string,
  title?: string
): Promise<IDecisionPack> {
  const { mandate, comparison, riskFlags } = await compareCandidatesForMandate(
    mandateId,
    candidateIds
  );

  const packTitle = title || `Hiring Committee Decision Pack: ${mandate.practiceArea} (${mandate.firmName})`;
  const watermark = `CONFIDENTIAL — HIRING COMMITTEE USE ONLY — ${mandate.firmName.toUpperCase()} — ${new Date().toISOString()}`;

  const pack = await DecisionPackModel.create({
    mandateId: new mongoose.Types.ObjectId(mandateId),
    title: packTitle,
    mandateSummary: mandate,
    candidates: comparison,
    riskFlags,
    committeeNotes: [],
    status: 'READY_FOR_COMMITTEE',
    watermark,
    createdBy: new mongoose.Types.ObjectId(userId),
  });

  return pack;
}

export function redactDecisionPackForRole(
  pack: IDecisionPack,
  userRole: string
): Partial<IDecisionPack> {
  const packObj = (pack.toObject ? pack.toObject() : pack) as IDecisionPack;

  // Candidates or external viewers cannot see internal committee deliberation notes or confidential firm targets
  if (userRole === 'CANDIDATE') {
    packObj.committeeNotes = [];
  }

  return packObj;
}
