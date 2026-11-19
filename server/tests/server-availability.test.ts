import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import { app } from '../src/app.js';
import { hashPassword, hashPasswordSync, verifyPassword } from '../src/utils/crypto.js';

describe('Server Availability & Cryptographic Security', () => {
  it('OPTIONS preflight returns CORS headers', async () => {
    const res = await new Promise<{ status: number; headers: Headers }>((resolve) => {
      const server = app.listen(0, async () => {
        const address = server.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        try {
          const response = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
            method: 'OPTIONS',
            headers: {
              Origin: 'http://localhost:3000',
              'Access-Control-Request-Method': 'POST',
              'Access-Control-Request-Headers': 'Content-Type',
            },
          });
          resolve({ status: response.status, headers: response.headers });
        } finally {
          server.close();
        }
      });
    });

    expect([200, 204]).toContain(res.status);
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:3000');
  });

  it('scrypt password hashing verifies valid password and rejects invalid password', async () => {
    const plain = 'SuperAdminSecure2026!';
    const hashed = await hashPassword(plain);

    expect(hashed).toContain(':');
    const [salt, key] = hashed.split(':');
    expect(salt.length).toBe(32); // 16 bytes in hex
    expect(key.length).toBe(128); // 64 bytes in hex

    const validResult = await verifyPassword(plain, hashed);
    expect(validResult.valid).toBe(true);
    expect(validResult.needsRehash).toBe(false);

    const invalidResult = await verifyPassword('WrongPassword123!', hashed);
    expect(invalidResult.valid).toBe(false);
  });

  it('synchronous scrypt hashing matches async verification', async () => {
    const plain = 'RecruiterSecret#2026';
    const hashed = hashPasswordSync(plain);

    const validResult = await verifyPassword(plain, hashed);
    expect(validResult.valid).toBe(true);
    expect(validResult.needsRehash).toBe(false);
  });

  it('legacy SHA-256 passwords verify and flag needsRehash: true', async () => {
    const plain = 'LegacyPassword2026';
    const legacyHash = crypto
      .createHash('sha256')
      .update(`synthetic_salt_${plain}`)
      .digest('hex');

    const result = await verifyPassword(plain, legacyHash);
    expect(result.valid).toBe(true);
    expect(result.needsRehash).toBe(true);

    const badResult = await verifyPassword('IncorrectLegacyPassword', legacyHash);
    expect(badResult.valid).toBe(false);
  });
});
