import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { FirmModel } from '../src/models/firm.model.js';

describe('Phase 1 Differentiating Features Test Suite', () => {
  let authToken = '';
  let firmId = '';
  let placementId = '';

  it('authenticates recruiter session to retrieve test token', async () => {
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
            name: 'Apex Legal Chambers Test',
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
      } else {
        firmId = new mongoose.Types.ObjectId().toString();
      }
    } finally {
      server.close();
    }
  });

  /* -------------------------------------------------------------------------- */
  /*                      FEATURE 1: PORTABILITY CALIBRATION                    */
  /* -------------------------------------------------------------------------- */
  describe('Feature 1: Portability Calibration', () => {
    it('creates a new placement record', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/placements`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            candidateRef: 'LP-CAND-2026-001',
            mandateRef: 'LP-MAND-2026-001',
            firmId,
            practiceArea: 'Corporate M&A',
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as { success: boolean; data: { _id: string; candidateRef: string } };
        expect(data.success).toBe(true);
        expect(data.data.candidateRef).toBe('LP-CAND-2026-001');
        placementId = data.data._id;
      } finally {
        server.close();
      }
    });

    it('records a portability estimate and links revision 1', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/placements/${placementId}/estimate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            scenarios: {
              conservative: 35000000,
              expected: 50000000,
              optimistic: 65000000,
            },
            confidenceLevel: 'HIGH',
            evidenceMix: {
              auditedHistoryPct: 70,
              clientAttestationPct: 20,
              selfReportedPct: 10,
            },
            assumptions: ['3 core institutional clients transition in first 90 days'],
            riskFlags: ['Non-compete covenant window requires 90-day garden leave buffer'],
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as { success: boolean; data: { revision: number; confidenceLevel: string } };
        expect(data.success).toBe(true);
        expect(data.data.revision).toBe(1);
        expect(data.data.confidenceLevel).toBe('HIGH');
      } finally {
        server.close();
      }
    });

    it('locks estimate for immutability', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/placements/${placementId}/estimate/lock`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { lockedAt: string } };
        expect(data.success).toBe(true);
        expect(data.data.lockedAt).toBeDefined();
      } finally {
        server.close();
      }
    });

    it('records outcome checkpoints (Day 30 and Day 90)', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const cp30Res = await fetch(`http://localhost:${port}/api/v1/placements/${placementId}/checkpoints`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            day: 'DAY_30',
            actualOrigination: 12000000,
            clientsRetained: 2,
            teamMembersRetained: 1,
            notes: 'Initial matters transitioning smoothly',
            evidenceLabel: 'AUDITED',
          }),
        });
        expect(cp30Res.status).toBe(201);

        const cp90Res = await fetch(`http://localhost:${port}/api/v1/placements/${placementId}/checkpoints`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            day: 'DAY_90',
            actualOrigination: 48000000,
            clientsRetained: 3,
            teamMembersRetained: 2,
            notes: 'Core portable book realized near expected case',
            evidenceLabel: 'AUDITED',
          }),
        });
        expect(cp90Res.status).toBe(201);
      } finally {
        server.close();
      }
    });

    it('retrieves placement with estimates and checkpoints', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/placements/${placementId}`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            placement: { candidateRef: string };
            estimates: Array<{ revision: number }>;
            checkpoints: Array<{ day: string; actualOrigination: number }>;
          };
        };
        expect(data.success).toBe(true);
        expect(data.data.placement.candidateRef).toBe('LP-CAND-2026-001');
        expect(data.data.estimates.length).toBeGreaterThanOrEqual(1);
        expect(data.data.checkpoints.length).toBe(2);
      } finally {
        server.close();
      }
    });

    it('computes calibration analytics with insufficient data threshold handling', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/analytics/calibration`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            sampleSizeThreshold: number;
            totalPlacements: number;
            insufficientData: boolean;
            aggregates: { meanErrorPct: number; shareWithinTwentyPct: number };
          };
        };
        expect(data.success).toBe(true);
        expect(data.data.sampleSizeThreshold).toBe(5);
        expect(typeof data.data.insufficientData).toBe('boolean');
        expect(data.data.aggregates).toBeDefined();
      } finally {
        server.close();
      }
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                  FEATURE 2: FIRM READINESS & INTEGRATION                   */
  /* -------------------------------------------------------------------------- */
  describe('Feature 2: Firm Readiness & Integration', () => {
    let integrationPlanId = '';

    it('saves and updates firm readiness assessment', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/readiness`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            firmId,
            factors: [
              {
                factorKey: 'LEADERSHIP_SPONSOR',
                factorName: 'Managing Partner / Practice Head Sponsor',
                rating: 'STRONG',
                evidenceLabel: 'AUDITED',
                notes: 'Dedicated practice lead assigned for weekly touchpoints',
              },
              {
                factorKey: 'TECH_INFRASTRUCTURE',
                factorName: 'Document Management & Matter Intake',
                rating: 'ADEQUATE',
                evidenceLabel: 'SELF_REPORTED',
                notes: 'Standard cloud DMS in place',
              },
              {
                factorKey: 'BILLING_SYSTEMS',
                factorName: 'Split-Origination Billing Mechanism',
                rating: 'GAP',
                evidenceLabel: 'ATTESTED',
                notes: 'Cross-office matter attribution requires manual signoff',
              },
            ],
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { overallRating: string; factors: unknown[] } };
        expect(data.success).toBe(true);
        expect(data.data.overallRating).toBe('GAP');
        expect(data.data.factors.length).toBe(3);
      } finally {
        server.close();
      }
    });

    it('retrieves firm readiness assessment by firmId', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/readiness/${firmId}`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { firmId: string } };
        expect(data.success).toBe(true);
        expect(data.data.firmId).toBe(firmId);
      } finally {
        server.close();
      }
    });

    it('creates an integration plan for a placement', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/integration-plans`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            placementId,
            candidateRef: 'LP-CAND-2026-001',
            mandateRef: 'LP-MAND-2026-001',
            firmId,
            sponsorName: 'Senior Partner Rajesh Varma',
            sponsorRole: 'National Practice Head',
          }),
        });

        expect(res.status).toBe(201);
        const data = (await res.json()) as { success: boolean; data: { _id: string; milestones: unknown[] } };
        expect(data.success).toBe(true);
        expect(data.data.milestones.length).toBe(4); // 30, 90, 180, 365
        integrationPlanId = data.data._id;
      } finally {
        server.close();
      }
    });

    it('updates integration plan milestone status and metrics', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/integration-plans/${integrationPlanId}/milestones/0`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            completed: true,
            actualMetric: '100% systems access achieved, 2 clients on notice',
            notes: 'Day 30 onboarding signed off by sponsor',
          }),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: { milestones: Array<{ day: number; completed: boolean; completedAt: string }> };
        };
        expect(data.success).toBe(true);
        expect(data.data.milestones[0].completed).toBe(true);
        expect(data.data.milestones[0].completedAt).toBeDefined();
      } finally {
        server.close();
      }
    });

    it('fetches integration plan by placementId', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/integration-plans/${placementId}`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as { success: boolean; data: { candidateRef: string; sponsorName: string } };
        expect(data.success).toBe(true);
        expect(data.data.candidateRef).toBe('LP-CAND-2026-001');
        expect(data.data.sponsorName).toBe('Senior Partner Rajesh Varma');
      } finally {
        server.close();
      }
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                  FEATURE 4: TAMPER-EVIDENT AUDIT CERTIFICATE               */
  /* -------------------------------------------------------------------------- */
  describe('Feature 4: Tamper-Evident Audit Certificate', () => {
    let certificate: Record<string, unknown> = {};

    it('generates an HMAC-signed audit certificate for compliance', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        // Authenticate as Super Admin or Platform Admin for certificate generation
        const adminLoginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'admin@synthetic.legalpartner.local',
            password: 'LegalPartnerDev2026!',
          }),
        });
        const adminData = (await adminLoginRes.json()) as { data: { token: string } };
        const adminToken = adminData.data.token;

        const res = await fetch(`http://localhost:${port}/api/v1/compliance/audit-certificate`, {
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            certificateId: string;
            merkleRoot: string;
            signature: string;
            totalRecords: number;
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.certificateId).toBeDefined();
        expect(data.data.merkleRoot).toBeDefined();
        expect(data.data.signature).toBeDefined();
        certificate = data.data as unknown as Record<string, unknown>;
      } finally {
        server.close();
      }
    });

    it('verifies a valid certificate via public verify endpoint', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/compliance/audit-certificate/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(certificate),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            valid: boolean;
            reason: string;
            checkedScope: { certificateId: string; merkleRoot: string };
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.valid).toBe(true);
        expect(data.data.reason).toBe('Cryptographic signature and Merkle root verified');
      } finally {
        server.close();
      }
    });

    it('detects tampering and rejects modified certificate payload', async () => {
      const server = app.listen(0);
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;

      try {
        // Tamper with the totalRecords or merkleRoot
        const tamperedCert = {
          ...certificate,
          totalRecords: ((certificate.totalRecords as number) || 0) + 999,
        };

        const res = await fetch(`http://localhost:${port}/api/v1/compliance/audit-certificate/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(tamperedCert),
        });

        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          success: boolean;
          data: {
            valid: boolean;
            reason: string;
          };
        };

        expect(data.success).toBe(true);
        expect(data.data.valid).toBe(false);
        expect(data.data.reason).toContain('Cryptographic signature mismatch');
      } finally {
        server.close();
      }
    });
  });
});
