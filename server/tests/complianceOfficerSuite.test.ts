import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel, IUser } from '../src/models/user.model.js';
import { PortabilityAssessmentModel } from '../src/models/portabilityAssessment.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { ROLE_PERMISSIONS_MATRIX } from '../src/utils/permissions.js';
import http from 'http';

describe('Compliance & Ethics Officer Suite', () => {
  let server: http.Server;
  let port: number;

  let complianceUser: IUser;
  let recruiterUser: IUser;
  let adminUser: IUser;

  let complianceToken: string;
  let recruiterToken: string;
  let adminToken: string;

  beforeAll(async () => {
    await connectDB();
    await PortabilityAssessmentModel.deleteMany({ candidateRef: 'REF-7718' });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    port = (server.address() as { port: number }).port;

    const timestamp = Date.now();

    complianceUser = await UserModel.create({
      email: `compliance-${timestamp}@test.local`,
      passwordHash: 'test_hash_compliance',
      role: 'COMPLIANCE_OFFICER',
      fullName: 'Eleanor Vance',
      isActive: true,
      mfaEnabled: true,
    });
    complianceToken = createSessionToken({
      id: complianceUser._id.toString(),
      email: complianceUser.email,
      role: complianceUser.role,
      fullName: complianceUser.fullName,
    });

    recruiterUser = await UserModel.create({
      email: `recruiter-${timestamp}@test.local`,
      passwordHash: 'test_hash_recruiter',
      role: 'RECRUITER',
      fullName: 'Marcus Sterling',
      isActive: true,
    });
    recruiterToken = createSessionToken({
      id: recruiterUser._id.toString(),
      email: recruiterUser.email,
      role: recruiterUser.role,
      fullName: recruiterUser.fullName,
    });

    adminUser = await UserModel.create({
      email: `admin-${timestamp}@test.local`,
      passwordHash: 'test_hash_admin',
      role: 'SUPER_ADMIN',
      fullName: 'Alexander Wright',
      isActive: true,
      mfaEnabled: true,
    });
    adminToken = createSessionToken({
      id: adminUser._id.toString(),
      email: adminUser.email,
      role: adminUser.role,
      fullName: adminUser.fullName,
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  /* -------------------------------------------------------------------------- */
  /*                       1. MANDATES OVERSIGHT TESTS                          */
  /* -------------------------------------------------------------------------- */
  describe('Mandates Oversight', () => {
    it('allows COMPLIANCE_OFFICER to view active mandates and returns total count', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/mandates`, {
        headers: { Authorization: `Bearer ${complianceToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
      expect(typeof json.total).toBe('number');
      expect(json.total).toBeGreaterThanOrEqual(1);
    });

    it('forbids COMPLIANCE_OFFICER from creating new mandates (read-only oversight)', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/mandates`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${complianceToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Unauthorized Compliance Mandate',
          practiceArea: 'Corporate',
          targetSeniority: 'Partner',
          location: 'London',
          description: 'This attempt should be blocked by role authorization.',
        }),
      });

      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('FORBIDDEN');
    });
  });

  /* -------------------------------------------------------------------------- */
  /*               2. CONSENT & NDA GOVERNANCE REGISTER TESTS                   */
  /* -------------------------------------------------------------------------- */
  describe('Consent & NDA Governance Register', () => {
    let createdConsentId: string;

    it('returns summary metrics and register records', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/consents/summary`, {
        headers: { Authorization: `Bearer ${complianceToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(typeof json.data.total).toBe('number');
      expect(typeof json.data.pending).toBe('number');
    });

    it('creates a new candidate consent record with cryptographic SHA-256 hash', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/consents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${recruiterToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          candidateRef: 'REF-7718',
          targetFirm: 'Slaughter and May',
          targetFirmTier: 'Magic Circle',
          purpose: 'DPDP explicit consent for partner panel review',
          stage: 'Staged Anonymized Disclosure',
        }),
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.referenceCode).toMatch(/^AUTH-/);
      expect(json.data.status).toBe('PENDING_REVIEW');
      expect(json.data.recordHash).toBeDefined();
      expect(json.data.recordHash.length).toBe(64); // SHA-256 hex length
      createdConsentId = json.data.id || json.data._id;
    });

    it('allows COMPLIANCE_OFFICER to review and approve consent, advancing the hash chain', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/consents/${createdConsentId}/review`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${complianceToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'APPROVE',
          notes: 'SRA conflict check clear. Bilateral NDA verified.',
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.status).toBe('APPROVED');
      expect(json.data.previousHash).toBeDefined();
      expect(json.data.auditEntries.length).toBeGreaterThanOrEqual(1);
    });

    it('forbids RECRUITER from reviewing/approving consent records', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/consents/${createdConsentId}/review`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${recruiterToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'SEAL',
          notes: 'Recruiter attempting unauthorized seal.',
        }),
      });

      expect(res.status).toBe(403);
    });

    it('allows candidate statutory withdrawal under DPDP 2023', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/consents/${createdConsentId}/withdraw`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${complianceToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notes: 'Candidate exercised DPDP right to withdraw consent.',
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.status).toBe('WITHDRAWN');
    });

    it('returns bilateral NDAs and status summary', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/ndas/summary`, {
        headers: { Authorization: `Bearer ${complianceToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(typeof json.data.total).toBe('number');
      expect(typeof json.data.executed).toBe('number');
    });
  });

  /* -------------------------------------------------------------------------- */
  /*             3. 10-DIMENSION PARTNER PORTABILITY MODEL TESTS               */
  /* -------------------------------------------------------------------------- */
  describe('10-Dimension Partner Portability Model', () => {
    it('returns candidate portability assessment with calculated confidence index and 10 dimensions', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/portability/REF-7718`, {
        headers: { Authorization: `Bearer ${complianceToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.candidateRef).toBe('REF-7718');
      expect(json.data.dimensions.length).toBe(10);
      expect(typeof json.data.evidenceConfidenceIndex).toBe('number');
      expect(typeof json.data.verifiedDimensionCount).toBe('number');
      expect(Array.isArray(json.data.integrityFlags)).toBe(true);
      expect(json.disclaimer).toContain('Solicitors Regulation Authority (SRA)');
    });

    it('updates dimension scores and recalculates integrity flags on excessive variance or unverified scores', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/portability/REF-7718`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${complianceToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          baseBookLow: 2.0,
          baseBookHigh: 6.5, // Excessive variance (> 2 * low)
          dimensions: [
            {
              dimension: 'Institutional Client Portability',
              score: 95,
              evidence: 'ESTIMATED', // High score on uncertified tier triggers integrity flag
              notes: 'Estimated client following without audit certification.',
            },
          ],
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.integrityFlags.length).toBeGreaterThan(0);
      expect(json.data.integrityFlags.some((f: string) => f.includes('uncertified') || f.includes('Incomplete'))).toBe(true);
    });

    it('allows COMPLIANCE_OFFICER to submit formal audit adjudication on portability model', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/portability/REF-7718/review`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${complianceToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'AUDITED_AND_VERIFIED',
          reviewNotes: 'Historical 3-year collection accounting confirmed by independent auditor.',
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.status).toBe('AUDITED_AND_VERIFIED');
      expect(json.data.auditedBy).toContain('Eleanor Vance');
    });

    it('forbids unauthenticated requests to portability endpoints', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/portability/REF-7718`);
      expect(res.status).toBe(401);
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                       4. SETTINGS & ACCESS TESTS                           */
  /* -------------------------------------------------------------------------- */
  describe('Settings & Access Governance', () => {
    it('allows SUPER_ADMIN to query permissions for any role', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/auth/permissions?role=RECRUITER`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.role).toBe('RECRUITER');
      expect(json.data.isAdmin).toBe(true);
      expect(json.data.permissions).toEqual(ROLE_PERMISSIONS_MATRIX.RECRUITER);
    });

    it('returns caller permissions matching the authoritative matrix', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/auth/permissions`, {
        headers: { Authorization: `Bearer ${complianceToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.role).toBe('COMPLIANCE_OFFICER');
      expect(json.data.permissions).toEqual(ROLE_PERMISSIONS_MATRIX.COMPLIANCE_OFFICER);
      expect(json.data.permissions).toContain('consent.approve');
      expect(json.data.permissions).toContain('conflicts.adjudicate');
    });

    it('allows COMPLIANCE_OFFICER to conduct periodic ISO 27001 / SRA access review', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/compliance/access-review`, {
        headers: { Authorization: `Bearer ${complianceToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data.accounts)).toBe(true);
      expect(typeof json.data.mfaEnforcedRate).toBe('number');
      expect(json.data.standard).toContain('SRA Standards & Regulations 2019 / ISO 27001');
    });

    it('allows COMPLIANCE_OFFICER to read and update statutory compliance settings', async () => {
      // 1. Read settings
      const getRes = await fetch(`http://localhost:${port}/api/v1/settings/compliance`, {
        headers: { Authorization: `Bearer ${complianceToken}` },
      });
      expect(getRes.status).toBe(200);
      const getJson = await getRes.json();
      expect(getJson.success).toBe(true);
      expect(getJson.data.settings.COMPLIANCE_RETENTION_DAYS).toBeDefined();

      // 2. Update settings
      const putRes = await fetch(`http://localhost:${port}/api/v1/settings/compliance`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${complianceToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          COMPLIANCE_RETENTION_DAYS: 210,
          SRA_AUDIT_AUTO_VERIFY: true,
          ETHICAL_WALL_AUTO_NOTIFICATION: true,
        }),
      });
      expect(putRes.status).toBe(200);
      const putJson = await putRes.json();
      expect(putJson.success).toBe(true);
      expect(putJson.data.settings.COMPLIANCE_RETENTION_DAYS).toBe(210);
    });

    it('manages user notification preferences', async () => {
      const putRes = await fetch(`http://localhost:${port}/api/v1/auth/preferences`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${complianceToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          complianceDigest: true,
          conflictNotification: true,
          securityAlerts: true,
        }),
      });
      expect(putRes.status).toBe(200);
      const putJson = await putRes.json();
      expect(putJson.success).toBe(true);
      expect(putJson.data.preferences.complianceDigest).toBe(true);
    });
  });
});
