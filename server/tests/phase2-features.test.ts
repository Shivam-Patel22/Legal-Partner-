import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';
import { FirmModel } from '../src/models/firm.model.js';
import { CandidateModel } from '../src/models/candidate.model.js';
import { runRetentionSweep } from '../src/scripts/retentionSweep.js';

describe('Phase 2 Differentiating Features Test Suite', () => {
  let authToken = '';
  let candidateAuthToken = '';
  let testFirmId = '';
  let testCandidateId = '';
  let testPackId = '';

  it('authenticates recruiter and candidate sessions to retrieve tokens', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // Recruiter login
      const recRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'recruiter@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const recData = (await recRes.json()) as { success: boolean; data: { token: string } };
      expect(recRes.status).toBe(200);
      expect(recData.success).toBe(true);
      authToken = recData.data.token;

      // Candidate login
      const candRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'candidate@synthetic.lawyer.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const candData = (await candRes.json()) as { success: boolean; data: { token: string } };
      expect(candRes.status).toBe(200);
      expect(candData.success).toBe(true);
      candidateAuthToken = candData.data.token;

      // Fetch or seed firm
      let firm = await FirmModel.findOne();
      if (!firm) {
        firm = await FirmModel.create({
          name: 'Freshfields Bruckhaus Deringer',
          tier: 'Magic Circle',
          headquarters: 'London',
          locations: ['London', 'New York'],
          practiceStrengths: ['Private Equity & M&A', 'Corporate Governance'],
          partnerCompensationModel: 'LOCKSTEP',
          cultureNotes: 'Elite global transactional firm',
          isActive: true,
        });
      }
      testFirmId = firm._id.toString();

      // Fetch or seed candidate
      let candidate = await CandidateModel.findOne();
      if (!candidate) {
        candidate = await CandidateModel.create({
          referenceId: 'LP-CAND-PHASE2-001',
          seniority: 'PARTNER',
          pqeYears: 16,
          practiceAreas: ['Private Equity & M&A', 'Corporate Governance'],
          sectors: ['Financial Institutions', 'Private Equity'],
          primaryLocation: 'London',
          currentFirmTier: 'TIER_1',
          anonymisedSummary: 'Senior Private Equity & M&A partner with transatlantic track record.',
          statedMobility: 'ACTIVELY_EXPLORING',
          isActive: true,
        });
      }
      testCandidateId = candidate._id.toString();
    } finally {
      server.close();
    }
  });

  /* -------------------------------------------------------------------------- */
  /*               FEATURE 3: CONFLICT-READY CLEARANCE PACK & TIMING           */
  /* -------------------------------------------------------------------------- */
  describe('Feature 3: Conflict-Ready Clearance Pack & Timing', () => {
    it('creates a new conflict clearance pack with parties assessed and legal notice', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/clearance-packs`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            candidateId: testCandidateId,
            firmId: testFirmId,
            partiesAssessed: [
              {
                name: 'Apollo Sovereign Wealth Fund',
                role: 'Adverse Party',
                matterType: 'Cross-Border Restructuring',
                status: 'CLEAR',
              },
              {
                name: 'Blackstone Credit Alpha',
                role: 'Direct Client',
                matterType: 'Leveraged Buyout',
                status: 'POTENTIAL_CONFLICT',
                notes: 'Ethical wall screening required for London debt finance team',
              },
            ],
            ethicalWallsRequired: true,
            ethicalWallDetails: 'Screening required for London Debt Finance practice.',
            minimumNecessaryScope: 'Strictly limited to adversary and co-party commercial matters.',
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            pack: {
              _id: string;
              status: string;
              ethicalWallsRequired: boolean;
              disclaimer: string;
              partiesAssessed: Array<{ name: string; status: string }>;
            };
            timeline: {
              milestones: Array<{ stage: string }>;
            };
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.pack._id).toBeDefined();
        testPackId = data.data.pack._id;
        expect(data.data.pack.status).toBe('DRAFT');
        expect(data.data.pack.ethicalWallsRequired).toBe(true);
        expect(data.data.pack.disclaimer).toContain('Indicative only. Final conflict clearance');
        expect(data.data.pack.partiesAssessed.length).toBe(2);
        expect(data.data.timeline.milestones[0].stage).toBe('PACK_CREATED');
      } finally {
        server.close();
      }
    });

    it('lists clearance packs and retrieves specific pack details with timeline', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const listRes = await fetch(`http://localhost:${port}/api/v1/clearance-packs?firmId=${testFirmId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(listRes.status).toBe(200);
        const listData = (await listRes.json()) as { success: boolean; data: Array<{ _id: string }> };
        expect(listData.success).toBe(true);
        expect(listData.data.some((p) => p._id === testPackId)).toBe(true);

        const getRes = await fetch(`http://localhost:${port}/api/v1/clearance-packs/${testPackId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(getRes.status).toBe(200);
        const getData = (await getRes.json()) as {
          success: boolean;
          data: {
            pack: { _id: string; partiesAssessed: unknown[] };
            timeline: { milestones: unknown[] };
          };
        };
        expect(getData.success).toBe(true);
        expect(getData.data.pack._id).toBe(testPackId);
        expect(getData.data.timeline).toBeDefined();
      } finally {
        server.close();
      }
    });

    it('updates clearance timeline stage to CLEARED and records elapsed time', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/clearance-packs/${testPackId}/timeline`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            stage: 'FINAL_CONFLICT_APPROVAL',
            status: 'CLEARED',
            notes: 'Hiring committee signed off on ethical wall arrangement',
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            pack: { status: string; clearedAt: string };
            timeline: { elapsedHours: number; milestones: Array<{ stage: string }> };
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.pack.status).toBe('CLEARED');
        expect(data.data.pack.clearedAt).toBeDefined();
        expect(data.data.timeline.milestones.length).toBeGreaterThanOrEqual(2);
      } finally {
        server.close();
      }
    });

    it('exports clearance pack in JSON and CSV formats', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        // Export JSON
        const jsonRes = await fetch(`http://localhost:${port}/api/v1/clearance-packs/${testPackId}/export?format=json`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(jsonRes.status).toBe(200);
        const jsonData = (await jsonRes.json()) as {
          success: boolean;
          data: { clearancePack: { _id: string }; legalNotice: string };
        };
        expect(jsonData.success).toBe(true);
        expect(jsonData.data.clearancePack._id).toBe(testPackId);
        expect(jsonData.data.legalNotice).toContain('Indicative only');

        // Export CSV
        const csvRes = await fetch(`http://localhost:${port}/api/v1/clearance-packs/${testPackId}/export?format=csv`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(csvRes.status).toBe(200);
        expect(csvRes.headers.get('content-type')).toContain('text/csv');
        const csvText = await csvRes.text();
        expect(csvText).toContain('Party Name,Party Role,Matter Type,Conflict Status,Notes');
        expect(csvText).toContain('Apollo Sovereign Wealth Fund');
      } finally {
        server.close();
      }
    });

    it('retrieves aggregate clearance timing analytics', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/analytics/clearance-timing`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            totalClearedPacks: number;
            averageDaysToClear: number;
            benchmarkTargetDays: number;
            legalNotice: string;
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.totalClearedPacks).toBeGreaterThanOrEqual(1);
        expect(data.data.benchmarkTargetDays).toBe(14);
        expect(data.data.legalNotice).toContain('Indicative only');
      } finally {
        server.close();
      }
    });
  });

  /* -------------------------------------------------------------------------- */
  /*            FEATURE 5: DPDP CONSENT LEDGER & DATA PRINCIPAL WORKFLOWS       */
  /* -------------------------------------------------------------------------- */
  describe('Feature 5: DPDP Consent Ledger & Workflows', () => {
    let testConsentId = '';
    let testRequestId = '';

    it('registers unbundled DPDP consent record and retrieves active consents', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/dpdp/consents`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            candidateId: testCandidateId,
            firmId: testFirmId,
            purpose: 'LATERAL_REPRESENTATION_AND_CONFLICT_EVALUATION',
            unbundledConsentFlags: {
              lateralRepresentation: true,
              conflictReview: true,
              portabilityVerification: false,
            },
            retentionMonths: 12,
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            _id: string;
            status: string;
            unbundledConsentFlags: { portabilityVerification: boolean };
          };
        };

        expect(data.success).toBe(true);
        expect(data.data._id).toBeDefined();
        testConsentId = data.data._id;
        expect(data.data.status).toBe('ACTIVE');
        expect(data.data.unbundledConsentFlags.portabilityVerification).toBe(false);

        // Query active consents
        const listRes = await fetch(
          `http://localhost:${port}/api/v1/dpdp/consents?candidateId=${testCandidateId}&status=ACTIVE`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        expect(listRes.status).toBe(200);
        const listData = (await listRes.json()) as { success: boolean; data: Array<{ _id: string }> };
        expect(listData.data.some((c) => c._id === testConsentId)).toBe(true);
      } finally {
        server.close();
      }
    });

    it('processes consent withdrawal and updates consent status', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/dpdp/consents/${testConsentId}/withdraw`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: { status: string; withdrawnAt: string };
        };
        expect(data.success).toBe(true);
        expect(data.data.status).toBe('WITHDRAWN');
        expect(data.data.withdrawnAt).toBeDefined();
      } finally {
        server.close();
      }
    });

    it('creates and updates Data Principal rights requests (Access / Correction)', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/dpdp/requests`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            candidateId: testCandidateId,
            requestType: 'ACCESS',
            notes: 'Principal requested disclosure of data shared with hiring firms.',
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as {
          success: boolean;
          data: { _id: string; status: string; deadlineAt: string };
        };
        expect(data.success).toBe(true);
        expect(data.data._id).toBeDefined();
        testRequestId = data.data._id;
        expect(data.data.status).toBe('PENDING');

        // Update status to FULFILLED
        const updateRes = await fetch(`http://localhost:${port}/api/v1/dpdp/requests/${testRequestId}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: 'FULFILLED',
            notes: 'Access dossier provided to candidate via encrypted channel.',
          }),
        });

        expect(updateRes.status).toBe(200);
        const updateData = (await updateRes.json()) as {
          success: boolean;
          data: { status: string; resolvedAt: string };
        };
        expect(updateData.success).toBe(true);
        expect(updateData.data.status).toBe('FULFILLED');
        expect(updateData.data.resolvedAt).toBeDefined();
      } finally {
        server.close();
      }
    });

    it('records a security breach incident with 72-hour notification countdown', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/dpdp/breaches`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: 'Unauthorised API Token Revocation Alert',
            severity: 'HIGH',
            affectedPrincipalsCount: 3,
            description: 'Detected transient anomaly during credential validation. Containment initiated.',
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as {
          success: boolean;
          data: { incidentRef: string; deadline72h: string; status: string };
        };
        expect(data.success).toBe(true);
        expect(data.data.incidentRef).toMatch(/^BR-/);
        expect(data.data.status).toBe('RECORDED');

        // Verify countdown calculation in list
        const listRes = await fetch(`http://localhost:${port}/api/v1/dpdp/breaches`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(listRes.status).toBe(200);
        const listData = (await listRes.json()) as {
          success: boolean;
          data: Array<{ incidentRef: string; hoursRemaining: number }>;
        };
        expect(listData.success).toBe(true);
        const created = listData.data.find((b) => b.incidentRef === data.data.incidentRef);
        expect(created).toBeDefined();
        expect(created!.hoursRemaining).toBeGreaterThan(70);
      } finally {
        server.close();
      }
    });

    it('executes Right to Erasure, generates cryptographic receipt, and preserves statutory audit hash', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/dpdp/execute-erasure`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            candidateRef: testCandidateId,
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            receiptId: string;
            candidateRef: string;
            erasedCategories: string[];
            retainedAuditSummary: string;
            cryptographicProof: string;
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.receiptId).toMatch(/^erasure_/);
        expect(data.data.cryptographicProof.length).toBe(64);
        expect(data.data.retainedAuditSummary).toContain('Cryptographic SHA-256 audit ledger hashes');
        expect(data.data.erasedCategories.length).toBeGreaterThanOrEqual(3);

        // Fetch receipt by candidate ref
        const receiptRes = await fetch(`http://localhost:${port}/api/v1/dpdp/erasure-receipts/${testCandidateId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(receiptRes.status).toBe(200);
        const receiptData = (await receiptRes.json()) as { success: boolean; data: { receiptId: string } };
        expect(receiptData.data.receiptId).toBe(data.data.receiptId);
      } finally {
        server.close();
      }
    });

    it('executes retention sweep script to identify and withdraw expired consents', async () => {
      const sweepResult = await runRetentionSweep();
      expect(sweepResult).toBeDefined();
      expect(typeof sweepResult.scanned).toBe('number');
      expect(typeof sweepResult.expiredCount).toBe('number');
      expect(sweepResult.completedAt).toBeInstanceOf(Date);
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                  FEATURE 6: CANDIDATE-SIDE VALUE & SOVEREIGNTY            */
  /* -------------------------------------------------------------------------- */
  describe('Feature 6: Candidate-Side Value', () => {
    it('records and retrieves anonymised profile access history ("Who viewed my profile")', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        // Record profile access event
        const recordRes = await fetch(`http://localhost:${port}/api/v1/candidate/record-view`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            candidateId: testCandidateId,
            practiceAreaViewed: 'Private Equity M&A',
            viewerFirmTier: 'Silver Circle Practice',
          }),
        });

        expect(recordRes.status).toBe(201);

        // Candidate retrieves access history
        const getRes = await fetch(
          `http://localhost:${port}/api/v1/candidate/access-history?candidateId=${testCandidateId}`,
          {
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );

        expect(getRes.status).toBe(200);
        const getData = (await getRes.json()) as {
          success: boolean;
          data: {
            totalViews: number;
            events: Array<{ viewerFirmTier: string; practiceAreaViewed: string }>;
          };
        };

        expect(getData.success).toBe(true);
        expect(getData.data.totalViews).toBeGreaterThanOrEqual(1);
        expect(getData.data.events[0].viewerFirmTier).toBe('Silver Circle Practice');
      } finally {
        server.close();
      }
    });

    it('generates an objective rule-based fit summary without automated scoring or subjective ranking', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(
          `http://localhost:${port}/api/v1/candidate/private-fit-report?candidateId=${testCandidateId}`,
          {
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            primaryPracticeArea: string;
            objectiveStrengths: string[];
            lateralMobilityFactors: Array<{ factor: string; status: string }>;
            governanceDisclaimer: string;
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.primaryPracticeArea).toBeDefined();
        expect(data.data.objectiveStrengths.length).toBeGreaterThanOrEqual(2);
        expect(data.data.lateralMobilityFactors.length).toBeGreaterThanOrEqual(3);
        expect(data.data.governanceDisclaimer).toContain('strictly prohibits predictive automated profiling');
      } finally {
        server.close();
      }
    });

    it('allows candidate to trigger right to erasure with immediate cryptographic receipt', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/candidate/request-erasure`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${candidateAuthToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            candidateId: testCandidateId,
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: { receiptId: string; cryptographicProof: string };
        };
        expect(data.success).toBe(true);
        expect(data.data.receiptId).toBeDefined();
        expect(data.data.cryptographicProof).toBeDefined();
      } finally {
        server.close();
      }
    });
  });
});
