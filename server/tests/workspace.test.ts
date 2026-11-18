import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

describe('Workspace Role-Based Dashboard Endpoints', () => {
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
});
