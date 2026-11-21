import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Lateral Placement Features (Sections A-E)', () => {
  const adminToken = createSessionToken({
    id: '65f1a1b2c3d4e5f6a7b8c001',
    email: 'admin@synthetic.legalpartner.local',
    role: 'SUPER_ADMIN',
    fullName: 'System Administrator',
  });

  const recruiterToken = createSessionToken({
    id: '65f1a1b2c3d4e5f6a7b8c002',
    email: 'recruiter@synthetic.legalpartner.local',
    role: 'RECRUITER',
    fullName: 'Executive Recruiter',
  });

  const analystToken = createSessionToken({
    id: '65f1a1b2c3d4e5f6a7b8c003',
    email: 'analyst@synthetic.legalpartner.local',
    role: 'RESEARCH_ANALYST',
    fullName: 'Research Analyst',
  });

  const candidateToken = createSessionToken({
    id: '65f1a1b2c3d4e5f6a7b8c004',
    email: 'candidate@synthetic.legalpartner.local',
    role: 'CANDIDATE',
    fullName: 'Lateral Candidate',
  });

  it('Section B: POST /api/v1/firms registers a firm and GET /api/v1/firms returns activeMandatesCount', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      // 1. Candidate is forbidden from registering a firm
      const forbiddenRes = await fetch(`http://localhost:${port}/api/v1/firms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${candidateToken}`,
        },
        body: JSON.stringify({
          name: 'Unauthorized Attempt Firm',
          tier: 'Magic Circle',
          headquarters: 'London, UK',
          practiceStrengths: ['Private Equity'],
        }),
      });
      expect(forbiddenRes.status).toBe(403);

      // 2. Recruiter registers a new law firm
      const uniqueName = `Apex Global Legal ${Date.now()}`;
      const registerRes = await fetch(`http://localhost:${port}/api/v1/firms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          name: uniqueName,
          tier: 'Magic Circle',
          headquarters: 'London, UK',
          practiceStrengths: ['Private Equity', 'Cross-Border M&A'],
          partnerCompensationModel: 'MODIFIED_LOCKSTEP',
          partnerCount: 175,
        }),
      });
      expect(registerRes.status).toBe(201);
      const regData = (await registerRes.json()) as { success: boolean; data: { name: string; tier: string } };
      expect(regData.success).toBe(true);
      expect(regData.data.name).toBe(uniqueName);
      expect(regData.data.tier).toBe('Magic Circle');

      // 3. Duplicate registration is rejected with 409
      const dupRes = await fetch(`http://localhost:${port}/api/v1/firms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: uniqueName,
          tier: 'Magic Circle',
          headquarters: 'London, UK',
          practiceStrengths: ['Banking'],
        }),
      });
      expect(dupRes.status).toBe(409);

      // 4. GET /api/v1/firms lists enrolled firms
      const getRes = await fetch(`http://localhost:${port}/api/v1/firms`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
      expect(getRes.status).toBe(200);
      const listData = (await getRes.json()) as { success: boolean; data: Array<{ name: string; activeMandatesCount: number }> };
      expect(listData.success).toBe(true);
      expect(Array.isArray(listData.data)).toBe(true);
    } finally {
      server.close();
    }
  });

  it('Section C: POST /api/v1/interviews schedules interview, detects overlap, and logs feedback', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const scheduledTime = new Date(Date.now() + 86400000).toISOString(); // Tomorrow

      // 1. Schedule Interview
      const scheduleRes = await fetch(`http://localhost:${port}/api/v1/interviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          candidateRef: 'REF-TEST-9921',
          firmName: 'Clifford Chance',
          mandateTitle: 'Private Equity Lateral Partner',
          stage: 'PARTNERSHIP_COMMITTEE_DINNER',
          format: 'DINNER',
          location: 'Private Dining Room, The Ned (London)',
          scheduledAt: scheduledTime,
          durationMinutes: 90,
          interviewerNames: ['Managing Partner John Smith'],
        }),
      });
      expect(scheduleRes.status).toBe(201);
      const schedData = (await scheduleRes.json()) as { success: boolean; data: { id: string; status: string } };
      expect(schedData.success).toBe(true);
      expect(schedData.data.status).toBe('SCHEDULED');

      const interviewId = schedData.data.id;

      // 2. Overlapping schedule attempt for same candidate should trigger 409 Conflict
      const overlapRes = await fetch(`http://localhost:${port}/api/v1/interviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          candidateRef: 'REF-TEST-9921',
          firmName: 'Freshfields Bruckhaus Deringer',
          mandateTitle: 'Corporate M&A Partner',
          stage: 'PRELIMINARY_SCREENING',
          format: 'VIDEO',
          location: 'https://zoom.us/j/123456789',
          scheduledAt: scheduledTime, // Exact same time!
          durationMinutes: 60,
          interviewerNames: ['Partner Sarah Jones'],
        }),
      });
      expect(overlapRes.status).toBe(409);

      // 3. Submit Scorecard Feedback
      const feedbackRes = await fetch(`http://localhost:${port}/api/v1/interviews/${interviewId}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          technicalScore: 5,
          culturalScore: 4,
          portabilityScore: 5,
          recommendation: 'STRONG_HIRE',
          comments: 'Exceptional track record in cross-border sponsor representation. Verified £3.8M portable billings.',
        }),
      });
      expect(feedbackRes.status).toBe(200);
      const fbData = (await feedbackRes.json()) as { success: boolean; data: { status: string; feedback: { recommendation: string } } };
      expect(fbData.success).toBe(true);
      expect(fbData.data.status).toBe('COMPLETED');
      expect(fbData.data.feedback.recommendation).toBe('STRONG_HIRE');
    } finally {
      server.close();
    }
  });

  it('Section D: POST & GET /api/v1/messages encrypts with AES-256-GCM and decrypts on retrieval', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      // 1. Create conversation
      const convRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          title: 'Mandate #MND-8492 • Clifford Chance Committee',
          initialMessage: 'Confidential lateral brief ready for review.',
        }),
      });
      expect(convRes.status).toBe(201);
      const convData = (await convRes.json()) as { success: boolean; data: { id: string; isEncrypted: boolean } };
      expect(convData.success).toBe(true);
      expect(convData.data.isEncrypted).toBe(true);

      const convId = convData.data.id;

      // 2. Post a confidential encrypted message
      const secretText = 'Candidate REF-7718 has agreed to bilateral terms.';
      const msgRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${convId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({ text: secretText }),
      });
      expect(msgRes.status).toBe(201);

      // 3. Retrieve decrypted messages
      const getMsgsRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
      expect(getMsgsRes.status).toBe(200);
      const msgsData = (await getMsgsRes.json()) as { success: boolean; data: Array<{ text: string }> };
      expect(msgsData.success).toBe(true);
      expect(msgsData.data.some((m) => m.text === secretText)).toBe(true);
    } finally {
      server.close();
    }
  });

  it('Section E: GET /api/v1/analytics/market returns market intelligence & CSV export works', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      // 1. Market Analytics JSON
      const res = await fetch(`http://localhost:${port}/api/v1/analytics/market`, {
        headers: { Authorization: `Bearer ${analystToken}` },
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        success: boolean;
        data: {
          summary: { avgTimeToHireDays: number; retentionRate365: number };
          demandByPractice: unknown[];
          talentSupply: unknown[];
          firmLandscape: unknown[];
        };
      };
      expect(json.success).toBe(true);
      expect(json.data.summary.avgTimeToHireDays).toBe(64);
      expect(json.data.summary.retentionRate365).toBe(96.2);
      expect(Array.isArray(json.data.demandByPractice)).toBe(true);

      // 2. CSV Export
      const csvRes = await fetch(`http://localhost:${port}/api/v1/analytics/market/export`, {
        headers: { Authorization: `Bearer ${analystToken}` },
      });
      expect(csvRes.status).toBe(200);
      expect(csvRes.headers.get('content-type')).toContain('text/csv');
      const csvText = await csvRes.text();
      expect(csvText).toContain('Practice Area');
    } finally {
      server.close();
    }
  });

  it('Section A: GET /api/v1/compliance/sra-audit-pack strictly forbids RESEARCH_ANALYST (403) while allowing RECRUITER', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      // 1. Analyst is forbidden
      const res = await fetch(`http://localhost:${port}/api/v1/compliance/sra-audit-pack`, {
        headers: { Authorization: `Bearer ${analystToken}` },
      });
      expect(res.status).toBe(403);

      // 2. Recruiter is authorized
      const recRes = await fetch(`http://localhost:${port}/api/v1/compliance/sra-audit-pack`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
      expect(recRes.status).toBe(200);
      const json = (await recRes.json()) as {
        success: boolean;
        data: {
          auditPackId: string;
        };
      };
      expect(json.success).toBe(true);
      expect(json.data.auditPackId).toContain('SRA-AUDIT');
    } finally {
      server.close();
    }
  });
});
