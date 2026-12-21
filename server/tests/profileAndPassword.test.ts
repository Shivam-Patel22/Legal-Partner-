import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { hashPasswordSync } from '../src/utils/crypto.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Profile Name & Password Management (All Roles)', () => {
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

  it('allows Customer, Provider, and Platform Admin to update own name & password and revokes old sessions', async () => {
    const roles = ['CUSTOMER', 'PROVIDER_ADMIN', 'PLATFORM_ADMIN'] as const;
    const otherUser = await UserModel.create({
      email: `other-user-${Date.now()}@test.local`,
      passwordHash: hashPasswordSync('InitialPass123!'),
      fullName: 'Untouched User',
      role: 'CUSTOMER',
      isActive: true,
    });
    createdUserIds.push(String(otherUser._id));

    for (const role of roles) {
      const email = `prof-${role.toLowerCase()}-${Date.now()}@test.local`;
      const user = await UserModel.create({
        email,
        passwordHash: hashPasswordSync('OldStrongPass123!'),
        fullName: `Original ${role}`,
        role,
        isActive: true,
        tokenVersion: 0,
      });
      createdUserIds.push(String(user._id));

      const token = createSessionToken({
        id: String(user._id),
        email,
        role,
        fullName: user.fullName,
        tokenVersion: 0,
      });

      // Update name (also try spoofing userId — must only update self)
      const nameRes = await fetch(`${baseUrl}/api/v1/auth/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fullName: `Updated ${role}`, userId: String(otherUser._id) }),
      });
      expect(nameRes.status).toBe(200);
      expect((await UserModel.findById(user._id).lean())?.fullName).toBe(`Updated ${role}`);
      expect((await UserModel.findById(otherUser._id).lean())?.fullName).toBe('Untouched User');

      // Wrong current password rejected
      const wrongRes = await fetch(`${baseUrl}/api/v1/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: 'WrongPassword1!', newPassword: 'NewStrongPass456!', confirmPassword: 'NewStrongPass456!' }),
      });
      expect(wrongRes.status).toBe(401);

      // Reusing current password rejected
      const sameRes = await fetch(`${baseUrl}/api/v1/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: 'OldStrongPass123!', newPassword: 'OldStrongPass123!', confirmPassword: 'OldStrongPass123!' }),
      });
      expect(sameRes.status).toBe(400);

      // Valid password change succeeds & revokes old token
      const okRes = await fetch(`${baseUrl}/api/v1/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: 'OldStrongPass123!', newPassword: 'NewStrongPass456!', confirmPassword: 'NewStrongPass456!' }),
      });
      expect(okRes.status).toBe(200);

      const oldMeRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(oldMeRes.status).toBe(401);

      // Login with new password succeeds
      const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'NewStrongPass456!' }),
      });
      expect(loginRes.status).toBe(200);
    }
  });
});
