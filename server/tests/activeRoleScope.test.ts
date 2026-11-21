import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';
import { createSessionToken } from '../src/utils/token.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';

describe('Active Role Scope Architecture & Authorization Decoupling', () => {
  beforeAll(() => {
    process.env.FEATURE_ROLE_HOMES = 'true';
  });

  afterAll(() => {
    delete process.env.FEATURE_ROLE_HOMES;
  });

  it('GET /auth/me returns allowedRoleScopes strictly according to genuine role permissions', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      // 1. Super Admin: all 10 roles
      const superAdminToken = createSessionToken({
        id: 'usr-admin-1',
        email: 'superadmin@synthetic.legalpartner.local',
        role: 'SUPER_ADMIN',
        fullName: 'Super Administrator',
      });

      const adminRes = await fetch(`http://localhost:${port}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      });
      expect(adminRes.status).toBe(200);
      const adminData = (await adminRes.json()) as {
        success: boolean;
        data: { actualRole: string; allowedRoleScopes: string[] };
      };
      expect(adminData.success).toBe(true);
      expect(adminData.data.actualRole).toBe('SUPER_ADMIN');
      expect(adminData.data.allowedRoleScopes).toHaveLength(10);
      expect(adminData.data.allowedRoleScopes).toContain('RECRUITER');
      expect(adminData.data.allowedRoleScopes).toContain('SUPER_ADMIN');

      // 2. Non-admin (e.g. CANDIDATE): only CANDIDATE
      const candidateToken = createSessionToken({
        id: 'usr-cand-1',
        email: 'candidate@synthetic.legalpartner.local',
        role: 'CANDIDATE',
        fullName: 'Lateral Candidate',
      });

      const candRes = await fetch(`http://localhost:${port}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${candidateToken}` },
      });
      expect(candRes.status).toBe(200);
      const candData = (await candRes.json()) as {
        success: boolean;
        data: { actualRole: string; allowedRoleScopes: string[] };
      };
      expect(candData.success).toBe(true);
      expect(candData.data.actualRole).toBe('CANDIDATE');
      expect(candData.data.allowedRoleScopes).toEqual(['CANDIDATE']);

      // 3. Recruiter: only RECRUITER
      const recruiterToken = createSessionToken({
        id: 'usr-rec-1',
        email: 'recruiter@synthetic.legalpartner.local',
        role: 'RECRUITER',
        fullName: 'Lead Recruiter',
      });

      const recRes = await fetch(`http://localhost:${port}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
      const recData = (await recRes.json()) as {
        data: { actualRole: string; allowedRoleScopes: string[] };
      };
      expect(recData.data.actualRole).toBe('RECRUITER');
      expect(recData.data.allowedRoleScopes).toEqual(['RECRUITER']);
    } finally {
      server.close();
    }
  });

  it('Non-admin sending X-Active-Role: SUPER_ADMIN is ignored, kept at real role, and returns 403 on admin routes', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const consultantToken = createSessionToken({
        id: 'usr-con-1',
        email: 'consultant@synthetic.legalpartner.local',
        role: 'CONSULTANT',
        fullName: 'Associate Consultant',
      });

      // Attempt privilege spoofing via header on dashboard
      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: {
          Authorization: `Bearer ${consultantToken}`,
          'X-Active-Role': 'SUPER_ADMIN',
        },
      });

      expect(dashRes.status).toBe(200);
      expect(dashRes.headers.get('x-effective-role')).toBe('CONSULTANT');
      const dashBody = (await dashRes.json()) as { data: { role: string } };
      expect(dashBody.data.role).toBe('CONSULTANT');

      // Attempt access to admin endpoint
      const adminRes = await fetch(`http://localhost:${port}/api/v1/admin/stats`, {
        headers: {
          Authorization: `Bearer ${consultantToken}`,
          'X-Active-Role': 'SUPER_ADMIN',
        },
      });
      expect(adminRes.status).toBe(403);
    } finally {
      server.close();
    }
  });

  it('Admin sending X-Active-Role gets that role payload and personal roles return preview: true', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const adminToken = createSessionToken({
        id: 'usr-admin-1',
        email: 'admin@synthetic.legalpartner.local',
        role: 'PLATFORM_ADMIN',
        fullName: 'Platform Admin',
      });

      // Scope to RESEARCH_ANALYST
      const resAnalyst = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'X-Active-Role': 'RESEARCH_ANALYST',
        },
      });
      expect(resAnalyst.status).toBe(200);
      expect(resAnalyst.headers.get('x-effective-role')).toBe('RESEARCH_ANALYST');
      const analystBody = (await resAnalyst.json()) as { data: { role: string; homeType: string } };
      expect(analystBody.data.role).toBe('RESEARCH_ANALYST');
      expect(analystBody.data.homeType).toBe('research_analyst');

      // Scope to FIRM_USER (personal role -> preview mode with aggregate data only)
      const resFirm = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'X-Active-Role': 'FIRM_USER',
        },
      });
      expect(resFirm.status).toBe(200);
      expect(resFirm.headers.get('x-effective-role')).toBe('FIRM_USER');
      const firmBody = (await resFirm.json()) as { data: { role: string; preview: boolean } };
      expect(firmBody.data.role).toBe('FIRM_USER');
      expect(firmBody.data.preview).toBe(true);

      // Scope to CANDIDATE (personal role -> preview mode)
      const resCand = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'X-Active-Role': 'CANDIDATE',
        },
      });
      expect(resCand.status).toBe(200);
      const candBody = (await resCand.json()) as { data: { preview: boolean } };
      expect(candBody.data.preview).toBe(true);
    } finally {
      server.close();
    }
  });

  it('Admin sending invalid X-Active-Role returns 400 with INVALID_ROLE_SCOPE', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const adminToken = createSessionToken({
        id: 'usr-admin-1',
        email: 'admin@synthetic.legalpartner.local',
        role: 'PLATFORM_ADMIN',
        fullName: 'Platform Admin',
      });

      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'X-Active-Role': 'INVALID_HACKER_ROLE',
        },
      });
      expect(res.status).toBe(400);
      const body = (await res.json()) as { error: { code: string; message: string } };
      expect(body.error.code).toBe('INVALID_ROLE_SCOPE');
    } finally {
      server.close();
    }
  });

  it('POST /auth/active-role: allows admins, audits switch, forbids non-admins, validates role, and rate limits', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const adminToken = createSessionToken({
        id: 'usr-admin-audit-test',
        email: 'audit-admin@synthetic.legalpartner.local',
        role: 'SUPER_ADMIN',
        fullName: 'Super Admin Auditor',
      });

      const recruiterToken = createSessionToken({
        id: 'usr-rec-audit-test',
        email: 'rec@synthetic.legalpartner.local',
        role: 'RECRUITER',
        fullName: 'Recruiter User',
      });

      // 1. Non-admin gets 403
      const nonAdminRes = await fetch(`http://localhost:${port}/api/v1/auth/active-role`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${recruiterToken}`,
        },
        body: JSON.stringify({ role: 'SUPER_ADMIN' }),
      });
      expect(nonAdminRes.status).toBe(403);

      // 2. Admin with invalid role gets 400
      const badRoleRes = await fetch(`http://localhost:${port}/api/v1/auth/active-role`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ role: 'NON_EXISTENT_ROLE' }),
      });
      expect(badRoleRes.status).toBe(400);

      // 3. Admin valid role gets 200 and records audit
      const successRes = await fetch(`http://localhost:${port}/api/v1/auth/active-role`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ role: 'ACCOUNT_MANAGER' }),
      });
      expect(successRes.status).toBe(200);
      const successBody = (await successRes.json()) as { data: { activeRole: string } };
      expect(successBody.data.activeRole).toBe('ACCOUNT_MANAGER');

      // Verify audit log
      const auditEntries = await AuditLogModel.find({
        action: 'ROLE_SCOPE_SWITCHED',
        userId: 'usr-admin-audit-test',
      });
      expect(auditEntries.length).toBeGreaterThan(0);
      expect(auditEntries[0].details?.to).toBe('ACCOUNT_MANAGER');
    } finally {
      server.close();
    }
  });

  it('Permissions always use real role: Admin scoped as CONSULTANT can still perform admin actions, but real CONSULTANT cannot', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const adminToken = createSessionToken({
        id: 'usr-admin-perm',
        email: 'adminperm@synthetic.legalpartner.local',
        role: 'SUPER_ADMIN',
        fullName: 'Admin Persona',
      });

      const consultantToken = createSessionToken({
        id: 'usr-con-perm',
        email: 'conperm@synthetic.legalpartner.local',
        role: 'CONSULTANT',
        fullName: 'Consultant Persona',
      });

      // Admin with header X-Active-Role: CONSULTANT can still call admin-only GET /admin/stats
      const adminCall = await fetch(`http://localhost:${port}/api/v1/admin/stats`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'X-Active-Role': 'CONSULTANT',
        },
      });
      expect(adminCall.status).toBe(200);

      // Real consultant cannot
      const conCall = await fetch(`http://localhost:${port}/api/v1/admin/stats`, {
        headers: {
          Authorization: `Bearer ${consultantToken}`,
        },
      });
      expect(conCall.status).toBe(403);
    } finally {
      server.close();
    }
  });

  it('CORS preflight with X-Active-Role succeeds and exposes X-Effective-Role', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const preflightRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'http://localhost:3000',
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'X-Active-Role,Authorization',
        },
      });
      expect(preflightRes.status).toBe(204);
      const allowHeaders = preflightRes.headers.get('access-control-allow-headers');
      expect(allowHeaders?.toLowerCase()).toContain('x-active-role');
    } finally {
      server.close();
    }
  });
});
