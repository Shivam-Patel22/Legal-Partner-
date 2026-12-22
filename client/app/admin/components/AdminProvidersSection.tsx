'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  History,
  KeyRound,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { PasswordStrengthChecklist } from '@/components/ui/PasswordStrengthChecklist';

interface PricingPlanOption {
  _id: string;
  planKey: string;
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  isEnabled: boolean;
}

interface ProviderAccount {
  _id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
  isSuspended: boolean;
  suspendedReason: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  company: {
    _id: string;
    name: string;
    verificationStatus: string;
    isActive: boolean;
  } | null;
  subscription: {
    planKey: string;
    planName: string;
    billingCycle: 'monthly' | 'yearly';
    status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED';
    effectiveStatus: string;
    source: 'PAYMENT' | 'ADMIN_GRANT';
    startDate: string;
    endDate: string;
    grantedAt: string | null;
    grantNotes: string | null;
    entitlements: string[];
  } | null;
}

interface HistoryEntry {
  _id: string;
  action: string;
  actorEmail?: string;
  actorRole?: string;
  details?: Record<string, unknown>;
  timestamp: string;
}

function toDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(base: string, days: number): string {
  const dt = new Date(base || Date.now());
  if (Number.isNaN(dt.getTime())) return toDateInput(new Date(Date.now() + days * 86400000));
  dt.setUTCDate(dt.getUTCDate() + days);
  return toDateInput(dt);
}

function getSubTone(status: string): 'accent' | 'highlight' | 'neutral' {
  if (status === 'ACTIVE') return 'accent';
  if (status === 'EXPIRED' || status === 'SUSPENDED' || status === 'CANCELLED') return 'highlight';
  return 'neutral';
}

