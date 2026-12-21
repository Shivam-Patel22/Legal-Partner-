import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';

describe('Customer Registration Flow (POST /api/v1/auth/register)', () => {
  let server: Server;
  let baseUrl = '';
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await UserModel.deleteMany({
        _id: { $in: createdUserIds.map((id) => new mongoose.Types.ObjectId(id)) },
      });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('creates a customer account in MongoDB, rejects duplicate email, and rejects invalid payloads', async () => {
    const email = `cust-reg-${Date.now()}@example.com`;

    // Invalid payload
    const badRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'CUSTOMER',
        fullName: 'A',
        email: 'not-an-email',
        password: 'short',
      }),
    });
    expect(badRes.status).toBe(400);

    // Valid customer registration
    const okRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'CUSTOMER',
        fullName: 'Test Customer',
        email,
        password: 'StrongPassword123!',
      }),
    });
    expect(okRes.status).toBe(201);
    const okJson = (await okRes.json()) as {
      success: boolean;
      data: { user: { id: string; email: string; role: string }; token: string };
    };
    expect(okJson.success).toBe(true);
    expect(okJson.data.user.role).toBe('CUSTOMER');
    expect(okJson.data.token).toBeTruthy();
    createdUserIds.push(okJson.data.user.id);

    const dbUser = await UserModel.findById(okJson.data.user.id).lean();
    expect(dbUser).toBeTruthy();
    expect(dbUser!.email).toBe(email.toLowerCase());

    // Duplicate email rejected
    const dupRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'CUSTOMER',
        fullName: 'Test Customer',
        email,
        password: 'StrongPassword123!',
      }),
    });
    expect(dupRes.status).toBe(409);
  });
});
