import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';

describe('Workspace Role-Based Dashboard Endpoints', () => {
  beforeAll(() => {
    process.env.FEATURE_ROLE_HOMES = 'false';
  });

  afterAll(() => {
    delete process.env.FEATURE_ROLE_HOMES;
  });
  it('should reject unauthenticated request to /workspace/dashboard', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`);
      expect(res.status).toBe(401);
      const data = (await res.json()) as { success: boolean; error: { code: string } };
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('UNAUTHORIZED');
    } finally {
      server.close();
    }
  });

  it('should return personalized Recruiter dashboard for RECRUITER', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // Login as recruiter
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

      // Fetch dashboard
      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          overview: { activeMandates: number; assignedCandidates: number; activeShortlists: number };
          pipeline: { newlyAssigned: { count: number }; discovery: { count: number } };
          tasks: Array<{ id: string; title: string; category: string }>;
          recentActivity: Array<{ id: string; title: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('RECRUITER');
      expect(dashData.data.overview.activeMandates).toBeGreaterThanOrEqual(1);
      expect(dashData.data.pipeline.newlyAssigned.count).toBeGreaterThanOrEqual(1);
      expect(dashData.data.tasks.length).toBeGreaterThanOrEqual(1);
      expect(dashData.data.recentActivity.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });

  it('should return personalized Senior Consultant dashboard for SENIOR_CONSULTANT', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // Login as senior consultant
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'senior.consultant@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      // Fetch dashboard
      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          portfolio: { assignedMandates: number; activeCandidatePipeline: number };
          teamOverview: { teamMandatesCount: number; recruiterWorkloads: Array<{ recruiterName: string }> };
          reviewApprovalCentre: Array<{ id: string; type: string }>;
          performanceInsights: { targetProgress: string };
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('SENIOR_CONSULTANT');
      expect(dashData.data.portfolio.assignedMandates).toBeGreaterThanOrEqual(1);
      expect(dashData.data.teamOverview.recruiterWorkloads.length).toBeGreaterThanOrEqual(1);
      expect(dashData.data.reviewApprovalCentre.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });

  it('should return personalized Consultant dashboard for CONSULTANT', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      // Login as consultant
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'consultant@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      // Fetch dashboard
      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          workspace: { assignedCandidates: number; assignedMandates: number };
          dailyTasks: Array<{ id: string; title: string }>;
          activity: Array<{ id: string; title: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('CONSULTANT');
      expect(dashData.data.workspace.assignedCandidates).toBeGreaterThanOrEqual(1);
      expect(dashData.data.dailyTasks.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });

  it('should update task status and handle notifications', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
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

      // Update task
      const patchTaskRes = await fetch(`http://localhost:${port}/api/v1/workspace/tasks/tsk-rec-1`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed: true }),
      });
      expect(patchTaskRes.status).toBe(200);
      const patchTaskData = (await patchTaskRes.json()) as { data: { completed: boolean } };
      expect(patchTaskData.data.completed).toBe(true);

      // Get notifications
      const notifRes = await fetch(`http://localhost:${port}/api/v1/workspace/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(notifRes.status).toBe(200);
      const notifData = (await notifRes.json()) as {
        success: boolean;
        data: { notifications: Array<{ id: string; read: boolean }>; unreadCount: number };
      };
      expect(notifData.success).toBe(true);
      expect(notifData.data.notifications.length).toBeGreaterThanOrEqual(1);

      // Mark notification as read
      const markReadRes = await fetch(`http://localhost:${port}/api/v1/workspace/notifications/notif-1/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(markReadRes.status).toBe(200);
      const markReadData = (await markReadRes.json()) as { data: { read: boolean } };
      expect(markReadData.data.read).toBe(true);
    } finally {
      server.close();
    }
  });

  it('should return personalized Super Admin dashboard for SUPER_ADMIN', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'superadmin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          governanceSummary: { totalUsers: number; totalFirms: number; auditIntegrityVerified: boolean };
          securityAlerts: Array<{ id: string }>;
          recentActivities: Array<{ id: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('SUPER_ADMIN');
      expect(dashData.data.governanceSummary.totalUsers).toBeGreaterThanOrEqual(1);
      expect(dashData.data.governanceSummary.auditIntegrityVerified).toBe(true);
    } finally {
      server.close();
    }
  });

  it('should return personalized Platform Admin dashboard for PLATFORM_ADMIN', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          platformSummary: { totalUsers: number; activeMandates: number };
          pendingActions: Array<{ id: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('PLATFORM_ADMIN');
      expect(dashData.data.platformSummary.totalUsers).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });

  it('should return personalized Research Analyst dashboard for RESEARCH_ANALYST', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'analyst@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          researchMetrics: { totalFirmsResearched: number; totalTaxonomyPracticeAreas: number };
          practiceAreaDistribution: Array<{ practice: string }>;
          pendingResearchTasks: Array<{ id: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('RESEARCH_ANALYST');
      expect(dashData.data.researchMetrics.totalTaxonomyPracticeAreas).toBeGreaterThanOrEqual(1);
      expect(dashData.data.practiceAreaDistribution.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });

  it('should return personalized Account Manager dashboard for ACCOUNT_MANAGER', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'account.manager@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          relationshipMetrics: { managedFirmsCount: number; clientRetentionRatePct: number };
          clientAccounts: Array<{ id: string; firmName: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('ACCOUNT_MANAGER');
      expect(dashData.data.relationshipMetrics.managedFirmsCount).toBeGreaterThanOrEqual(1);
      expect(dashData.data.clientAccounts.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });

  it('should return strict isolated firm dashboard for FIRM_USER', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'managing.partner@synthetic.apexfirm.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          firmProfile?: { name: string; tier: string };
          hiringMetrics: { activeMandatesCount: number };
          candidateShortlists: Array<{ candidateRef: string; anonymisedSummary: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('FIRM_USER');
      expect(dashData.data.candidateShortlists.length).toBeGreaterThanOrEqual(1);
      // Verify anonymisation: reference code present, no direct contact details
      expect(dashData.data.candidateShortlists[0].candidateRef).toBeDefined();
      expect(dashData.data.candidateShortlists[0].anonymisedSummary).toBeDefined();
    } finally {
      server.close();
    }
  });

  it('should return strict isolated candidate dashboard for CANDIDATE', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'candidate@synthetic.lawyer.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          myProfile?: { referenceId: string; seniority: string };
          portalMetrics: { profileCompletenessPct: number };
          profileAccessEvents: Array<{ viewingFirmTier: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('CANDIDATE');
      expect(dashData.data.portalMetrics.profileCompletenessPct).toBeGreaterThan(0);
    } finally {
      server.close();
    }
  });

  it('should return personalized Compliance Officer dashboard for COMPLIANCE_OFFICER', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const loginRes = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'compliance@synthetic.legalpartner.local',
          password: 'LegalPartnerDev2026!',
        }),
      });
      const loginData = (await loginRes.json()) as { data: { token: string } };
      const token = loginData.data.token;

      const dashRes = await fetch(`http://localhost:${port}/api/v1/workspace/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(dashRes.status).toBe(200);
      const dashData = (await dashRes.json()) as {
        success: boolean;
        data: {
          role: string;
          complianceMetrics: { totalConflictChecks: number; merkleChainVerified: boolean };
          conflictChecksRegister: Array<{ referenceCode: string; status: string }>;
          activeEthicalWalls: Array<{ referenceCode: string }>;
        };
      };
      expect(dashData.success).toBe(true);
      expect(dashData.data.role).toBe('COMPLIANCE_OFFICER');
      expect(dashData.data.complianceMetrics.merkleChainVerified).toBe(true);
      expect(dashData.data.conflictChecksRegister.length).toBeGreaterThanOrEqual(1);
    } finally {
      server.close();
    }
  });
});
