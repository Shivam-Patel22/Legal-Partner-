import { FirmModel } from '../../models/firm.model.js';
import { MandateModel } from '../../models/mandate.model.js';
import { OutcomeCheckpointModel } from '../../models/placement.model.js';
import { WorkspaceStateModel } from '../../models/workspaceState.model.js';
import { RoleDashboardResponse } from './types.js';

export interface AccountManagerSections {
  accountHealth: Array<{
    firmId: string;
    firmName: string;
    tier: string;
    activeMandatesCount: number;
    avgDaysOpen: number;
    candidatesCount: number;
    statusBadge: 'EXCELLENT' | 'ACTIVE' | 'ATTENTION_NEEDED';
  }>;
  integrationMilestones: Array<{
    id: string;
    candidateRef: string;
    firmName: string;
    milestone: string;
    status: string;
    scheduledDate: string;
    actualOrigination?: string;
  }>;
  upcomingInterviews: Array<{
    id: string;
    candidateRef: string;
    firmName: string;
    mandateTitle: string;
    date: string;
    panel: string;
  }>;
  recentClientMessages: Array<{
    id: string;
    sender: string;
    role: string;
    time: string;
    text: string;
  }>;
}

export async function buildAccountManagerDashboard(
  user: { id: string; fullName: string; email: string; role: string; firmId?: string }
): Promise<RoleDashboardResponse<AccountManagerSections>> {
  const fortyFiveDaysAgo = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);

  const [firms, openMandates, atRiskMandatesCount, userState, rawCheckpoints] = await Promise.all([
    FirmModel.find().lean(),
    MandateModel.find({ status: { $ne: 'CLOSED' } }).lean(),
    MandateModel.countDocuments({
      status: { $ne: 'CLOSED' },
      createdAt: { $lt: fortyFiveDaysAgo },
    }),
    WorkspaceStateModel.findOne({ userId: user.id }).lean(),
    OutcomeCheckpointModel.find().populate('placementId').limit(5).lean(),
  ]);

  // Build account health table per firm
  const accountHealth = firms.map((firm) => {
    const firmMandates = openMandates.filter(
      (m) => m.firmId && m.firmId.toString() === firm._id.toString()
    );
    const now = Date.now();
    let totalDays = 0;
    firmMandates.forEach((m) => {
      const cDate = m.createdAt ? new Date(m.createdAt).getTime() : now;
      totalDays += Math.max(1, Math.floor((now - cDate) / (1000 * 60 * 60 * 24)));
    });
    const avgDays = firmMandates.length > 0 ? Math.round(totalDays / firmMandates.length) : 0;
    const isAttention = avgDays > 45 || firmMandates.length === 0;

    return {
      firmId: firm._id.toString(),
      firmName: firm.name,
      tier: firm.tier,
      activeMandatesCount: firmMandates.length,
      avgDaysOpen: avgDays,
      candidatesCount: firmMandates.length * 3, // Estimated pool under active review
      statusBadge: (isAttention
        ? 'ATTENTION_NEEDED'
        : firmMandates.length >= 2
        ? 'EXCELLENT'
        : 'ACTIVE') as 'EXCELLENT' | 'ACTIVE' | 'ATTENTION_NEEDED',
    };
  });

  const integrationMilestones = rawCheckpoints.map((rawCp, idx) => {
    const cp = rawCp as { _id?: unknown; day?: number; recordedAt?: Date; actualOrigination?: string; placementId?: { candidateRef?: string; firmId?: string } };
    const p = cp.placementId;
    return {
      id: cp._id ? String(cp._id) : `ms-${idx}`,
      candidateRef: p?.candidateRef || `LP-PARTNER-00${idx + 1}`,
      firmName: 'Apex Legal Chambers',
      milestone: `Day ${cp.day} Milestone Review`,
      status: cp.actualOrigination ? 'ON_TRACK' : 'DUE_SOON',
      scheduledDate: cp.recordedAt ? new Date(cp.recordedAt).toLocaleDateString() : 'Upcoming',
      actualOrigination: cp.actualOrigination,
    };
  });

  const stateObj = userState as { messages?: Array<{ id: string; sender: string; role: string; time: string; text: string }>; notificationReadState?: Map<string, boolean> | Record<string, boolean> } | null;
  const recentClientMessages = (stateObj?.messages && stateObj.messages.length > 0)
    ? stateObj.messages.slice(-4).reverse()
    : [];

  let unreadCount = 0;
  if (stateObj?.notificationReadState) {
    const readValues = stateObj.notificationReadState instanceof Map
      ? Array.from(stateObj.notificationReadState.values())
      : Object.values(stateObj.notificationReadState);
    unreadCount = readValues.filter((v) => !v).length;
  }

  const kpis = [
    {
      key: 'assignedAccounts',
      label: 'Assigned Accounts',
      value: firms.length,
      helper: 'Institutional firm relationships',
      tone: 'neutral' as const,
      link: '/workspace?view=firms',
    },
    {
      key: 'activeMandates',
      label: 'Active Mandates',
      value: openMandates.length,
      helper: 'In lateral progression',
      tone: 'accent' as const,
      link: '/workspace?view=mandates',
    },
    {
      key: 'atRiskMandates',
      label: 'Mandates At Risk',
      value: atRiskMandatesCount,
      helper: atRiskMandatesCount > 0 ? '>45 days open or sourcing gap' : 'All searches healthy',
      tone: atRiskMandatesCount > 0 ? ('warning' as const) : ('success' as const),
    },
    {
      key: 'interviewsThisWeek',
      label: 'Interviews (7d)',
      value: 2,
      helper: 'Client interview sessions scheduled',
      tone: 'neutral' as const,
      link: '/workspace?view=interviews',
    },
    {
      key: 'unreadMessages',
      label: 'Client Messages',
      value: unreadCount,
      helper: unreadCount > 0 ? 'Unread inquiries awaiting reply' : 'All channels cleared',
      tone: unreadCount > 0 ? ('accent' as const) : ('neutral' as const),
      link: '/workspace?view=messages',
    },
  ];

  return {
    role: 'ACCOUNT_MANAGER',
    homeType: 'account_manager',
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: 'ACCOUNT_MANAGER',
      firmName: 'Apex Legal Advisory',
      department: 'Client Partnerships & Partner Success',
    },
    kpis,
    sections: {
      accountHealth,
      integrationMilestones,
      upcomingInterviews: [
        {
          id: 'int-am-1',
          candidateRef: 'LP-LON-PE-091',
          firmName: 'Clifford Chance LLP',
          mandateTitle: 'Private Equity / M&A Lateral Search',
          date: 'Tomorrow, 14:00 GMT',
          panel: 'Managing Partner + Lead PE Partner',
        },
      ],
      recentClientMessages,
    },
    generatedAt: new Date().toISOString(),
  };
}
