import { describe, it, expect, beforeAll } from 'vitest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  try {
    await fn(`http://localhost:${port}`);
  } finally {
    server.close();
  }
}

describe('Platform Improvements (Tasks 2-5)', () => {
  let recruiterToken = '';
  let adminToken = '';

  beforeAll(async () => {
    await withServer(async (baseUrl) => {
      const recRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'recruiter@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const recJson = (await recRes.json()) as { data: { token: string } };
      recruiterToken = recJson.data.token;

      const admRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const admJson = (await admRes.json()) as { data: { token: string } };
      adminToken = admJson.data.token;
    });
  });

  it('Task 2: validates current password and duplicate email on account update endpoints', async () => {
    await withServer(async (baseUrl) => {
      const wrongPassRes = await fetch(`${baseUrl}/api/v1/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          currentPassword: 'WrongPassword123!',
          newPassword: 'NewStrongPassword9!',
          confirmPassword: 'NewStrongPassword9!',
        }),
      });
      expect(wrongPassRes.status).toBe(401);

      const mismatchRes = await fetch(`${baseUrl}/api/v1/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          currentPassword: 'LegalPartnerDev2026!',
          newPassword: 'NewStrongPassword9!',
          confirmPassword: 'DifferentPassword9!',
        }),
      });
      expect(mismatchRes.status).toBe(400);

      const dupEmailRes = await fetch(`${baseUrl}/api/v1/auth/request-email-change`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          currentPassword: 'LegalPartnerDev2026!',
          newEmail: 'superadmin@synthetic.legalpartner.local',
        }),
      });
      expect(dupEmailRes.status).toBe(409);

      const otpRes = await fetch(`${baseUrl}/api/v1/auth/request-email-change`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          currentPassword: 'LegalPartnerDev2026!',
          newEmail: 'recruiter.updated@synthetic.legalpartner.local',
        }),
      });
      expect(otpRes.status).toBe(200);
      const otpJson = (await otpRes.json()) as { data?: { devVerificationCode?: string } };
      expect(otpJson.data?.devVerificationCode).toMatch(/^\d{6}$/);
    });
  });

  it('Task 3: returns candidate-specific portability profiles without falling back to REF-7718', async () => {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/portability/REF-9021`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { candidateRef: string } };
      expect(json.data.candidateRef).toBe('REF-9021');
    });
  });

  it('Task 4: blocks past-date hearing scheduling, detects conflicts, and supports reschedule & cancellation', async () => {
    await withServer(async (baseUrl) => {
      const testCandidateRef = `REF-IMP-${Date.now()}`;
      const pastDate = new Date(Date.now() - 2 * 86400_000).toISOString();
      const pastRes = await fetch(`${baseUrl}/api/v1/interviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          candidateRef: testCandidateRef,
          mandateTitle: 'Private Credit Lateral Partner',
          firmName: 'Latham & Watkins',
          stage: 'PRELIMINARY_SCREENING',
          format: 'VIDEO',
          location: 'Zoom',
          scheduledAt: pastDate,
          durationMinutes: 60,
          interviewerNames: ['Partner A'],
        }),
      });
      expect(pastRes.status).toBe(400);

      const futureStart = new Date(Date.now() + 72 * 3600_000).toISOString();
      const createRes = await fetch(`${baseUrl}/api/v1/interviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          candidateRef: testCandidateRef,
          mandateTitle: 'Private Credit Lateral Partner',
          firmName: 'Latham & Watkins',
          stage: 'PRACTICE_LEADER_INTERVIEW',
          format: 'VIDEO',
          location: 'Zoom Secure Room',
          scheduledAt: futureStart,
          durationMinutes: 60,
          interviewerNames: ['Partner A'],
          notes: 'Initial partner hearing',
        }),
      });
      expect(createRes.status).toBe(201);
      const created = (await createRes.json()) as { data: { id: string } };

      const conflictRes = await fetch(`${baseUrl}/api/v1/interviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          candidateRef: testCandidateRef,
          mandateTitle: 'Overlapping Hearing',
          firmName: 'Kirkland & Ellis',
          stage: 'PRELIMINARY_SCREENING',
          format: 'PHONE',
          location: 'Dial-in',
          scheduledAt: futureStart,
          durationMinutes: 30,
          interviewerNames: ['Partner B'],
        }),
      });
      expect(conflictRes.status).toBe(409);

      const rescheduleStart = new Date(Date.now() + 96 * 3600_000).toISOString();
      const patchRes = await fetch(`${baseUrl}/api/v1/interviews/${created.data.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          scheduledAt: rescheduleStart,
          status: 'RESCHEDULED',
        }),
      });
      expect(patchRes.status).toBe(200);
      const patched = (await patchRes.json()) as { data: { status: string } };
      expect(patched.data.status).toBe('RESCHEDULED');

      const cancelRes = await fetch(`${baseUrl}/api/v1/interviews/${created.data.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      expect(cancelRes.status).toBe(200);
      const cancelled = (await cancelRes.json()) as { data: { status: string } };
      expect(cancelled.data.status).toBe('CANCELLED');

      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.db?.collection('interviews').deleteMany({
          candidateRef: testCandidateRef,
        });
      }
    });
  });

  it('Task 5: returns paginated filtered users from GET /api/v1/admin/users without passwordHash', async () => {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users?status=ACTIVE&page=1&limit=4`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        success: boolean;
        data: {
          users: Array<Record<string, unknown>>;
          total: number;
          page: number;
          totalPages: number;
        };
      };
      expect(json.success).toBe(true);
      expect(json.data.users.length).toBeGreaterThan(0);
      expect(json.data.users.length).toBeLessThanOrEqual(4);
      expect(json.data.page).toBe(1);
      expect(json.data.totalPages).toBeGreaterThanOrEqual(1);
      for (const u of json.data.users) {
        expect(u.passwordHash).toBeUndefined();
      }
    });
  });
});
