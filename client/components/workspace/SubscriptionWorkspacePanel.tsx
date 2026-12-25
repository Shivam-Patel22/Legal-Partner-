'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { apiClient, getApiBaseUrl } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';

interface SubscriptionEntitlements {
  isActive: boolean;
  status: string;
  source?: 'PAYMENT' | 'ADMIN_GRANT' | 'DEFAULT';
  planKey: string;
  planName: string;
  startDate?: string | null;
  endDate?: string | null;
  enabledFeatures: string[];
  limits?: Record<string, number | null>;
}

interface PracticeTask {
  _id: string;
  title: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  dueDate?: string;
}

interface FollowUp {
  _id: string;
  clientName?: string;
  description: string;
  followUpDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING' | 'COMPLETED' | 'RESCHEDULED';
}

interface BillingDoc {
  _id: string;
  docType: 'INVOICE' | 'QUOTATION';
  docNumber: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  issuedAt: string;
}

function LockedFeatureBadge({ planName }: { planName: string }) {
  return (
    <Link
      href="/providers/pricing"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD8D1] bg-[#EFEBE5] px-3 py-1 text-[11px] font-semibold text-[#414141] hover:border-[#080808] hover:text-[#080808] transition-colors"
    >
      <Lock className="w-3 h-3" />
      Upgrade to {planName}
    </Link>
  );
}

