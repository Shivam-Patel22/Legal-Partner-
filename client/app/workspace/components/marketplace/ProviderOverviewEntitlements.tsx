'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Lock, Settings2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

export interface ProviderSubscriptionEntitlements {
  isActive: boolean;
  isExpired?: boolean;
  status: string;
  source?: 'PAYMENT' | 'ADMIN_GRANT' | 'DEFAULT';
  planKey: string | null;
  rawPlanKey?: string | null;
  planName: string;
  startDate?: string | null;
  endDate?: string | null;
  enabledFeatures: string[];
  limits?: Record<string, number | null>;
}

export interface PracticeAnalyticsData {
  tasksByStatus: Array<{ _id: string; count: number }>;
  tasksByPriority: Array<{ _id: string; count: number }>;
  followUpsCount: number;
}

export interface TeamWorkloadRow {
  _id: string | null;
  total: number;
  completed: number;
  pending: number;
}

export interface DashboardConfigData {
  visibleWidgets: string[];
  widgetOrder: string[];
}

export const DEFAULT_DASHBOARD_WIDGETS = [
  'overview',
  'tasks',
  'appointments',
  'followUps',
  'analytics',
  'teamWorkload',
] as const;

const WIDGET_LABELS: Record<string, string> = {
  overview: 'Overview KPIs',
  tasks: 'Tasks & Deadlines',
  appointments: 'Appointments',
  followUps: 'Follow-ups',
  analytics: 'Advanced Dashboard Analytics',
  teamWorkload: 'Team Workload Overview',
};

export function LockedOverviewFeatureCard({
  title,
  description,
  requiredPlan,
}: {
  title: string;
  description: string;
  requiredPlan: string;
}) {
  return (
    <Card className="p-6 bg-[var(--lp-surface)]/50 border border-[var(--lp-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2">
          <Lock className="w-4 h-4 text-[var(--lp-muted)]" aria-hidden="true" />
          <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">{title}</h2>
        </div>
        <p className="text-xs text-[var(--lp-muted)]">{description}</p>
      </div>
      <Link
        href="/providers/pricing"
        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DCD8D1] bg-[#EFEBE5] px-4 py-2 text-xs font-semibold text-[#414141] hover:border-[#080808] hover:text-[#080808] transition-colors shrink-0"
      >
        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
        Upgrade to {requiredPlan}
      </Link>
    </Card>
  );
}

