import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

describe('Mandates Endpoints', () => {
  it('should reject unauthenticated requests to GET /mandates', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/mandates`);
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('UNAUTHORIZED');
    } finally {
      server.close();
    }
  });

  it('should reject unauthenticated requests to POST /mandates', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/mandates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Test Mandate',
          practiceArea: 'Corporate M&A',
          targetSeniority: 'Equity Partner',
          location: 'London',
          description: 'A detailed mandate description for testing purposes.',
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

  it('should validate required fields when authenticated as recruiter', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // 1. Login as recruiter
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

      // 2. Submit invalid payload (missing title and short description)
      const res = await fetch(`http://localhost:${port}/api/v1/mandates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: '',
          description: 'Short',
        }),
      });
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(res.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('VALIDATION_ERROR');
    } finally {
      server.close();
    }
  });

  it('should successfully create and fetch a mandate when authenticated as recruiter', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // 1. Login as recruiter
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

      // 2. Create new mandate
      const createRes = await fetch(`http://localhost:${port}/api/v1/mandates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: 'Senior Partner — Leveraged Finance & Direct Lending',
          practiceArea: 'Banking & Finance',
          sectors: ['Private Credit', 'Special Situations'],
          targetSeniority: 'Equity Partner',
          location: 'London',
          firmName: 'Clifford Chance LLP',
          clientFirmTier: 'Magic Circle',
          bookRequirement: '£4.5M - £6.0M',
          minPqeYears: 14,
          description:
            'Retained mandate to expand European sponsor finance and direct lending capabilities with verified book portability.',
        }),
      });

      const createData = (await createRes.json()) as {
        success: boolean;
        data: { id: string; ref: string; title: string; practice: string; book: string };
      };

      expect(createRes.status).toBe(201);
      expect(createData.success).toBe(true);
      expect(createData.data.title).toBe('Senior Partner — Leveraged Finance & Direct Lending');
      expect(createData.data.practice).toBe('Banking & Finance');
      expect(createData.data.book).toBe('£4.5M - £6.0M');
      expect(createData.data.ref).toMatch(/^MND-\d{4}/);

      // 3. Fetch mandates list
      const listRes = await fetch(`http://localhost:${port}/api/v1/mandates`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const listData = (await listRes.json()) as {
        success: boolean;
        data: Array<{ id: string; title: string; ref: string }>;
      };

      expect(listRes.status).toBe(200);
      expect(listData.success).toBe(true);
      expect(listData.data.length).toBeGreaterThan(0);
      const found = listData.data.find((m) => m.id === createData.data.id);
      expect(found).toBeDefined();
    } finally {
      server.close();
    }
  });
});