export function SubscriptionWorkspacePanel() {
  const [sub, setSub] = useState<SubscriptionEntitlements | null>(null);
  const [tasks, setTasks] = useState<PracticeTask[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [docs, setDocs] = useState<BillingDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  // Quick Task Form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [taskDue, setTaskDue] = useState('');

  // Quick Follow-Up Form (Professional+)
  const [fuClient, setFuClient] = useState('');
  const [fuDesc, setFuDesc] = useState('');
  const [fuDate, setFuDate] = useState('');

  // Quick Service Invoice / Quotation Form (Professional+)
  const [docType, setDocType] = useState<'INVOICE' | 'QUOTATION'>('INVOICE');
  const [docCustomer, setDocCustomer] = useState('');
  const [docItem, setDocItem] = useState('');
  const [docRate, setDocRate] = useState('');
  const [docTax, setDocTax] = useState('0');

  const has = useCallback(
    (key: string) => Boolean(sub?.enabledFeatures?.includes(key)),
    [sub]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const entRes = await apiClient<{ subscription: SubscriptionEntitlements }>(
        '/practice/entitlements'
      );
      if (entRes.success && entRes.data?.subscription) {
        const s = entRes.data.subscription;
        setSub(s);
        const taskRes = await apiClient<PracticeTask[]>('/practice/tasks');
        if (taskRes.success && Array.isArray(taskRes.data)) setTasks(taskRes.data);

        if (s.enabledFeatures.includes('followUpManagement')) {
          const fuRes = await apiClient<FollowUp[]>('/practice/follow-ups');
          if (fuRes.success && Array.isArray(fuRes.data)) setFollowUps(fuRes.data);
        }
        if (s.enabledFeatures.includes('invoiceGenerator')) {
          const dRes = await apiClient<BillingDoc[]>('/practice/documents');
          if (dRes.success && Array.isArray(dRes.data)) setDocs(dRes.data);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setMessage(null);
    const res = await apiClient<PracticeTask>('/practice/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: taskTitle.trim(),
        priority: taskPriority,
        dueDate: taskDue || undefined,
      }),
    });
    if (res.success && res.data) {
      setTasks((prev) => [res.data!, ...prev]);
      setTaskTitle('');
      setTaskDue('');
      setMessage('Task added.');
    } else {
      setMessage(res.error?.message || 'Unable to create task.');
    }
  };

  const handleCompleteTask = async (task: PracticeTask) => {
    const res = await apiClient<PracticeTask>(`/practice/tasks/${task._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED' }),
    });
    if (res.success && res.data) {
      setTasks((prev) => prev.map((t) => (t._id === task._id ? res.data! : t)));
    }
  };

  const handleCreateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuDesc.trim() || !fuDate) return;
    setMessage(null);
    const res = await apiClient<FollowUp>('/practice/follow-ups', {
      method: 'POST',
      body: JSON.stringify({
        clientName: fuClient.trim() || undefined,
        description: fuDesc.trim(),
        followUpDate: fuDate,
      }),
    });
    if (res.success && res.data) {
      setFollowUps((prev) => [res.data!, ...prev]);
      setFuClient('');
      setFuDesc('');
      setFuDate('');
      setMessage('Follow-up scheduled.');
    } else {
      setMessage(res.error?.message || 'Unable to schedule follow-up.');
    }
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number.parseFloat(docRate);
    if (!docCustomer.trim() || !docItem.trim() || !Number.isFinite(rate) || rate < 0) return;
    setMessage(null);
    const res = await apiClient<BillingDoc>('/practice/documents', {
      method: 'POST',
      body: JSON.stringify({
        docType,
        customerName: docCustomer.trim(),
        lineItems: [{ description: docItem.trim(), quantity: 1, rate }],
        taxRate: Number.parseFloat(docTax) || 0,
      }),
    });
    if (res.success && res.data) {
      setDocs((prev) => [res.data!, ...prev]);
      setDocCustomer('');
      setDocItem('');
      setDocRate('');
      setMessage(`${docType === 'INVOICE' ? 'Invoice' : 'Quotation'} ${res.data.docNumber} generated.`);
    } else {
      setMessage(res.error?.message || 'Unable to generate document.');
    }
  };

  const triggerDownload = async (path: string, filename: string) => {
    const res = await fetch(`${getApiBaseUrl()}${path}`, { credentials: 'include' });
    if (!res.ok) {
      setMessage('Export requires an active eligible subscription plan.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <Card className="p-6 bg-[var(--lp-background)] border border-[var(--lp-border)]">
        <p className="text-xs text-[var(--lp-muted)]">Loading practice workspace...</p>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-6 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
            Practice Management Suite
          </h3>
          <p className="text-xs text-[var(--lp-muted)]">
            Features unlocked by your active subscription plan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sub && (
            <>
              <StatusBadge tone={sub.isActive ? 'accent' : 'highlight'}>
                {sub.planName.toUpperCase()} PLAN
              </StatusBadge>
              <StatusBadge tone={sub.status === 'ACTIVE' ? 'accent' : sub.status === 'NONE' ? 'neutral' : 'highlight'}>
                {sub.status}
              </StatusBadge>
              {sub.source === 'ADMIN_GRANT' && (
                <StatusBadge tone="neutral">ADMIN GRANTED</StatusBadge>
              )}
              {sub.endDate && (
                <span className="text-[11px] text-[var(--lp-muted)]">
                  Expires {new Date(sub.endDate).toLocaleDateString()}
                </span>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 text-xs font-semibold text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)]"
          >
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>
      </div>

      {message && <p className="text-xs font-semibold text-[var(--lp-accent)]">{message}</p>}

      {/* Starter: Tasks */}
      <div className="space-y-3 border-t border-[var(--lp-border)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[var(--lp-inverse)]">Tasks &amp; Deadlines</h4>
          {has('reportExport') ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void triggerDownload('/practice/reports/export?type=tasks&format=csv', 'tasks-report.csv')}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 text-[11px] font-semibold text-[var(--lp-inverse)]"
              >
                <FileSpreadsheet className="w-3 h-3" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => void triggerDownload('/practice/reports/export?type=tasks&format=pdf', 'tasks-report.pdf')}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 text-[11px] font-semibold text-[var(--lp-inverse)]"
              >
                <FileText className="w-3 h-3" /> Export PDF
              </button>
            </div>
          ) : (
            <LockedFeatureBadge planName="Professional" />
          )}
        </div>
        <form onSubmit={handleCreateTask} className="grid sm:grid-cols-4 gap-2">
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="New task title..."
            className="lp-input !h-9 !py-0 sm:col-span-2 text-xs"
          />
          <select
            value={taskPriority}
            onChange={(e) => setTaskPriority(e.target.value as PracticeTask['priority'])}
            className="lp-input !h-9 !py-0 text-xs"
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-full bg-[#080808] text-white px-4 h-9 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Task
          </button>
        </form>
        {tasks.length === 0 ? (
          <p className="text-xs text-[var(--lp-muted)]">No tasks yet.</p>
        ) : (
          <div className="space-y-2">
            {tasks.slice(0, 6).map((t) => (
              <div
                key={t._id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--lp-border)] px-3 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => void handleCompleteTask(t)}
                  className="flex items-center gap-2 text-left"
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      t.status === 'COMPLETED' ? 'text-[#1F7A4C]' : 'text-[var(--lp-muted)]'
                    }`}
                  />
                  <span className={t.status === 'COMPLETED' ? 'line-through text-[var(--lp-muted)]' : 'text-[var(--lp-inverse)] font-medium'}>
                    {t.title}
                  </span>
                </button>
                <StatusBadge tone={t.status === 'COMPLETED' ? 'accent' : 'neutral'}>
                  {t.priority}
                </StatusBadge>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Professional: Follow-ups */}
      <div className="space-y-3 border-t border-[var(--lp-border)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[var(--lp-inverse)]">Follow-up Management</h4>
          {!has('followUpManagement') && <LockedFeatureBadge planName="Professional" />}
        </div>
        {has('followUpManagement') && (
          <>
            <form onSubmit={handleCreateFollowUp} className="grid sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={fuClient}
                onChange={(e) => setFuClient(e.target.value)}
                placeholder="Client name"
                className="lp-input !h-9 !py-0 text-xs"
              />
              <input
                type="text"
                value={fuDesc}
                onChange={(e) => setFuDesc(e.target.value)}
                placeholder="Follow-up note..."
                className="lp-input !h-9 !py-0 text-xs"
              />
              <input
                type="date"
                value={fuDate}
                onChange={(e) => setFuDate(e.target.value)}
                className="lp-input !h-9 !py-0 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-full bg-[#080808] text-white px-4 h-9 text-xs font-semibold"
              >
                Schedule
              </button>
            </form>
            {followUps.slice(0, 4).map((f) => (
              <div
                key={f._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--lp-border)] px-3 py-2 text-xs"
              >
                <span className="text-[var(--lp-inverse)]">
                  <strong>{f.clientName || 'Client'}:</strong> {f.description}
                </span>
                <span className="text-[var(--lp-muted)]">
                  {new Date(f.followUpDate).toISOString().slice(0, 10)} · {f.status}
                </span>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Professional: Service Invoice & Quotation Generator */}
      <div className="space-y-3 border-t border-[var(--lp-border)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[var(--lp-inverse)]">
            Service Invoice &amp; Quotation Generator
          </h4>
          {!has('invoiceGenerator') && <LockedFeatureBadge planName="Professional" />}
        </div>
        {has('invoiceGenerator') && (
          <>
            <form onSubmit={handleCreateDoc} className="grid sm:grid-cols-6 gap-2">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as 'INVOICE' | 'QUOTATION')}
                className="lp-input !h-9 !py-0 text-xs"
              >
                <option value="INVOICE">Invoice</option>
                <option value="QUOTATION">Quotation</option>
              </select>
              <input
                type="text"
                value={docCustomer}
                onChange={(e) => setDocCustomer(e.target.value)}
                placeholder="Client name"
                className="lp-input !h-9 !py-0 text-xs"
              />
              <input
                type="text"
                value={docItem}
                onChange={(e) => setDocItem(e.target.value)}
                placeholder="Service description"
                className="lp-input !h-9 !py-0 text-xs"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                value={docRate}
                onChange={(e) => setDocRate(e.target.value)}
                placeholder="Amount"
                className="lp-input !h-9 !py-0 text-xs"
              />
              <input
                type="number"
                min="0"
                max="100"
                value={docTax}
                onChange={(e) => setDocTax(e.target.value)}
                placeholder="Tax %"
                className="lp-input !h-9 !py-0 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-full bg-[#080808] text-white px-4 h-9 text-xs font-semibold"
              >
                Generate
              </button>
            </form>
            {docs.slice(0, 4).map((d) => (
              <div
                key={d._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--lp-border)] px-3 py-2 text-xs"
              >
                <span className="text-[var(--lp-inverse)] font-medium">
                  {d.docNumber} · {d.customerName} · {d.currency} {d.totalAmount.toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  onClick={() => void triggerDownload(`/practice/documents/${d._id}/pdf`, `${d.docNumber}.pdf`)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 text-[11px] font-semibold"
                >
                  <Download className="w-3 h-3" /> PDF
                </button>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Firm & Enterprise Feature Gates */}
      <div className="grid sm:grid-cols-2 gap-3 border-t border-[var(--lp-border)] pt-4">
        <div className="rounded-xl border border-[var(--lp-border)] p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[var(--lp-inverse)]">Team Management &amp; Workload</p>
            <p className="text-[11px] text-[var(--lp-muted)]">Task assignment, comments &amp; shared calendar.</p>
          </div>
          {has('teamManagement') ? (
            <StatusBadge tone="accent">UNLOCKED</StatusBadge>
          ) : (
            <LockedFeatureBadge planName="Business" />
          )}
        </div>
        <div className="rounded-xl border border-[var(--lp-border)] p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[var(--lp-inverse)]">Departments &amp; Custom Roles</p>
            <p className="text-[11px] text-[var(--lp-muted)]">Org monitoring, custom reports &amp; dashboard config.</p>
          </div>
          {has('departmentManagement') ? (
            <StatusBadge tone="accent">UNLOCKED</StatusBadge>
          ) : (
            <LockedFeatureBadge planName="Enterprise" />
          )}
        </div>
      </div>
    </Card>
  );
}
