'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export interface AdminPricingPlan {
  _id: string;
  planKey: string;
  name: string;
  description: string;
  monthlyPrice: string;
  yearlyPrice: string;
  monthlyPeriod?: string;
  yearlyPeriod?: string;
  billingOptions: 'BOTH' | 'MONTHLY_ONLY' | 'YEARLY_ONLY' | 'CUSTOM';
  features: string[];
  enabledFeatures?: string[];
  limits?: Record<string, number | null>;
  ctaLabel: string;
  ctaHref?: string;
  highlighted: boolean;
  isEnabled: boolean;
  displayOrder: number;
  disconnectedNote: boolean;
}

interface Props {
  showToast: (type: 'success' | 'error', text: string) => void;
}

interface CatalogFeature {
  key: string;
  label: string;
  category: string;
  minimumPlan: string;
}

const EMPTY_FORM = {
  name: '',
  description: '',
  monthlyPrice: '₹999',
  yearlyPrice: '₹9,990',
  monthlyPeriod: '/month',
  yearlyPeriod: '/year',
  billingOptions: 'BOTH' as AdminPricingPlan['billingOptions'],
  featuresText: 'Professional Profile Management\nPersonal Dashboard',
  enabledFeatures: [] as string[],
  maxActiveJobs: '' as string,
  ctaLabel: 'Buy Now',
  ctaHref: '',
  highlighted: false,
  isEnabled: true,
  displayOrder: 10,
};

