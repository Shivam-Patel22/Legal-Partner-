import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { FirmModel } from '../src/models/firm.model.js';
import { CandidateModel } from '../src/models/candidate.model.js';
import { MandateModel } from '../src/models/mandate.model.js';

describe('Phase 3 Differentiating Features Test Suite', () => {
  let authToken = '';
  let firmId = '';
  let candidateId = '';
  let candidateRef = '';
  let mandateId = '';
  let liftOutId = '';
  let benchMapId = '';

  it('authenticates recruiter session to retrieve test token and sets up mock records', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'recruiter@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });

      expect(loginRes.status).toBe(200);
      const data = (await loginRes.json()) as { data: { token: string } };
      authToken = data.data.token;
      expect(authToken).toBeDefined();

      if (mongoose.connection.readyState === 1) {
        let firm = await FirmModel.findOne();
        if (!firm) {
          firm = await FirmModel.create({
            name: 'Phase3 Apex Chambers',
            tier: 'TIER_1',
            headquarters: 'Mumbai',
            locations: ['Mumbai', 'Delhi NCR'],
            practiceStrengths: ['Corporate M&A'],
            partnerCompensationModel: 'MODIFIED_LOCKSTEP',
            cultureNotes: 'High-growth transactional focus',
            isActive: true,
          });
        }
        firmId = firm._id.toString();

        let candidate = await CandidateModel.findOne();
        if (!candidate) {
          candidate = await CandidateModel.create({
            referenceId: 'CAN-P3-001',
            primaryPractice: 'Corporate M&A',
            subPractices: ['Private Equity'],
            yearsOfExperience: 14,
            currentDesignation: 'Partner',
            currentFirmTier: 'TIER_1',
            status: 'AVAILABLE',
            stage: 'IDENTIFIED',
            portabilityConfidence: 'HIGH',
            estimatedPortabilityPercentage: 75,
            verificationStatus: 'SELF_REPORTED',
            geographicPreference: ['Mumbai'],
          });
        }
        candidateId = candidate._id.toString();
        candidateRef = candidate.referenceId;

        let mandate = await MandateModel.findOne();
        if (!mandate) {
          mandate = await MandateModel.create({
            firmId: firm._id,
            title: 'Senior M&A Partner Mandate',
            practiceGroup: 'Corporate M&A',
            seniorityLevel: 'PARTNER',
            status: 'OPEN',
            targetBookSizeMin: 10000000,
            targetBookSizeMax: 25000000,
            confidentialityLevel: 'CONFIDENTIAL',
          });
        }
        mandateId = mandate._id.toString();
      } else {
        firmId = new mongoose.Types.ObjectId().toString();
        candidateId = new mongoose.Types.ObjectId().toString();
        candidateRef = 'CAN-P3-001';
        mandateId = new mongoose.Types.ObjectId().toString();
      }
    } finally {
      server.close();
    }
  });

  /* -------------------------------------------------------------------------- */
  /*                      FEATURE 7: TEAM LIFT-OUT SUPPORT                      */
  /* -------------------------------------------------------------------------- */
  describe('Feature 7: Team Lift-Out Support', () => {
    it('creates a new team lift-out group with members and aggregated portability', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/lift-outs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            name: 'Corporate M&A Practice Lift-Out Unit',
            leadCandidateId: candidateRef,
            originatingFirmId: 'Indus Juris Associates',
            targetFirmId: firmId,
            practiceArea: 'Corporate M&A',
            members: [
              {
                candidateId: candidateRef,
                candidateName: 'Lead Partner',
                roleInGroup: 'LEAD_PARTNER',
                portableBookEst: '£3.5M',
                noticePeriodMonths: 6,
                criticality: 'KEY_PERSON',
              },
              {
                candidateId: 'CAN-P3-002',
                candidateName: 'Senior Associate 1',
                roleInGroup: 'SENIOR_ASSOCIATE',
                portableBookEst: '£1.0M',
                noticePeriodMonths: 3,
                criticality: 'ESSENTIAL',
              },
            ],
            aggregatedPortability: {
              totalEstimatedBook: '£4.5M',
              combinedPortablePct: 75,
              verifiedEvidenceMix: { AUDITED_HISTORICAL: 60, REPRESENTED_CONFIRMED: 40 },
            },
            keyPersonDependencies: [candidateRef],
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            _id: string;
            members: unknown[];
            disclaimer: string;
          };
        };
        expect(data.success).toBe(true);
        expect(data.data._id).toBeDefined();
        expect(data.data.members.length).toBe(2);
        expect(data.data.disclaimer).toContain('Indicative only');
        liftOutId = data.data._id;
      } finally {
        server.close();
      }
    });

    it('lists team lift-out groups', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/lift-outs`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: Array<{ _id: string; name: string }> };
        expect(data.success).toBe(true);
        expect(data.data.length).toBeGreaterThanOrEqual(1);
      } finally {
        server.close();
      }
    });

    it('adds an additional member to the lift-out team and updates group members', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/lift-outs/${liftOutId}/members`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            candidateId: 'CAN-P3-003',
            candidateName: 'Junior Associate 1',
            roleInGroup: 'ASSOCIATE',
            portableBookEst: '£0.5M',
            noticePeriodMonths: 2,
            criticality: 'COMPLEMENTARY',
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { members: unknown[] } };
        expect(data.success).toBe(true);
        expect(data.data.members.length).toBe(3);
      } finally {
        server.close();
      }
    });

    it('generates per-member clearance pack matrix with legal disclaimer', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/lift-outs/${liftOutId}/clearance-pack-matrix`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            liftOutId: string;
            totalMembers: number;
            membersClearanceMatrix: Array<{ candidateId: string; clearanceChecklist: string[]; clearanceStatus: string }>;
            disclaimer: string;
          };
        };
        expect(data.success).toBe(true);
        expect(data.data.liftOutId).toBe(liftOutId);
        expect(data.data.totalMembers).toBe(3);
        expect(data.data.membersClearanceMatrix.length).toBe(3);
        expect(data.data.disclaimer).toContain('Indicative only');
      } finally {
        server.close();
      }
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                  FEATURE 8: SUCCESSION & BENCH-DEPTH MAP                   */
  /* -------------------------------------------------------------------------- */
  describe('Feature 8: Succession & Bench-Depth Map', () => {
    it('assesses practice group bench depth, detects single-partner risk and calculates urgency', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/bench-maps`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            firmId,
            practiceArea: 'Dispute Resolution & Arbitration',
            seniorPartnersCount: 1, // Single partner trigger
            counselAssociatesCount: 1,
            partnerRetirementHorizonYears: 2, // Low retirement horizon
            notes: 'High concentration on single lead disputes partner with impending retirement horizon.',
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            _id: string;
            singlePartnerRisk: boolean;
            successionUrgency: string;
            benchDepthRatio: number;
            ruleText: string;
          };
        };
        expect(data.success).toBe(true);
        expect(data.data._id).toBeDefined();
        expect(data.data.singlePartnerRisk).toBe(true);
        expect(['HIGH', 'CRITICAL']).toContain(data.data.successionUrgency);
        expect(data.data.ruleText).toContain('Rule:');
        benchMapId = data.data._id;
      } finally {
        server.close();
      }
    });

    it('retrieves bench maps list and filters by firmId', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const listRes = await fetch(`http://localhost:${port}/api/v1/bench-maps`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(listRes.status).toBe(200);
        const listData = (await listRes.json()) as { success: boolean; data: Array<{ _id: string }> };
        expect(listData.success).toBe(true);
        expect(listData.data.length).toBeGreaterThanOrEqual(1);

        const firmRes = await fetch(`http://localhost:${port}/api/v1/bench-maps/firm/${firmId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(firmRes.status).toBe(200);
        const firmData = (await firmRes.json()) as { success: boolean; data: Array<{ _id: string; singlePartnerRisk: boolean }> };
        expect(firmData.success).toBe(true);
        expect(firmData.data.length).toBeGreaterThanOrEqual(1);
        expect(firmData.data.some((d) => d.singlePartnerRisk)).toBe(true);

        const idRes = await fetch(`http://localhost:${port}/api/v1/bench-maps/${benchMapId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        expect(idRes.status).toBe(200);
        const idData = (await idRes.json()) as { success: boolean; data: { _id: string } };
        expect(idData.success).toBe(true);
        expect(idData.data._id).toBe(benchMapId);
      } finally {
        server.close();
      }
    });

    it('evaluates resilient bench depth with adequate partner coverage', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/bench-maps`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            firmId,
            practiceArea: 'Banking & Finance',
            seniorPartnersCount: 5,
            counselAssociatesCount: 15,
            partnerRetirementHorizonYears: 7,
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            singlePartnerRisk: boolean;
            successionUrgency: string;
            benchDepthRatio: number;
          };
        };
        expect(data.success).toBe(true);
        expect(data.data.singlePartnerRisk).toBe(false);
        expect(data.data.successionUrgency).toBe('LOW');
        expect(data.data.benchDepthRatio).toBeGreaterThan(1.5);
      } finally {
        server.close();
      }
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                        FEATURE 9: AI-READINESS TAGS                         */
  /* -------------------------------------------------------------------------- */
  describe('Feature 9: AI-Readiness Tags', () => {
    it('attaches descriptive AI-readiness tags to candidate profile', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/ai-readiness/candidate/${candidateId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            toolsUsed: ['Harvey AI', 'CoCounsel', 'Robin AI'],
            workflowIntegrationExperience: true,
            notes: 'Extensive hands-on production use in multi-jurisdictional buyout transactions.',
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { _id: string; aiReadiness: { toolsUsed: string[]; workflowIntegrationExperience: boolean } } };
        expect(data.success).toBe(true);
        expect(data.data.aiReadiness.toolsUsed).toContain('Harvey AI');
        expect(data.data.aiReadiness.workflowIntegrationExperience).toBe(true);
      } finally {
        server.close();
      }
    });

    it('attaches AI-readiness tags to law firm profile', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/ai-readiness/firm/${firmId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            legalTechStack: ['Harvey Enterprise', 'Luminance'],
            workflowMaturity: 'SCALED',
            genAIPoliciesInPlace: true,
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { _id: string; aiReadiness: { genAIPoliciesInPlace: boolean; workflowMaturity: string } } };
        expect(data.success).toBe(true);
        expect(data.data.aiReadiness.genAIPoliciesInPlace).toBe(true);
        expect(data.data.aiReadiness.workflowMaturity).toBe('SCALED');
      } finally {
        server.close();
      }
    });

    it('attaches AI-readiness requirements to hiring mandate', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/ai-readiness/mandate/${mandateId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            requiresAIFamiliarity: true,
            expectedTools: ['Harvey AI'],
            maturityRequirement: 'INTERMEDIATE',
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { _id: string; aiReadiness: { expectedTools: string[] } } };
        expect(data.success).toBe(true);
        expect(data.data.aiReadiness.expectedTools).toContain('Harvey AI');
      } finally {
        server.close();
      }
    });

    it('performs descriptive tag filtering without automated predictive scoring', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/ai-readiness/candidates?tool=Harvey%20AI`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: Array<{ _id: string; referenceId: string; aiReadiness: { toolsUsed: string[] } }>;
        };
        expect(data.success).toBe(true);
        expect(data.data.length).toBeGreaterThanOrEqual(1);
        expect(data.data[0].aiReadiness.toolsUsed).toContain('Harvey AI');
      } finally {
        server.close();
      }
    });
  });
});