export function PracticeAnalyticsSummaryCard({
  data,
  loading,
  error,
}: {
  data: PracticeAnalyticsData | null;
  loading: boolean;
  error: string | null;
}) {
  return (
    <Card className="p-5 sm:p-6 space-y-4 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Practice Analytics</h2>
          <p className="text-xs text-[var(--lp-muted)]">
            Live task status, priority distribution, and follow-up counts from your workspace.
          </p>
        </div>
        <StatusBadge tone="accent">ADVANCED ANALYTICS</StatusBadge>
      </div>

      {loading ? (
        <p className="text-xs text-[var(--lp-muted)]">Loading analytics...</p>
      ) : error ? (
        <p className="text-xs text-[var(--lp-muted)]">{error}</p>
      ) : !data ? (
        <p className="text-xs text-[var(--lp-muted)]">No analytics data available yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 p-4 space-y-2">
            <p className="font-bold uppercase tracking-wider text-[11px] text-[var(--lp-muted)]">
              Tasks by Status
            </p>
            {data.tasksByStatus.length === 0 ? (
              <p className="text-[var(--lp-muted)]">No tasks recorded yet.</p>
            ) : (
              data.tasksByStatus.map((row) => (
                <div key={row._id || 'UNKNOWN'} className="flex items-center justify-between">
                  <span className="text-[var(--lp-inverse)]">{(row._id || 'Unknown').replace(/_/g, ' ')}</span>
                  <span className="font-bold text-[var(--lp-inverse)]">{row.count}</span>
                </div>
              ))
            )}
          </div>

          <div className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 p-4 space-y-2">
            <p className="font-bold uppercase tracking-wider text-[11px] text-[var(--lp-muted)]">
              Tasks by Priority
            </p>
            {data.tasksByPriority.length === 0 ? (
              <p className="text-[var(--lp-muted)]">No tasks recorded yet.</p>
            ) : (
              data.tasksByPriority.map((row) => (
                <div key={row._id || 'UNKNOWN'} className="flex items-center justify-between">
                  <span className="text-[var(--lp-inverse)]">{(row._id || 'Unknown').replace(/_/g, ' ')}</span>
                  <span className="font-bold text-[var(--lp-inverse)]">{row.count}</span>
                </div>
              ))
            )}
          </div>

          <div className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 p-4 flex flex-col justify-between">
            <p className="font-bold uppercase tracking-wider text-[11px] text-[var(--lp-muted)]">
              Total Follow-ups
            </p>
            <p className="lp-font-serif text-3xl text-[var(--lp-inverse)] mt-2">
              {data.followUpsCount}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}

export function TeamWorkloadSummaryCard({
  rows,
  loading,
}: {
  rows: TeamWorkloadRow[];
  loading: boolean;
}) {
  const totals = rows.reduce(
    (acc, r) => ({
      members: acc.members + 1,
      total: acc.total + (r.total || 0),
      completed: acc.completed + (r.completed || 0),
      pending: acc.pending + (r.pending || 0),
    }),
    { members: 0, total: 0, completed: 0, pending: 0 }
  );

  return (
    <Card className="p-5 sm:p-6 space-y-3 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Team Workload Overview</h2>
          <p className="text-xs text-[var(--lp-muted)]">
            Task distribution across authorized team assignees.
          </p>
        </div>
        <StatusBadge tone="highlight">BUSINESS / TEAM</StatusBadge>
      </div>
      {loading ? (
        <p className="text-xs text-[var(--lp-muted)]">Loading team workload...</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { label: 'Active Assignees', value: totals.members },
            { label: 'Total Tasks', value: totals.total },
            { label: 'Completed', value: totals.completed },
            { label: 'Pending', value: totals.pending },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">{m.label}</p>
              <p className="lp-font-serif text-2xl text-[var(--lp-inverse)] mt-1">{m.value}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export function EnterpriseDashboardConfigCard({
  config,
  onSave,
}: {
  config: DashboardConfigData;
  onSave: (next: DashboardConfigData) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [draftVisible, setDraftVisible] = useState<string[]>(config.visibleWidgets);
  const [draftOrder, setDraftOrder] = useState<string[]>(config.widgetOrder);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraftVisible(config.visibleWidgets);
    setDraftOrder(config.widgetOrder);
  }, [config]);

  const toggleWidget = (key: string) => {
    setDraftVisible((prev) => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const moveWidget = useCallback((idx: number, dir: -1 | 1) => {
    setDraftOrder((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  }, []);

  const handleSave = async () => {
    if (saving || draftVisible.length === 0) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSave({ visibleWidgets: draftVisible, widgetOrder: draftOrder });
      setStatusMsg('Dashboard configuration saved.');
    } catch {
      setStatusMsg('Unable to save dashboard configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5 bg-[var(--lp-background)] border border-[var(--lp-border)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-[var(--lp-primary-highlight)]" aria-hidden="true" />
          <h2 className="lp-font-serif text-lg text-[var(--lp-inverse)]">Custom Dashboard Configuration</h2>
          <StatusBadge tone="accent">ENTERPRISE</StatusBadge>
        </div>
        <Button variant="outline" onClick={() => setOpen((p) => !p)}>
          {open ? 'Hide Settings' : 'Customize Widgets'}
        </Button>
      </div>

      {open && (
        <div className="space-y-3 pt-2 border-t border-[var(--lp-border)]/50">
          <p className="text-xs text-[var(--lp-muted)]">
            Choose which dashboard widgets are visible and adjust their display order. Preferences are saved to your account.
          </p>
          <div className="space-y-2">
            {draftOrder.map((key, idx) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 px-3 py-2 text-xs"
              >
                <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--lp-inverse)] font-medium">
                  <input
                    type="checkbox"
                    checked={draftVisible.includes(key)}
                    onChange={() => toggleWidget(key)}
                  />
                  {WIDGET_LABELS[key] || key}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${WIDGET_LABELS[key] || key} up`}
                    disabled={idx === 0}
                    onClick={() => moveWidget(idx, -1)}
                    className="p-1 rounded border border-[var(--lp-border)] disabled:opacity-40"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${WIDGET_LABELS[key] || key} down`}
                    disabled={idx === draftOrder.length - 1}
                    onClick={() => moveWidget(idx, 1)}
                    className="p-1 rounded border border-[var(--lp-border)] disabled:opacity-40"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled={saving} onClick={() => void handleSave()}>
              {saving ? 'Saving...' : 'Save Configuration'}
            </Button>
            {statusMsg && <span className="text-xs font-semibold text-[var(--lp-accent)]">{statusMsg}</span>}
          </div>
        </div>
      )}
    </Card>
  );
}

export async function saveEnterpriseDashboardConfig(next: DashboardConfigData): Promise<DashboardConfigData> {
  const res = await apiClient<DashboardConfigData>('/practice/dashboard-config', {
    method: 'PUT',
    body: JSON.stringify(next),
  });
  if (!res.success || !res.data) {
    throw new Error(res.error?.message || 'Unable to save dashboard configuration.');
  }
  return res.data;
}