export function PricingPlansManager({ showToast }: Props) {
  const [plans, setPlans] = useState<AdminPricingPlan[]>([]);
  const [catalog, setCatalog] = useState<CatalogFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const [res, catRes] = await Promise.all([
        apiClient<AdminPricingPlan[]>('/cms-admin/pricing-plans'),
        apiClient<CatalogFeature[]>('/cms-admin/pricing-plans/catalog'),
      ]);
      if (catRes.success && Array.isArray(catRes.data)) {
        setCatalog(catRes.data);
      }
      if (res.success && Array.isArray(res.data)) {
        setPlans(res.data);
      } else {
        showToast('error', res.error?.message || 'Failed to load pricing plans.');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const startCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: plans.length + 1 });
    setShowForm(true);
  };

  const startEdit = (plan: AdminPricingPlan) => {
    setEditingId(plan._id);
    setForm({
      name: plan.name,
      description: plan.description,
      monthlyPrice: plan.monthlyPrice,
      yearlyPrice: plan.yearlyPrice,
      monthlyPeriod: plan.monthlyPeriod || '',
      yearlyPeriod: plan.yearlyPeriod || '',
      billingOptions: plan.billingOptions || 'BOTH',
      featuresText: (plan.features || []).join('\n'),
      enabledFeatures: Array.isArray(plan.enabledFeatures) ? plan.enabledFeatures : [],
      maxActiveJobs:
        plan.limits && typeof plan.limits.maxActiveJobs === 'number'
          ? String(plan.limits.maxActiveJobs)
          : '',
      ctaLabel: plan.ctaLabel,
      ctaHref: plan.ctaHref || '',
      highlighted: Boolean(plan.highlighted),
      isEnabled: plan.isEnabled !== false,
      displayOrder: plan.displayOrder ?? 0,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const features = form.featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        monthlyPrice: form.monthlyPrice.trim(),
        yearlyPrice: form.yearlyPrice.trim(),
        monthlyPeriod: form.monthlyPeriod.trim() || undefined,
        yearlyPeriod: form.yearlyPeriod.trim() || undefined,
        billingOptions: form.billingOptions,
        features,
        enabledFeatures: form.enabledFeatures,
        limits: {
          maxActiveJobs:
            form.maxActiveJobs.trim() === ''
              ? null
              : Math.max(0, Number.parseInt(form.maxActiveJobs, 10) || 0),
        },
        ctaLabel: form.ctaLabel.trim() || 'Buy Now',
        ctaHref: form.ctaHref.trim(),
        highlighted: form.highlighted,
        isEnabled: form.isEnabled,
        displayOrder: Number(form.displayOrder) || 0,
      };
      const res = editingId
        ? await apiClient(`/cms-admin/pricing-plans/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiClient('/cms-admin/pricing-plans', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      if (res.success) {
        showToast('success', editingId ? 'Pricing plan updated.' : 'Pricing plan created.');
        setShowForm(false);
        setEditingId(null);
        await loadPlans();
      } else {
        showToast('error', res.error?.message || 'Failed to save pricing plan.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePatch = async (id: string, patch: Partial<AdminPricingPlan>, successMsg: string) => {
    const res = await apiClient(`/cms-admin/pricing-plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.success) {
      showToast('success', successMsg);
      await loadPlans();
    } else {
      showToast('error', res.error?.message || 'Update failed.');
    }
  };

  const handleDelete = async (plan: AdminPricingPlan) => {
    if (!window.confirm(`Delete pricing plan "${plan.name}"? Historical payment records will remain untouched.`)) {
      return;
    }
    const res = await apiClient(`/cms-admin/pricing-plans/${plan._id}`, { method: 'DELETE' });
    if (res.success) {
      showToast('success', `Deleted "${plan.name}".`);
      await loadPlans();
    } else {
      showToast('error', res.error?.message || 'Delete failed.');
    }
  };

  return (
    <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Subscription Pricing Plans</h2>
          <p className="text-xs text-[var(--lp-muted)]">
            Changes update the public Provider Pricing page without affecting historical transactions.
          </p>
        </div>
        <Button variant="primary" onClick={startCreate}>
          <Plus className="w-3.5 h-3.5" /> Add Pricing Plan
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 space-y-4">
          <h3 className="text-sm font-bold text-[var(--lp-inverse)]">
            {editingId ? 'Edit Pricing Plan' : 'New Pricing Plan'}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="lp-label">Plan Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">Monthly Price *</label>
              <input
                required
                value={form.monthlyPrice}
                onChange={(e) => setForm((p) => ({ ...p, monthlyPrice: e.target.value }))}
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">Yearly Price *</label>
              <input
                required
                value={form.yearlyPrice}
                onChange={(e) => setForm((p) => ({ ...p, yearlyPrice: e.target.value }))}
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">Monthly Period</label>
              <input
                value={form.monthlyPeriod}
                onChange={(e) => setForm((p) => ({ ...p, monthlyPeriod: e.target.value }))}
                placeholder="/month"
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">Yearly Period</label>
              <input
                value={form.yearlyPeriod}
                onChange={(e) => setForm((p) => ({ ...p, yearlyPeriod: e.target.value }))}
                placeholder="/year"
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">Billing Options</label>
              <select
                value={form.billingOptions}
                onChange={(e) =>
                  setForm((p) => ({ ...p, billingOptions: e.target.value as AdminPricingPlan['billingOptions'] }))
                }
                className="lp-input"
              >
                <option value="BOTH">Monthly &amp; Yearly</option>
                <option value="MONTHLY_ONLY">Monthly Only</option>
                <option value="YEARLY_ONLY">Yearly Only</option>
                <option value="CUSTOM">Custom</option>
              </select>
            </div>
            <div>
              <label className="lp-label">CTA Button Label</label>
              <input
                required
                value={form.ctaLabel}
                onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">CTA Link (optional)</label>
              <input
                value={form.ctaHref}
                onChange={(e) => setForm((p) => ({ ...p, ctaHref: e.target.value }))}
                placeholder="/auth/signup?role=PROVIDER"
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">Display Order</label>
              <input
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => setForm((p) => ({ ...p, displayOrder: Number(e.target.value) }))}
                className="lp-input"
              />
            </div>
            <div>
              <label className="lp-label">Active Job Posting Limit (blank = Unlimited)</label>
              <input
                type="number"
                min={0}
                value={form.maxActiveJobs}
                onChange={(e) => setForm((p) => ({ ...p, maxActiveJobs: e.target.value }))}
                placeholder="e.g. 1, 3, 10 or blank"
                className="lp-input"
              />
            </div>
          </div>
          <div>
            <label className="lp-label">Plan Description *</label>
            <input
              required
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="lp-input"
            />
          </div>
          <div>
            <label className="lp-label">Features (one per line)</label>
            <textarea
              rows={4}
              value={form.featuresText}
              onChange={(e) => setForm((p) => ({ ...p, featuresText: e.target.value }))}
              className="lp-input"
            />
          </div>
          {catalog.length > 0 && (
            <div className="space-y-2">
              <label className="lp-label">
                Enabled Backend Feature Entitlements ({form.enabledFeatures.length} selected)
              </label>
              <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--lp-border)] p-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {catalog.map((feat) => {
                  const checked = form.enabledFeatures.includes(feat.key);
                  return (
                    <label
                      key={feat.key}
                      className="flex items-start gap-2 cursor-pointer rounded-lg p-1.5 hover:bg-[var(--lp-surface)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            enabledFeatures: e.target.checked
                              ? Array.from(new Set([...prev.enabledFeatures, feat.key]))
                              : prev.enabledFeatures.filter((k) => k !== feat.key),
                          }));
                        }}
                      />
                      <span>
                        <span className="font-semibold text-[var(--lp-inverse)] block">
                          {feat.label}
                        </span>
                        <span className="text-[10px] text-[var(--lp-muted)]">
                          {feat.category} · {feat.minimumPlan.toUpperCase()}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isEnabled}
                onChange={(e) => setForm((p) => ({ ...p, isEnabled: e.target.checked }))}
              />
              <span>Enabled on public pricing page</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.highlighted}
                onChange={(e) => setForm((p) => ({ ...p, highlighted: e.target.checked }))}
              />
              <span>Mark as Popular / Recommended</span>
            </label>
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Plan'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-[var(--lp-muted)]">Loading pricing plans...</p>
      ) : plans.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)]">No pricing plans configured.</p>
      ) : (
        <div className="space-y-3">
          {plans.map((plan) => (
            <div
              key={plan._id}
              className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[var(--lp-muted)]">#{plan.displayOrder}</span>
                  <span className="text-sm font-bold text-[var(--lp-inverse)]">{plan.name}</span>
                  <StatusBadge tone={plan.isEnabled ? 'accent' : 'neutral'}>
                    {plan.isEnabled ? 'Enabled' : 'Disabled'}
                  </StatusBadge>
                  {plan.highlighted && <StatusBadge tone="highlight">Popular</StatusBadge>}
                </div>
                <p className="text-[var(--lp-muted)]">
                  Monthly: <strong>{plan.monthlyPrice}</strong> · Yearly: <strong>{plan.yearlyPrice}</strong> ·{' '}
                  {plan.features.length} features · {plan.description}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="compact"
                  onClick={() => handlePatch(plan._id, { displayOrder: Math.max(0, plan.displayOrder - 1) }, 'Order updated.')}
                  aria-label={`Move ${plan.name} up`}
                >
                  <ArrowUp className="w-3 h-3" />
                </Button>
                <Button
                  variant="compact"
                  onClick={() => handlePatch(plan._id, { displayOrder: plan.displayOrder + 1 }, 'Order updated.')}
                  aria-label={`Move ${plan.name} down`}
                >
                  <ArrowDown className="w-3 h-3" />
                </Button>
                <Button variant="compact" onClick={() => startEdit(plan)}>
                  Edit
                </Button>
                <Button
                  variant="compact"
                  onClick={() => handlePatch(plan._id, { isEnabled: !plan.isEnabled }, plan.isEnabled ? 'Plan disabled.' : 'Plan enabled.')}
                >
                  {plan.isEnabled ? 'Disable' : 'Enable'}
                </Button>
                <Button
                  variant="compact"
                  onClick={() => handlePatch(plan._id, { highlighted: !plan.highlighted }, 'Popular badge updated.')}
                >
                  {plan.highlighted ? 'Unmark Popular' : 'Mark Popular'}
                </Button>
                <Button variant="compact" onClick={() => handleDelete(plan)}>
                  <Trash2 className="w-3 h-3" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
