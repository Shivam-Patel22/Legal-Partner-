import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { FirmModel } from '../src/models/firm.model.js';
import { MandateModel } from '../src/models/mandate.model.js';

describe('Role-Specific Dashboards (FEATURE_ROLE_HOMES = true)', () => {
  beforeAll(() => {
    process.env.FEATURE_ROLE_HOMES = 'true';
  });

  afterAll(() => {
    delete process.env.FEATURE_ROLE_HOMES;
  });

  it('should return typed admin payload and homeType for SUPER_ADMIN', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const token = ((await loginRes.json()) as { data: { token: string } }).data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        success: boolean;
        data: {
          role: string;
          homeType: string;
          kpis: Array<{ key: string; value: unknown }>;
          sections: {
            usersByRole: unknown[];
            auditChainIntegrity: { valid: boolean; merkleRoot: string };
            systemHealth: { database: string };
          };
          researchMetrics?: unknown;
          candidateShortlists?: unknown;
        };
      };

      expect(body.success).toBe(true);
      expect(body.data.role).toBe('SUPER_ADMIN');
      expect(body.data.homeType).toBe('admin');
      expect(Array.isArray(body.data.kpis)).toBe(true);
      expect(body.data.sections.auditChainIntegrity.valid).toBe(true);
      expect(body.data.sections.usersByRole.length).toBeGreaterThan(0);
      // Verify fields from other roles are absent
      expect(body.data.researchMetrics).toBeUndefined();
      expect(body.data.candidateShortlists).toBeUndefined();
    } finally {
      server.close();
    }
  });

  it('should return typed payload and homeType for RESEARCH_ANALYST', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'analyst@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const token = ((await loginRes.json()) as { data: { token: string } }).data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        success: boolean;
        data: {
          role: string;
          homeType: string;
          kpis: Array<{ key: string; value: unknown }>;
          sections: {
            marketMap: unknown[];
            dataQualityQueue: unknown[];
            anonymisedCandidatePool: unknown[];
          };
          governanceSummary?: unknown;
        };
      };

      expect(body.success).toBe(true);
      expect(body.data.role).toBe('RESEARCH_ANALYST');
      expect(body.data.homeType).toBe('research_analyst');
      expect(body.data.kpis.length).toBeGreaterThanOrEqual(4);
      expect(body.data.sections.marketMap).toBeDefined();
      expect(body.data.governanceSummary).toBeUndefined();
    } finally {
      server.close();
    }
  });

  it('should return typed payload and homeType for ACCOUNT_MANAGER', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'account.manager@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const token = ((await loginRes.json()) as { data: { token: string } }).data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        success: boolean;
        data: {
          role: string;
          homeType: string;
          kpis: Array<{ key: string; value: unknown }>;
          sections: {
            accountHealth: Array<{ firmName: string; activeMandatesCount: number }>;
          };
        };
      };

      expect(body.success).toBe(true);
      expect(body.data.role).toBe('ACCOUNT_MANAGER');
      expect(body.data.homeType).toBe('account_manager');
      expect(body.data.sections.accountHealth.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });

  it('should enforce firm isolation: FIRM_USER of firm A never receives firm B data', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      // 1. Create Firm A and Firm B
      await FirmModel.findOneAndUpdate(
        { name: 'Firm Alpha LLP' },
        {
          name: 'Firm Alpha LLP',
          tier: 'TIER_1',
          headquarters: 'London',
          locations: ['London'],
          practiceStrengths: ['Private Equity'],
          partnerCompensationModel: 'LOCKSTEP',
        },
        { upsert: true, new: true }
      );

      const firmB = await FirmModel.findOneAndUpdate(
        { name: 'Firm Beta LLP' },
        {
          name: 'Firm Beta LLP',
          tier: 'TIER_2',
          headquarters: 'Paris',
          locations: ['Paris'],
          practiceStrengths: ['Tax'],
          partnerCompensationModel: 'LOCKSTEP',
        },
        { upsert: true, new: true }
      );

      // Create a mandate for Firm B
      await MandateModel.create({
        firmId: firmB._id,
        title: 'Confidential Tax Partner Beta Search',
        practiceArea: 'International Tax',
        sectors: ['Financial Services'],
        targetSeniority: 'EQUITY_PARTNER',
        location: 'Paris',
        status: 'OPEN',
        description: 'Private Firm B Search',
        minPqeYears: 10,
        referenceCode: 'MND-BETA-999',
      });

      // Login as managing partner (Apex Legal Chambers firm)
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'managing.partner@synthetic.apexfirm.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const token = ((await loginRes.json()) as { data: { token: string } }).data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        success: boolean;
        data: {
          role: string;
          homeType: string;
          sections: {
            myOpenMandates: Array<{ referenceCode: string; title: string }>;
            shortlistQueue: Array<{ candidateRef: string; fullName?: string; email?: string }>;
            conflictChecks: { disclaimer: string };
          };
        };
      };

      expect(body.data.homeType).toBe('firm_user');
      // Firm B's mandate MUST NOT appear in Firm A user's dashboard
      const betaMandate = body.data.sections.myOpenMandates.find((m) => m.referenceCode === 'MND-BETA-999');
      expect(betaMandate).toBeUndefined();

      // Candidate identity fields MUST NOT be included
      for (const candidate of body.data.sections.shortlistQueue) {
        expect(candidate.fullName).toBeUndefined();
        expect(candidate.email).toBeUndefined();
        expect(candidate.candidateRef).toBeDefined();
      }

      // Check the mandatory disclaimer line is present
      expect(body.data.sections.conflictChecks.disclaimer).toContain(
        "Final conflict clearance and legal review rest with the hiring firm's authorised legal team."
      );
    } finally {
      server.close();
    }
  });

  it('should enforce candidate isolation: CANDIDATE receives only their own profile data', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'candidate@synthetic.lawyer.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const token = ((await loginRes.json()) as { data: { token: string } }).data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        success: boolean;
        data: {
          role: string;
          homeType: string;
          kpis: Array<{ key: string }>;
          sections: {
            profileSummary?: { referenceId: string };
            nextSteps: unknown[];
            visibilityControls: unknown;
          };
          pipeline?: unknown;
          myOpenMandates?: unknown;
        };
      };

      expect(body.data.homeType).toBe('candidate');
      // No pipeline or mandates list in candidate portal
      expect(body.data.pipeline).toBeUndefined();
      expect(body.data.myOpenMandates).toBeUndefined();
      expect(body.data.sections.profileSummary?.referenceId).toBeDefined();
    } finally {
      server.close();
    }
  });

  it('should ignore ?viewAs for non-admins and honor it with preview:true for admins', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      // 1. Non-admin (analyst) attempts ?viewAs=SUPER_ADMIN
      const analystLogin = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'analyst@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const analystToken = ((await analystLogin.json()) as { data: { token: string } }).data.token;

      const nonAdminRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard?viewAs=SUPER_ADMIN`, {
        headers: { Authorization: `Bearer ${analystToken}` },
      });
      const nonAdminBody = (await nonAdminRes.json()) as { data: { role: string; homeType: string } };
      // Must ignore viewAs and return research_analyst
      expect(nonAdminBody.data.role).toBe('RESEARCH_ANALYST');
      expect(nonAdminBody.data.homeType).toBe('research_analyst');

      // 2. Admin previews CANDIDATE
      const adminLogin = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const adminToken = ((await adminLogin.json()) as { data: { token: string } }).data.token;

      const adminPreviewRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard?viewAs=CANDIDATE`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const adminPreviewBody = (await adminPreviewRes.json()) as {
        data: { role: string; homeType: string; preview?: boolean };
      };
      expect(adminPreviewBody.data.homeType).toBe('candidate');
      expect(adminPreviewBody.data.preview).toBe(true);
    } finally {
      server.close();
    }
  });

  it('should return typed payload for COMPLIANCE_OFFICER with disclaimer line', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'compliance@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const token = ((await loginRes.json()) as { data: { token: string } }).data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        data: {
          role: string;
          homeType: string;
          sections: {
            conflictCheckQueue: { disclaimer: string; checks: unknown[] };
          };
        };
      };

      expect(body.data.role).toBe('COMPLIANCE_OFFICER');
      expect(body.data.homeType).toBe('compliance');
      expect(body.data.sections.conflictCheckQueue.disclaimer).toBe(
        "Indicative only. Final conflict clearance and legal review rest with the hiring firm's authorised legal team."
      );
    } finally {
      server.close();
    }
  });

  it('should return 503 when the database is disconnected and FEATURE_ROLE_HOMES is true', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const token = ((await loginRes.json()) as { data: { token: string } }).data.token;

      // Mock readyState to 0 (disconnected)
      const originalReadyState = mongoose.connection.readyState;
      Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true });

      try {
        const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        expect(res.status).toBe(503);
        const body = (await res.json()) as { success: boolean; error: { code: string } };
        expect(body.success).toBe(false);
        expect(body.error.code).toBe('SERVICE_UNAVAILABLE');
      } finally {
        Object.defineProperty(mongoose.connection, 'readyState', {
          value: originalReadyState,
          configurable: true,
        });
      }
    } finally {
      server.close();
    }
  });
});
