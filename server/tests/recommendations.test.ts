import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { ServiceRecommendationRunModel } from '../src/models/serviceRecommendation.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Phase 6 — Help Me Choose Recommendation Engine', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';
  let customerId = '';
  let customerToken = '';
  let runId = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const customer = await UserModel.create({
      email: `p6_cust_${stamp}@test.local`,
      passwordHash: pw,
      fullName: 'Phase6 Customer',
      role: 'CUSTOMER',
      isActive: true,
      isEmailVerified: true,
    });
    customerId = String(customer._id);
    customerToken = createSessionToken({ id: customerId, email: customer.email, role: 'CUSTOMER', fullName: customer.fullName, tokenVersion: 0 });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: customerId ? [customerId] : [] }),
      ServiceRecommendationRunModel.deleteMany({ _id: runId ? [runId] : [] }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('evaluates guest wizard answers with explainable recommendations, allows saving after login, and tracks conversion', async () => {
    const evalRes = await fetch(`${baseUrl}/api/v1/recommendations/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userType: 'STARTUP',
        needArea: 'COMPLIANCE_TAX',
        urgency: 'THIS_WEEK',
        budgetBand: '10K_TO_35K',
        city: 'Bengaluru',
        sessionKey: `guest_${stamp}`,
      }),
    });
    expect(evalRes.status).toBe(201);
    const evalJson = await evalRes.json();
    runId = evalJson.data._id;
    expect(evalJson.data.recommendations.length).toBeGreaterThanOrEqual(2);
    expect(evalJson.data.recommendations.some((r: { suggestedAction: string }) => r.suggestedAction === 'OPEN_COMPLIANCE_CALENDAR')).toBe(true);
    expect(evalJson.data.recommendations.every((r: { explanation: string }) => r.explanation.length > 10)).toBe(true);

    const saveRes = await fetch(`${baseUrl}/api/v1/recommendations/${runId}/save`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(saveRes.status).toBe(200);
    expect((await saveRes.json()).data.savedByUser).toBe(true);

    const myRes = await fetch(`${baseUrl}/api/v1/recommendations/my`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(myRes.status).toBe(200);
    expect((await myRes.json()).data.some((r: { _id: string }) => r._id === runId)).toBe(true);

    const convRes = await fetch(`${baseUrl}/api/v1/recommendations/${runId}/convert`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ convertedAction: 'REQUIREMENT_POSTED' }),
    });
    expect(convRes.status).toBe(200);
    expect((await convRes.json()).data.convertedAction).toBe('REQUIREMENT_POSTED');
  });
});
