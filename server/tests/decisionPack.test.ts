import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import {
  calculateEvidenceCompleteness,
  detectRiskAndGaps,
} from '../src/services/decisionPack.service.js';
import { ICommercialIndicator } from '../src/models/candidateBrief.model.js';
import { ICandidate } from '../src/models/candidate.model.js';
import { app } from '../src/app.js';

describe('Phase 3: Decision Pack & Comparison Logic', () => {
  it('should calculate weighted evidence completeness accurately', () => {
    const verifiedOnly: ICommercialIndicator[] = [
      {
        metricName: 'Annual Portable Book',
        value: '₹10 Cr',
        evidenceLabel: 'verified',
        source: 'SRA Certificate',
        recordedDate: '2026-10-01',
      },
    ];
    expect(calculateEvidenceCompleteness(verifiedOnly)).toBe(100);

    const mixed: ICommercialIndicator[] = [
      {
        metricName: 'Annual Portable Book',
        value: '₹10 Cr',
        evidenceLabel: 'verified',
        source: 'SRA Certificate',
        recordedDate: '2026-10-01',
      },
      {
        metricName: 'Historical Personal Billing',
        value: '₹6 Cr',
        evidenceLabel: 'unverified',
        source: 'Candidate Anecdote',
        recordedDate: '2026-10-01',
      },
    ];
    // (100 + 20) / 2 = 60
    expect(calculateEvidenceCompleteness(mixed)).toBe(60);
  });

  it('should detect risk flags and generate diligence questions for unverified claims', () => {
    const mockCandidate = {
      _id: new mongoose.Types.ObjectId(),
      referenceId: 'LP-TEST-001',
      statedMobility: 'SELECTIVELY_OPEN',
    } as unknown as ICandidate;

    const mockBrief = {
      commercialIndicators: [
        {
          metricName: 'Portable Book',
          value: '₹12 Cr',
          evidenceLabel: 'unverified',
          source: 'Word of mouth',
          recordedDate: '2026-10-01',
        },
      ],
    } as unknown as ICandidateBrief;

    const flags = detectRiskAndGaps(mockCandidate, mockBrief);
    expect(flags.length).toBeGreaterThanOrEqual(1);

    const unverifiedFlag = flags.find((f) => f.category === 'UNVERIFIED_COMMERCIAL_CLAIM');
    expect(unverifiedFlag).toBeDefined();
    expect(unverifiedFlag?.severity).toBe('MEDIUM');
    expect(unverifiedFlag?.recommendedDiligenceQuestions.length).toBeGreaterThan(0);
  });

  it('should reject unauthenticated requests to comparison endpoint with 401', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/decision-packs/comparison?mandateId=123&candidateIds=456`);
      const body = (await res.json()) as { success: boolean; error: { code: string } };

      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('UNAUTHORIZED');
    } finally {
      server.close();
    }
  });
});
