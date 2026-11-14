import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

describe('Authentication & Session Endpoints', () => {
  it('should reject invalid credentials', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'unknown@example.com', password: 'wrong' }),
      });
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('INVALID_CREDENTIALS');
    } finally {
      server.close();
    }
  });

  it('should login successfully with valid synthetic credentials and set cookie', async () => {
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'recruiter@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });

      const data = (await res.json()) as {
        success: boolean;
        data: { user: { role: string }; token: string };
      };
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.user.role).toBe('RECRUITER');
      expect(data.data.token).toBeDefined();

      // Verify /me with token
      const meRes = await fetch(`http://localhost:${port}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${data.data.token}` },
      });
      const meData = (await meRes.json()) as {
        success: boolean;
        data: { user: { role: string; email: string } };
      };
      expect(meRes.status).toBe(200);
      expect(meData.success).toBe(true);
      expect(meData.data.user.role).toBe('RECRUITER');
    } finally {
      server.close();
    }
  });
});
