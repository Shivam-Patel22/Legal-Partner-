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
        data: { verified: boolean; chainState: string };
      };

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.verified).toBe(true);
      expect(data.data.chainState).toBe('CRYPTO_UNBROKEN');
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
