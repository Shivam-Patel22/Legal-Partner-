import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

describe('Super Admin Endpoints', () => {
  it('should reject unauthenticated requests to GET /api/v1/admin/stats', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/admin/stats`);
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('UNAUTHORIZED');
    } finally {
      server.close();
    }
  });

  it('should deny access to non-admin roles', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // Login as research analyst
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

      const res = await fetch(`http://localhost:${port}/api/v1/admin/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(res.status).toBe(403);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('FORBIDDEN');
    } finally {
      server.close();
    }
  });

  it('should allow SUPER_ADMIN to retrieve system statistics and health metrics', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // Login as superadmin
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/admin/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as {
        success: boolean;
        data: {
          users: { total: number };
          systemHealth: { nodeVersion: string };
        };
      };

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.users.total).toBeGreaterThan(0);
      expect(data.data.systemHealth).toBeDefined();
    } finally {
      server.close();
    }
  });

  it('should allow SUPER_ADMIN to verify cryptographic audit log chain integrity', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const res = await fetch(`http://localhost:${port}/api/v1/admin/audit-logs/verify`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as {
        success: boolean;
        data: {
          verified: boolean;
          chainState: string;
          merkleRoot: string;
          treeDepth: number;
          entriesScanned: number;
        };
      };

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.verified).toBe(true);
      expect(data.data.chainState).toBe('CRYPTO_UNBROKEN');
      expect(data.data.merkleRoot).toBeDefined();
      expect(typeof data.data.merkleRoot).toBe('string');
      expect(data.data.merkleRoot.length).toBe(64);
      expect(data.data.treeDepth).toBeGreaterThanOrEqual(0);
      expect(data.data.entriesScanned).toBeGreaterThanOrEqual(0);
    } finally {
      server.close();
    }
  });

  it('should detect cryptographic discrepancies when audit entries are modified', async () => {
    const { calculateHash, verifyAuditEntriesIntegrity } = await import('../src/models/auditLog.model.js');
    const timestamp1 = new Date('2026-01-01T10:00:00.000Z');
    const timestamp2 = new Date('2026-01-01T10:05:00.000Z');

    const entry1 = {
      _id: 'mock_audit_01',
      userId: 'usr_admin',
      userEmail: 'admin@legalpartner.local',
      action: 'USER_CREATED',
      resource: 'USERS',
      status: 'SUCCESS',
      previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
      timestamp: timestamp1,
      hash: calculateHash(
        '0000000000000000000000000000000000000000000000000000000000000000',
        {
          userId: 'usr_admin',
          userEmail: 'admin@legalpartner.local',
          action: 'USER_CREATED',
          resource: 'USERS',
          resourceId: undefined,
          status: 'SUCCESS',
          details: undefined,
        },
        timestamp1
      ),
    };

    const entry2 = {
      _id: 'mock_audit_02',
      userId: 'usr_admin',
      userEmail: 'admin@legalpartner.local',
      action: 'MANDATE_CREATED',
      resource: 'MANDATES',
      status: 'SUCCESS',
      previousHash: entry1.hash,
      timestamp: timestamp2,
      hash: calculateHash(
        entry1.hash,
        {
          userId: 'usr_admin',
          userEmail: 'admin@legalpartner.local',
          action: 'MANDATE_CREATED',
          resource: 'MANDATES',
          resourceId: undefined,
          status: 'SUCCESS',
          details: undefined,
        },
        timestamp2
      ),
    };

    // Valid chain test
    const validResult = verifyAuditEntriesIntegrity([entry1, entry2]);
    expect(validResult.valid).toBe(true);
    expect(validResult.chainState).toBe('CRYPTO_UNBROKEN');
    expect(validResult.discrepancies.length).toBe(0);
    expect(validResult.merkleRoot.length).toBe(64);

    // Tampered entry test (payload modified without re-hashing)
    const tamperedEntry2 = {
      ...entry2,
      action: 'UNAUTHORIZED_DATA_ACCESS',
    };

    const invalidResult = verifyAuditEntriesIntegrity([entry1, tamperedEntry2]);
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.chainState).toBe('INTEGRITY_VIOLATION_DETECTED');
    expect(invalidResult.discrepancies.length).toBeGreaterThan(0);
    expect(invalidResult.brokenAt).toBe('mock_audit_02');

    // Empty chain contract
    const emptyResult = verifyAuditEntriesIntegrity([]);
    expect(emptyResult.valid).toBe(true);
    expect(emptyResult.totalChecked).toBe(0);
    expect(emptyResult.chainState).toBe('CRYPTO_UNBROKEN');

    // Broken previousHash link
    const brokenPrev = { ...entry2, previousHash: 'f'.repeat(64) };
    expect(verifyAuditEntriesIntegrity([entry1, brokenPrev]).valid).toBe(false);

    // Corrupted hash
    const corruptedHash = { ...entry1, hash: 'deadbeef'.repeat(8) };
    expect(verifyAuditEntriesIntegrity([corruptedHash]).valid).toBe(false);

    // Invalid chain order (entry2 before entry1)
    expect(verifyAuditEntriesIntegrity([entry2, entry1]).valid).toBe(false);
  });

  it('should reject unauthorized users from POST /api/v1/admin/audit-logs/verify', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const unauthRes = await fetch(`http://localhost:${port}/api/v1/admin/audit-logs/verify`, {
        method: 'POST',
      });
      expect(unauthRes.status).toBe(401);

      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'analyst@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const forbiddenRes = await fetch(`http://localhost:${port}/api/v1/admin/audit-logs/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${loginData.data.token}` },
      });
      expect(forbiddenRes.status).toBe(403);
    } finally {
      server.close();
    }
  });

  it('should export reports in JSON and CSV formats', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      // JSON export
      const jsonRes = await fetch(`http://localhost:${port}/api/v1/admin/reports/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataset: 'mandates', format: 'json' }),
      });
      const jsonData = (await jsonRes.json()) as { success: boolean; data: { rowCount: number } };
      expect(jsonRes.status).toBe(200);
      expect(jsonData.success).toBe(true);
      expect(jsonData.data.rowCount).toBeGreaterThan(0);

      // CSV export
      const csvRes = await fetch(`http://localhost:${port}/api/v1/admin/reports/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataset: 'users', format: 'csv' }),
      });
      expect(csvRes.status).toBe(200);
      expect(csvRes.headers.get('content-type')).toContain('text/csv');
      const csvText = await csvRes.text();
      expect(csvText).toContain('email');
    } finally {
      server.close();
    }
  });
});
