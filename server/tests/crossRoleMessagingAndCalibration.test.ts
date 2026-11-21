import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { UserModel, IUser } from '../src/models/user.model.js';
import { createSessionToken } from '../src/utils/token.js';
import http from 'http';

describe('Portability Calibration & Cross-Role Secure Messaging Suite', () => {
  let server: http.Server;
  let port: number;

  let recruiterUser: IUser;
  let seniorConsultantUser: IUser;
  let consultantUser: IUser;
  let researchAnalystUser: IUser;
  let accountManagerUser: IUser;
  let unauthorizedUser: IUser;

  let recruiterToken: string;
  let seniorConsultantToken: string;
  let consultantToken: string;
  let researchAnalystToken: string;
  let accountManagerToken: string;
  let unauthorizedToken: string;

  beforeAll(async () => {
    await connectDB();
    await UserModel.deleteMany({ email: { $regex: /@test\.local$/ } });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    port = (server.address() as { port: number }).port;

    const timestamp = Date.now();
    recruiterUser = await UserModel.create({
      email: `recruiter-${timestamp}@test.local`,
      passwordHash: 'hashed_password_for_testing',
      role: 'RECRUITER',
      fullName: 'Test Recruiter',
      isActive: true,
    });
    recruiterToken = createSessionToken({
      id: recruiterUser._id.toString(),
      email: recruiterUser.email,
      role: recruiterUser.role,
      fullName: recruiterUser.fullName,
    });

    seniorConsultantUser = await UserModel.create({
      email: `senior.consultant-${timestamp}@test.local`,
      passwordHash: 'hashed_password_for_testing',
      role: 'SENIOR_CONSULTANT',
      fullName: 'Test Senior Consultant',
      isActive: true,
    });
    seniorConsultantToken = createSessionToken({
      id: seniorConsultantUser._id.toString(),
      email: seniorConsultantUser.email,
      role: seniorConsultantUser.role,
      fullName: seniorConsultantUser.fullName,
    });

    consultantUser = await UserModel.create({
      email: `consultant-${timestamp}@test.local`,
      passwordHash: 'hashed_password_for_testing',
      role: 'CONSULTANT',
      fullName: 'Test Consultant',
      isActive: true,
    });
    consultantToken = createSessionToken({
      id: consultantUser._id.toString(),
      email: consultantUser.email,
      role: consultantUser.role,
      fullName: consultantUser.fullName,
    });

    researchAnalystUser = await UserModel.create({
      email: `analyst-${timestamp}@test.local`,
      passwordHash: 'hashed_password_for_testing',
      role: 'RESEARCH_ANALYST',
      fullName: 'Test Research Analyst',
      isActive: true,
    });
    researchAnalystToken = createSessionToken({
      id: researchAnalystUser._id.toString(),
      email: researchAnalystUser.email,
      role: researchAnalystUser.role,
      fullName: researchAnalystUser.fullName,
    });

    accountManagerUser = await UserModel.create({
      email: `account.manager-${timestamp}@test.local`,
      passwordHash: 'hashed_password_for_testing',
      role: 'ACCOUNT_MANAGER',
      fullName: 'Test Account Manager',
      isActive: true,
    });
    accountManagerToken = createSessionToken({
      id: accountManagerUser._id.toString(),
      email: accountManagerUser.email,
      role: accountManagerUser.role,
      fullName: accountManagerUser.fullName,
    });

    unauthorizedUser = await UserModel.create({
      email: `outsider-${timestamp}@test.local`,
      passwordHash: 'hashed_password_for_testing',
      role: 'RESEARCH_ANALYST',
      fullName: 'Outsider User',
      isActive: true,
    });
    unauthorizedToken = createSessionToken({
      id: unauthorizedUser._id.toString(),
      email: unauthorizedUser.email,
      role: unauthorizedUser.role,
      fullName: unauthorizedUser.fullName,
    });
  });

  afterAll(async () => {
    if (server) {
      server.close();
    }
  });

  describe('Task 1: PORTABILITY_CALIBRATION Feature Verification', () => {
    it('should have PORTABILITY_CALIBRATION enabled by default in env', () => {
      expect(env.features.PORTABILITY_CALIBRATION).toBe(true);
    });

    it('GET /api/v1/placements should be accessible and not return feature disabled error', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/placements`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });

      expect(res.status).toBe(200);
      const json = (await res.json()) as { success: boolean; data: unknown[] };
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
    });

    it('GET /api/v1/analytics/calibration should be accessible and return calibration report', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/analytics/calibration`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });

      expect(res.status).toBe(200);
      const json = (await res.json()) as { success: boolean; data: { disclaimer: string } };
      expect(json.success).toBe(true);
      expect(json.data).toBeDefined();
      expect(json.data.disclaimer).toBeDefined();
    });
  });

  describe('Task 2: Secure Cross-Role Messaging Suite', () => {
    it('GET /api/v1/messages/participants should return authorized cross-role directory and exclude sender', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/messages/participants`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });

      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        success: boolean;
        data: Array<{ id: string; name: string; email: string; role: string }>;
      };
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);

      const hasSelf = json.data.some((u) => u.id === recruiterUser._id.toString());
      expect(hasSelf).toBe(false);

      const hasSeniorConsultant = json.data.some((u) => u.id === seniorConsultantUser._id.toString());
      expect(hasSeniorConsultant).toBe(true);
    });

    it('GET /api/v1/messages/participants?role=CONSULTANT should filter by role', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/messages/participants?role=CONSULTANT`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });

      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        success: boolean;
        data: Array<{ id: string; role: string }>;
      };
      expect(json.success).toBe(true);
      expect(json.data.every((u) => u.role === 'CONSULTANT')).toBe(true);
    });

    it('Recruiter starts conversation with Senior Consultant and exchanges messages', async () => {
      const createRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          participantUserIds: [seniorConsultantUser._id.toString()],
          initialMessage: 'Confidential lateral partner assessment briefing.',
        }),
      });

      expect([200, 201]).toContain(createRes.status);
      const convJson = (await createRes.json()) as { success: boolean; data: { id: string } };
      expect(convJson.success).toBe(true);
      const convId = convJson.data.id;
      expect(convId).toBeDefined();

      const readRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${seniorConsultantToken}` },
      });
      expect(readRes.status).toBe(200);
      const readJson = (await readRes.json()) as {
        success: boolean;
        data: Array<{ text: string; senderRole: string }>;
      };
      expect(readJson.success).toBe(true);
      expect(readJson.data.some((m) => m.text === 'Confidential lateral partner assessment briefing.')).toBe(true);

      const replyRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${convId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seniorConsultantToken}`,
        },
        body: JSON.stringify({ text: 'Reviewing realization metrics now.' }),
      });
      expect(replyRes.status).toBe(201);
      const replyJson = (await replyRes.json()) as { success: boolean; data: { text: string } };
      expect(replyJson.data.text).toBe('Reviewing realization metrics now.');

      const verifyRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
      const verifyJson = (await verifyRes.json()) as { success: boolean; data: Array<{ text: string }> };
      expect(verifyJson.data.some((m) => m.text === 'Reviewing realization metrics now.')).toBe(true);
    });

    it('Consultant starts conversation with Research Analyst; Research Analyst replies', async () => {
      const createRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${consultantToken}`,
        },
        body: JSON.stringify({
          participantUserIds: [researchAnalystUser._id.toString()],
          initialMessage: 'Can you run market intelligence on magic circle partner churn?',
        }),
      });

      expect([200, 201]).toContain(createRes.status);
      const convJson = (await createRes.json()) as { success: boolean; data: { id: string } };
      const convId = convJson.data.id;

      const replyRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${convId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${researchAnalystToken}`,
        },
        body: JSON.stringify({ text: 'Compiling Magic Circle retention analysis.' }),
      });
      expect(replyRes.status).toBe(201);
    });

    it('Deduplication: starting another 1-on-1 with same participant reuses existing conversation', async () => {
      const res1 = await fetch(`http://localhost:${port}/api/v1/messages/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          participantUserIds: [accountManagerUser._id.toString()],
          initialMessage: 'First thread init',
        }),
      });
      const json1 = (await res1.json()) as { success: boolean; data: { id: string } };
      const convId1 = json1.data.id;

      const res2 = await fetch(`http://localhost:${port}/api/v1/messages/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          participantUserIds: [accountManagerUser._id.toString()],
          initialMessage: 'Follow-up message in existing channel',
        }),
      });
      const json2 = (await res2.json()) as { success: boolean; data: { id: string } };
      expect(json2.data.id).toBe(convId1);
    });

    it('Multi-participant Group Conversation and Add Participants endpoint', async () => {
      const groupRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          title: 'Special Committee: Lateral Strategy Group',
          participantUserIds: [seniorConsultantUser._id.toString(), researchAnalystUser._id.toString()],
          initialMessage: 'Welcome all to the Lateral Strategy Group channel.',
        }),
      });

      expect(groupRes.status).toBe(201);
      const groupJson = (await groupRes.json()) as {
        success: boolean;
        data: { id: string; participants: Array<{ userId: string }> };
      };
      const groupId = groupJson.data.id;
      expect(groupJson.data.participants.length).toBe(3);

      const addRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${groupId}/participants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          participantUserIds: [accountManagerUser._id.toString()],
        }),
      });

      expect(addRes.status).toBe(200);
      const addJson = (await addRes.json()) as {
        success: boolean;
        data: { participants: Array<{ userId: string }> };
      };
      expect(addJson.data.participants.some((p) => p.userId === accountManagerUser._id.toString())).toBe(true);
      expect(addJson.data.participants.length).toBe(4);

      const amReadRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${groupId}/messages`, {
        headers: { Authorization: `Bearer ${accountManagerToken}` },
      });
      expect(amReadRes.status).toBe(200);
    });

    it('Security Boundary: Unauthorized outsider cannot read or send messages in private conversation', async () => {
      const privRes = await fetch(`http://localhost:${port}/api/v1/messages/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({
          title: 'Strictly Confidential Compensation Review',
          participantUserIds: [seniorConsultantUser._id.toString()],
          initialMessage: 'Top secret compensation figures.',
        }),
      });
      const privJson = (await privRes.json()) as { success: boolean; data: { id: string } };
      const privId = privJson.data.id;

      const readAttempt = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${privId}/messages`, {
        headers: { Authorization: `Bearer ${unauthorizedToken}` },
      });
      expect(readAttempt.status).toBe(403);

      const sendAttempt = await fetch(`http://localhost:${port}/api/v1/messages/conversations/${privId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${unauthorizedToken}`,
        },
        body: JSON.stringify({ text: 'Injected message from outsider' }),
      });
      expect(sendAttempt.status).toBe(403);
    });
  });
});
