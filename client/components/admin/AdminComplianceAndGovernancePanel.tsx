'use client';

import { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, CalendarCheck, Send } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface RegulatoryGate {
  featureKey: string;
  title: string;
  ruleReference: string;
  description: string;
  isEnabled: boolean;
  reviewingAuthority: string;
  approvalDate?: string | null;
  referenceDocument?: string;
}

interface AdminRule {
  _id: string;
  ruleCode: string;
  title: string;
  category: string;
  frequency: string;
  dueDay: number;
  sourceTitle: string;
  sourceUrl: string;
  verificationStatus: 'DRAFT' | 'APPROVED' | 'ARCHIVED';
}

export function AdminComplianceAndGovernancePanel() {
  const [gates, setGates] = useState<RegulatoryGate[]>([]);
  const [rules, setRules] = useState<AdminRule[]>([]);
  const [authorityByKey, setAuthorityByKey] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');

  // New Compliance Rule Form
  const [ruleCode, setRuleCode] = useState('');
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleCategory, setRuleCategory] = useState('TAX_GST');
  const [ruleFreq, setRuleFreq] = useState('MONTHLY');
  const [ruleDueDay, setRuleDueDay] = useState('20');
  const [ruleSourceTitle, setRuleSourceTitle] = useState('');
  const [ruleSourceUrl, setRuleSourceUrl] = useState('');

  const loadData = useCallback(async () => {
    const [gRes, rRes] = await Promise.all([
      apiClient<RegulatoryGate[]>('/engagements/regulatory-approvals'),
      apiClient<AdminRule[]>('/business-compliance/admin/rules'),
    ]);
    if (gRes.success && Array.isArray(gRes.data)) setGates(gRes.data);
    if (rRes.success && Array.isArray(rRes.data)) setRules(rRes.data);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleGate = async (gate: RegulatoryGate) => {
    setFeedback('');
    const nextEnabled = !gate.isEnabled;
    const reviewingAuthority = authorityByKey[gate.featureKey] || gate.reviewingAuthority;
    const res = await apiClient(`/engagements/regulatory-approvals/${gate.featureKey}`, {
      method: 'PATCH',
      body: JSON.stringify({
        isEnabled: nextEnabled,
        reviewingAuthority: nextEnabled ? reviewingAuthority : gate.reviewingAuthority || 'Admin Revocation',
      }),
    });
    if (res.success) {
      setFeedback(`Updated ${gate.title}.`);
      await loadData();
    } else {
      setFeedback(res.error?.message || 'Update failed.');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const res = await apiClient('/business-compliance/admin/rules', {
      method: 'POST',
      body: JSON.stringify({
        ruleCode: ruleCode.trim(),
        title: ruleTitle.trim(),
        category: ruleCategory,
        applicableEntityTypes: ['PRIVATE_LIMITED', 'LLP', 'OPC'],
        frequency: ruleFreq,
        dueDay: Number(ruleDueDay) || 20,
        sourceTitle: ruleSourceTitle.trim(),
        sourceUrl: ruleSourceUrl.trim(),
        verificationStatus: 'APPROVED',
      }),
    });
    if (res.success) {
      setRuleCode('');
      setRuleTitle('');
      setRuleSourceTitle('');
      setRuleSourceUrl('');
      setFeedback('Compliance rule created and approved.');
      await loadData();
    } else {
      setFeedback(res.error?.message || 'Unable to create rule.');
    }
  };

  const handleRuleStatus = async (ruleId: string, verificationStatus: 'APPROVED' | 'ARCHIVED') => {
    const res = await apiClient(`/business-compliance/admin/rules/${ruleId}`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    });
    if (res.success) await loadData();
  };

  const handleRunReminders = async () => {
    const res = await apiClient<{ scanned: number; remindersDispatched: number }>(
      '/business-compliance/cron/send-reminders',
      { method: 'POST' }
    );
    if (res.success && res.data) {
      setFeedback(
        `Scanned ${res.data.scanned} upcoming events; dispatched ${res.data.remindersDispatched} reminder(s).`
      );
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#4F9692]" />
          <h3 className="text-base font-bold">Bar Council of India Rule 36 — Regulatory Approval Gates</h3>
        </div>
        <p className="text-xs text-[var(--lp-muted)]">
          Advocate bidding, commissions, lead selling, and automated allocation remain disabled by default until explicit written legal/compliance approval is recorded.
        </p>
        <div className="space-y-3">
          {gates.map((g) => (
            <div key={g.featureKey} className="p-3.5 rounded-xl border border-[var(--lp-border)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{g.title}</p>
                  <p className="text-xs text-[var(--lp-muted)]">{g.ruleReference} — {g.description}</p>
                </div>
                <StatusBadge tone={g.isEnabled ? 'accent' : 'neutral'}>
                  {g.isEnabled ? 'APPROVED' : 'DISABLED'}
                </StatusBadge>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  value={authorityByKey[g.featureKey] ?? g.reviewingAuthority ?? ''}
                  onChange={(e) =>
                    setAuthorityByKey((prev) => ({ ...prev, [g.featureKey]: e.target.value }))
                  }
                  placeholder="Reviewing legal/compliance authority (required to enable)"
                  className="flex-1 min-w-[240px] px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
                />
                <Button variant="outline" onClick={() => handleToggleGate(g)}>
                  {g.isEnabled ? 'Disable Feature' : 'Record Approval & Enable'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[#4F9692]" />
            <h3 className="text-base font-bold">Business Compliance Calendar Rules</h3>
          </div>
          <Button variant="outline" onClick={handleRunReminders}>
            <Send className="w-3.5 h-3.5 mr-1" /> Dispatch Due Reminders Now
          </Button>
        </div>

        <form onSubmit={handleCreateRule} className="grid grid-cols-1 md:grid-cols-3 gap-2.5 border-b border-[var(--lp-border)] pb-4">
          <input
            required
            value={ruleCode}
            onChange={(e) => setRuleCode(e.target.value)}
            placeholder="Rule Code (e.g., GSTR-3B)"
            className="px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
          />
          <input
            required
            value={ruleTitle}
            onChange={(e) => setRuleTitle(e.target.value)}
            placeholder="Rule Title"
            className="px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
          />
          <select
            value={ruleCategory}
            onChange={(e) => setRuleCategory(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-xs"
          >
            <option value="TAX_GST">Tax / GST</option>
            <option value="ROC_MCA">ROC / MCA</option>
            <option value="LABOUR">Labour</option>
            <option value="STATUTORY">Statutory</option>
          </select>
          <select
            value={ruleFreq}
            onChange={(e) => setRuleFreq(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-xs"
          >
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
            <option value="ANNUAL">Annual</option>
          </select>
          <input
            type="number"
            min={1}
            max={31}
            value={ruleDueDay}
            onChange={(e) => setRuleDueDay(e.target.value)}
            placeholder="Due Day (1-31)"
            className="px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
          />
          <input
            required
            value={ruleSourceTitle}
            onChange={(e) => setRuleSourceTitle(e.target.value)}
            placeholder="Official Source Title"
            className="px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
          />
          <input
            required
            type="url"
            value={ruleSourceUrl}
            onChange={(e) => setRuleSourceUrl(e.target.value)}
            placeholder="Official Source URL (https://...)"
            className="md:col-span-2 px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
          />
          <Button type="submit">Add & Approve Rule</Button>
        </form>

        <div className="space-y-2">
          {rules.map((r) => (
            <div key={r._id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-[var(--lp-border)] text-xs">
              <div>
                <span className="font-mono font-bold mr-2">{r.ruleCode}</span>
                <span className="font-semibold">{r.title}</span>
                <span className="text-[var(--lp-muted)] ml-2">
                  ({r.frequency} · Day {r.dueDay} · {r.sourceTitle})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={r.verificationStatus === 'APPROVED' ? 'accent' : 'neutral'}>
                  {r.verificationStatus}
                </StatusBadge>
                {r.verificationStatus !== 'APPROVED' && (
                  <Button onClick={() => handleRuleStatus(r._id, 'APPROVED')}>
                    Approve
                  </Button>
                )}
                {r.verificationStatus !== 'ARCHIVED' && (
                  <Button variant="outline" onClick={() => handleRuleStatus(r._id, 'ARCHIVED')}>
                    Archive
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
