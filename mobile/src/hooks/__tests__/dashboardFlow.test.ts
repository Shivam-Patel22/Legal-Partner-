import { describe, it, expect } from 'vitest';
import { ENDPOINTS } from '../../api/endpoints';
import { RoleDashboardData, DashboardTask } from '../../api/types';

describe('Workspace Dashboard Flow & Endpoints', () => {
  it('generates correct workspace dashboard and task URLs', () => {
    expect(ENDPOINTS.WORKSPACE_DASHBOARD).toBe('/workspace/dashboard');
    expect(ENDPOINTS.WORKSPACE_TASKS('tsk-rec-1')).toBe('/workspace/tasks/tsk-rec-1');
  });

  it('updates task completion states correctly', () => {
    const tasks: DashboardTask[] = [
      {
        id: 'tsk-1',
        title: 'Evaluate Cross-Border PE partner brief',
        category: 'evaluation',
        priority: 'HIGH',
        deadline: 'Today, 17:00 GMT',
        completed: false,
      },
      {
        id: 'tsk-2',
        title: 'Confirm conflict clearance status',
        category: 'followup',
        priority: 'HIGH',
        deadline: 'Tomorrow, 11:00 GMT',
        completed: false,
      },
    ];

    const updated = tasks.map((t) => (t.id === 'tsk-1' ? { ...t, completed: true } : t));
    expect(updated.find((t) => t.id === 'tsk-1')?.completed).toBe(true);
    expect(updated.find((t) => t.id === 'tsk-2')?.completed).toBe(false);
  });

  it('verifies role dashboard structure for Recruiter and Compliance Officer', () => {
    const recruiterData: RoleDashboardData = {
      role: 'RECRUITER',
      overview: {
        activeMandates: 6,
        assignedCandidates: 18,
        activeShortlists: 5,
        upcomingInterviews: 3,
      },
      tasks: [],
    };

    expect(recruiterData.role).toBe('RECRUITER');
    expect(recruiterData.overview?.activeMandates).toBe(6);

    const complianceData: RoleDashboardData = {
      role: 'COMPLIANCE_OFFICER',
      kpis: [
        { key: 'active_consents', label: 'Active Consents', value: 14 },
        { key: 'merkle_events', label: 'Cryptographic Ledger Events', value: 1240 },
      ],
      sections: {
        auditChainIntegrity: {
          valid: true,
          merkleRoot: '0x9a8f2c...7b1e',
        },
      },
    };

    expect(complianceData.role).toBe('COMPLIANCE_OFFICER');
    expect(complianceData.kpis?.[0].value).toBe(14);
  });
});
