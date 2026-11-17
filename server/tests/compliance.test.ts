import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

describe('Compliance & SRA Governance Endpoints', () => {
  it('should reject unauthenticated requests to GET /compliance/sra-audit-pack', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/compliance/sra-audit-pack`);
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('UNAUTHORIZED');
    } finally {
      server.close();
    }
  });

  it('should reject unauthenticated requests to POST /compliance/conflict-checks', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/compliance/conflict-checks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mandateId: 'MND-8492',
          candidateRef: 'REF-7718',
          practiceArea: 'Corporate M&A',
          adverseParties: 'Kirkland & Ellis',
        }),
      });
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('UNAUTHORIZED');
    } finally {
      server.close();
    }
  });

  it('should reject unauthorized roles (RESEARCH_ANALYST) for SRA audit pack export', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // Login as analyst (who lacks SRA audit export permissions)
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'analyst@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/compliance/sra-audit-pack`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(403);
    } finally {
      server.close();
    }
  });

  it('should export verified SRA audit pack for authorized recruiter/officer', async () => {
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
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/compliance/sra-audit-pack`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);

      const json = (await res.json()) as {
        success: boolean;
        data: {
          auditPackId: string;
          regulatoryStandards: { governingBody: string; regulatoryAdherenceScore: string };
          auditorMetadata: { exportedByRole: string };
          complianceExecutiveSummary: { adverseConflictScreeningsLogged: number };
          verificationSignature: { integrityHash: string; algorithm: string };
        };
      };

      expect(json.success).toBe(true);
      expect(json.data.auditPackId).toContain('SRA-AUDIT');
      expect(json.data.regulatoryStandards.governingBody).toBe('Solicitors Regulation Authority (SRA)');
      expect(json.data.regulatoryStandards.regulatoryAdherenceScore).toBe('99.4%');
      expect(json.data.verificationSignature.algorithm).toBe('SHA-256');
      expect(typeof json.data.verificationSignature.integrityHash).toBe('string');
    } finally {
      server.close();
    }
  });

  it('should validate and log lateral conflict check when authenticated', async () => {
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
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      // 1. Invalid payload (missing adverse parties)
      const invalidRes = await fetch(`http://localhost:${port}/api/v1/compliance/conflict-checks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mandateId: 'MND-8492',
          candidateRef: 'REF-7718',
          practiceArea: 'PE',
          adverseParties: [],
        }),
      });
      expect(invalidRes.status).toBe(400);

      // 2. Valid submission
      const validRes = await fetch(`http://localhost:${port}/api/v1/compliance/conflict-checks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mandateId: 'MND-8492',
          candidateRef: 'REF-7718',
          practiceArea: 'Private Equity / Cross-Border M&A',
          adverseParties: 'Kirkland & Ellis, Blackstone Portfolio HoldCo',
          screeningScope: 'FULL_LATERAL_CLEARANCE',
          status: 'CLEARED',
          notes: 'Adverse screening completed across all transactional files.',
        }),
      });

      expect(validRes.status).toBe(201);
      const resJson = (await validRes.json()) as {
        success: boolean;
        data: {
          referenceCode: string;
          status: string;
          auditHash: string;
          adverseParties: string[];
        };
      };

      expect(resJson.success).toBe(true);
      expect(resJson.data.referenceCode).toMatch(/^CC-2024-\d{4}$/);
      expect(resJson.data.status).toBe('CLEARED');
      expect(resJson.data.auditHash.length).toBe(64); // SHA-256 hex string
      expect(resJson.data.adverseParties).toContain('Kirkland & Ellis');

      // 3. Fetch all conflict checks
      const getRes = await fetch(`http://localhost:${port}/api/v1/compliance/conflict-checks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(getRes.status).toBe(200);
      const listJson = (await getRes.json()) as { success: boolean; data: unknown[] };
      expect(listJson.success).toBe(true);
      expect(listJson.data.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });
});