export function AdminProvidersSection({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [accounts, setAccounts] = useState<ProviderAccount[]>([]);
  const [plans, setPlans] = useState<PricingPlanOption[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pwdFocused, setPwdFocused] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const today = toDateInput(new Date());
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    planKey: 'professional',
    billingCycle: 'monthly' as 'monthly' | 'yearly',
    startDate: today,
    endDate: addDays(today, 30),
    accountStatus: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
    grantNotes: '',
  });

  // Manage subscription modal
  const [manageTarget, setManageTarget] = useState<ProviderAccount | null>(null);
  const [manageForm, setManageForm] = useState({
    planKey: 'starter',
    billingCycle: 'monthly' as 'monthly' | 'yearly',
    startDate: today,
    endDate: addDays(today, 30),
    status: 'ACTIVE' as 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED',
    grantNotes: '',
  });

  // History modal
  const [historyTarget, setHistoryTarget] = useState<ProviderAccount | null>(null);
  const [historyItems, setHistoryItems] = useState<HistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<ProviderAccount | null>(null);
  const [resetPwd, setResetPwd] = useState('');
  const [resetPwdFocused, setResetPwdFocused] = useState(false);

  const loadData = useCallback(async (query = '') => {
    setLoading(true);
    try {
      const qs = query.trim() ? `?search=${encodeURIComponent(query.trim())}` : '';
      const [accRes, planRes] = await Promise.all([
        apiClient<ProviderAccount[]>(`/marketplace-admin/provider-accounts${qs}`),
        apiClient<PricingPlanOption[]>('/cms-admin/pricing-plans'),
      ]);
      if (accRes.success && Array.isArray(accRes.data)) setAccounts(accRes.data);
      if (planRes.success && Array.isArray(planRes.data)) {
        setPlans(planRes.data);
        if (planRes.data.length > 0) {
          setForm((prev) => ({
            ...prev,
            planKey: planRes.data!.some((p) => p.planKey === prev.planKey)
              ? prev.planKey
              : planRes.data![0].planKey,
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadData(search);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.fullName.trim() || !form.email.trim()) {
      setFormError('Full name and work email are required.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient<{ provider: ProviderAccount }>('/marketplace-admin/provider-accounts', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          password: form.password,
          confirmPassword: form.confirmPassword,
          planKey: form.planKey,
          billingCycle: form.billingCycle,
          startDate: form.startDate,
          endDate: form.endDate,
          accountStatus: form.accountStatus,
          grantNotes: form.grantNotes.trim() || undefined,
        }),
      });
      if (!res.success) {
        setFormError(res.error?.message || 'Failed to create service provider account.');
        return;
      }
      onNotify(
        'success',
        `Service Provider ${form.email.trim()} created with ${form.planKey.toUpperCase()} subscription (Admin Grant).`
      );
      setCreateOpen(false);
      setForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        planKey: plans[0]?.planKey || 'professional',
        billingCycle: 'monthly',
        startDate: today,
        endDate: addDays(today, 30),
        accountStatus: 'ACTIVE',
        grantNotes: '',
      });
      void loadData(search);
    } finally {
      setSubmitting(false);
    }
  };

  const openManage = (acc: ProviderAccount) => {
    setManageTarget(acc);
    setManageForm({
      planKey: acc.subscription?.planKey || plans[0]?.planKey || 'starter',
      billingCycle: acc.subscription?.billingCycle || 'monthly',
      startDate: acc.subscription?.startDate ? acc.subscription.startDate.slice(0, 10) : today,
      endDate: acc.subscription?.endDate ? acc.subscription.endDate.slice(0, 10) : addDays(today, 30),
      status: acc.subscription?.status || 'ACTIVE',
      grantNotes: acc.subscription?.grantNotes || '',
    });
  };

  const handleUpdateSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageTarget) return;
    setSubmitting(true);
    try {
      const res = await apiClient(`/marketplace-admin/provider-accounts/${manageTarget._id}/subscription`, {
        method: 'PATCH',
        body: JSON.stringify(manageForm),
      });
      if (!res.success) {
        onNotify('error', res.error?.message || 'Failed to update subscription.');
        return;
      }
      onNotify('success', `Subscription updated for ${manageTarget.email}.`);
      setManageTarget(null);
      void loadData(search);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAccountStatus = async (acc: ProviderAccount) => {
    const nextStatus = acc.isSuspended || !acc.isActive ? 'ACTIVE' : 'SUSPENDED';
    const res = await apiClient(`/marketplace-admin/provider-accounts/${acc._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: nextStatus,
        reason: nextStatus === 'SUSPENDED' ? 'Suspended by Platform Admin' : undefined,
      }),
    });
    if (!res.success) {
      onNotify('error', res.error?.message || 'Failed to update account status.');
      return;
    }
    onNotify('success', `${acc.email} is now ${nextStatus}.`);
    void loadData(search);
  };

  const openHistory = async (acc: ProviderAccount) => {
    setHistoryTarget(acc);
    setHistoryLoading(true);
    try {
      const res = await apiClient<HistoryEntry[]>(
        `/marketplace-admin/provider-accounts/${acc._id}/subscription-history`
      );
      setHistoryItems(res.success && Array.isArray(res.data) ? res.data : []);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetPwd.length < 8) {
      onNotify('error', 'New password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient(`/admin/users/${resetTarget._id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword: resetPwd }),
      });
      if (!res.success) {
        onNotify('error', res.error?.message || 'Password reset failed.');
        return;
      }
      onNotify('success', `Password reset successfully for ${resetTarget.email}.`);
      setResetTarget(null);
      setResetPwd('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Service Providers</h1>
          <p className="text-xs text-[var(--lp-muted)]">
            Create Service Provider accounts and assign Admin-granted subscription plans without triggering payment transactions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => void loadData(search)} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="primary" onClick={() => { setFormError(null); setCreateOpen(true); }}>
            <UserPlus className="w-3.5 h-3.5 mr-1.5" />
            Create Service Provider
          </Button>
        </div>
      </div>

      <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service providers by name or email..."
            className="lp-input !pl-9 w-full"
          />
        </div>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {loading && accounts.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)]">Loading service providers...</p>
      ) : accounts.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)]">No service provider accounts found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                <th className="py-2.5 px-3">Provider</th>
                <th className="py-2.5 px-3">Account</th>
                <th className="py-2.5 px-3">Subscription</th>
                <th className="py-2.5 px-3">Source</th>
                <th className="py-2.5 px-3">Expiry</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((acc) => {
                const accountLabel = acc.isSuspended ? 'SUSPENDED' : acc.isActive ? 'ACTIVE' : 'INACTIVE';
                const subStatus = acc.subscription?.effectiveStatus || 'NONE';
                return (
                  <tr key={acc._id} className="border-b border-[var(--lp-border)]/60 align-top">
                    <td className="py-3 px-3">
                      <p className="font-bold text-[var(--lp-inverse)]">{acc.fullName}</p>
                      <p className="text-[var(--lp-muted)]">{acc.email}</p>
                      {acc.phone && <p className="text-[var(--lp-muted)]">{acc.phone}</p>}
                      {acc.company && (
                        <p className="text-[11px] text-[var(--lp-accent)] mt-0.5">{acc.company.name}</p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge tone={accountLabel === 'ACTIVE' ? 'accent' : 'highlight'}>
                        {accountLabel}
                      </StatusBadge>
                    </td>
                    <td className="py-3 px-3 space-y-1">
                      <p className="font-semibold text-[var(--lp-inverse)]">
                        {acc.subscription?.planName || 'No Assigned Plan'}
                      </p>
                      <StatusBadge tone={getSubTone(subStatus)}>{subStatus}</StatusBadge>
                    </td>
                    <td className="py-3 px-3">
                      {acc.subscription ? (
                        <StatusBadge tone={acc.subscription.source === 'ADMIN_GRANT' ? 'neutral' : 'accent'}>
                          {acc.subscription.source === 'ADMIN_GRANT' ? 'ADMIN GRANT' : 'PAID'}
                        </StatusBadge>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-[var(--lp-muted)]">
                      {acc.subscription?.endDate
                        ? new Date(acc.subscription.endDate).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Button variant="compact" onClick={() => openManage(acc)}>
                          <Settings2 className="w-3 h-3 mr-1" /> Plan
                        </Button>
                        <Button variant="compact" onClick={() => void handleToggleAccountStatus(acc)}>
                          {acc.isSuspended || !acc.isActive ? (
                            <><ShieldCheck className="w-3 h-3 mr-1" /> Activate</>
                          ) : (
                            <><ShieldAlert className="w-3 h-3 mr-1" /> Suspend</>
                          )}
                        </Button>
                        <Button variant="compact" onClick={() => void openHistory(acc)}>
                          <History className="w-3 h-3 mr-1" /> History
                        </Button>
                        <Button variant="compact" onClick={() => { setResetTarget(acc); setResetPwd(''); }}>
                          <KeyRound className="w-3 h-3 mr-1" /> Reset
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE SERVICE PROVIDER MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Create Service Provider</h2>
                <p className="text-xs text-[var(--lp-muted)]">
                  Role is strictly locked to Service Provider (PROVIDER). Subscription is activated as an Admin Grant.
                </p>
              </div>
              <button type="button" onClick={() => setCreateOpen(false)} className="p-1 text-[var(--lp-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="lp-input w-full"
                    placeholder="e.g. Meera Nair"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Work Email *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="lp-input w-full"
                    placeholder="provider@firm.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Contact Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="lp-input w-full"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Account Status *</label>
                  <select
                    value={form.accountStatus}
                    onChange={(e) => setForm({ ...form, accountStatus: e.target.value as 'ACTIVE' | 'INACTIVE' })}
                    className="lp-input w-full"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Password *</label>
                  <input
                    required
                    type="password"
                    value={form.password}
                    onFocus={() => setPwdFocused(true)}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="lp-input w-full"
                  />
                  {pwdFocused && <PasswordStrengthChecklist password={form.password} />}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Confirm Password *</label>
                  <input
                    required
                    type="password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="lp-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Subscription Plan *</label>
                  <select
                    value={form.planKey}
                    onChange={(e) => setForm({ ...form, planKey: e.target.value })}
                    className="lp-input w-full"
                  >
                    {plans.map((p) => (
                      <option key={p._id} value={p.planKey}>
                        {p.name} ({p.monthlyPrice}/mo)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Billing Duration *</label>
                  <select
                    value={form.billingCycle}
                    onChange={(e) => {
                      const cycle = e.target.value as 'monthly' | 'yearly';
                      setForm((prev) => ({
                        ...prev,
                        billingCycle: cycle,
                        endDate: addDays(prev.startDate, cycle === 'yearly' ? 365 : 30),
                      }));
                    }}
                    className="lp-input w-full"
                  >
                    <option value="monthly">Monthly (30 days)</option>
                    <option value="yearly">Yearly (365 days)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Subscription Start Date *</label>
                  <input
                    required
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="lp-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Expiry Date *</label>
                  <input
                    required
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="lp-input w-full"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Admin Grant Notes (Optional)</label>
                <textarea
                  value={form.grantNotes}
                  onChange={(e) => setForm({ ...form, grantNotes: e.target.value })}
                  rows={2}
                  className="lp-input w-full"
                  placeholder="Internal reference for this Admin-granted subscription..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Provider & Assign Plan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE SUBSCRIPTION MODAL */}
      {manageTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Manage Subscription</h2>
                <p className="text-xs text-[var(--lp-muted)]">{manageTarget.fullName} · {manageTarget.email}</p>
              </div>
              <button type="button" onClick={() => setManageTarget(null)} className="p-1 text-[var(--lp-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateSubscription} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Plan</label>
                <select
                  value={manageForm.planKey}
                  onChange={(e) => setManageForm({ ...manageForm, planKey: e.target.value })}
                  className="lp-input w-full"
                >
                  {plans.map((p) => (
                    <option key={p._id} value={p.planKey}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={manageForm.status}
                    onChange={(e) =>
                      setManageForm({
                        ...manageForm,
                        status: e.target.value as 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED',
                      })
                    }
                    className="lp-input w-full"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="EXPIRED">EXPIRED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cycle</label>
                  <select
                    value={manageForm.billingCycle}
                    onChange={(e) =>
                      setManageForm({ ...manageForm, billingCycle: e.target.value as 'monthly' | 'yearly' })
                    }
                    className="lp-input w-full"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Start Date</label>
                  <input
                    type="date"
                    value={manageForm.startDate}
                    onChange={(e) => setManageForm({ ...manageForm, startDate: e.target.value })}
                    className="lp-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={manageForm.endDate}
                    onChange={(e) => setManageForm({ ...manageForm, endDate: e.target.value })}
                    className="lp-input w-full"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notes</label>
                <textarea
                  value={manageForm.grantNotes}
                  onChange={(e) => setManageForm({ ...manageForm, grantNotes: e.target.value })}
                  rows={2}
                  className="lp-input w-full"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setManageTarget(null)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-2xl w-full max-w-xl max-h-[80vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Subscription History</h2>
                <p className="text-xs text-[var(--lp-muted)]">{historyTarget.fullName} · {historyTarget.email}</p>
              </div>
              <button type="button" onClick={() => setHistoryTarget(null)} className="p-1 text-[var(--lp-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            {historyLoading ? (
              <p className="text-xs text-[var(--lp-muted)]">Loading audit trail...</p>
            ) : historyItems.length === 0 ? (
              <p className="text-xs text-[var(--lp-muted)]">No admin subscription changes recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {historyItems.map((h) => (
                  <div key={h._id} className="p-3 rounded-xl border border-[var(--lp-border)] text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--lp-inverse)]">{h.action}</span>
                      <span className="text-[var(--lp-muted)]">{new Date(h.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-[var(--lp-muted)]">By: {h.actorEmail || 'Admin'}</p>
                    {h.details && (
                      <p className="text-[var(--lp-inverse)]/80">
                        Plan: {String(h.details.planName || h.details.planKey || '—')}
                        {h.details.status ? ` · Status: ${String(h.details.status)}` : ''}
                        {h.details.endDate ? ` · Expiry: ${String(h.details.endDate).slice(0, 10)}` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Reset Provider Password</h2>
                <p className="text-xs text-[var(--lp-muted)]">{resetTarget.email}</p>
              </div>
              <button type="button" onClick={() => setResetTarget(null)} className="p-1 text-[var(--lp-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">New Password</label>
                <input
                  required
                  type="password"
                  value={resetPwd}
                  onFocus={() => setResetPwdFocused(true)}
                  onChange={(e) => setResetPwd(e.target.value)}
                  className="lp-input w-full"
                />
                {resetPwdFocused && <PasswordStrengthChecklist password={resetPwd} />}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? 'Resetting...' : 'Reset Password'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Card>
  );
}
