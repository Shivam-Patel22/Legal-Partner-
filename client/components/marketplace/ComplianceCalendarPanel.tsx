'use client';

import { useState, useEffect, useCallback } from 'react';
import { Calendar, CheckCircle2, ExternalLink, Bell } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface ComplianceProfile {
  companyName: string;
  entityType: 'PRIVATE_LIMITED' | 'LLP' | 'OPC' | 'PARTNERSHIP' | 'PROPRIETORSHIP';
  industry: string;
  state: string;
  gstRegistered: boolean;
  employeeCountBand: '1-10' | '11-50' | '51-200' | '200+';
  emailRemindersEnabled: boolean;
}

interface ComplianceEventItem {
  _id: string;
  title: string;
  category: string;
  sourceTitle: string;
  sourceUrl: string;
  dueDate: string;
  status: 'UPCOMING' | 'DUE_SOON' | 'OVERDUE' | 'COMPLETED' | 'DISMISSED';
  notes?: string;
}

export function ComplianceCalendarPanel() {
  const [companyName, setCompanyName] = useState('');
  const [entityType, setEntityType] = useState<ComplianceProfile['entityType']>('PRIVATE_LIMITED');
  const [industry, setIndustry] = useState('Technology');
  const [stateName, setStateName] = useState('Maharashtra');
  const [gstRegistered, setGstRegistered] = useState(true);
  const [employeeCountBand, setEmployeeCountBand] = useState<ComplianceProfile['employeeCountBand']>('1-10');
  const [emailRemindersEnabled, setEmailRemindersEnabled] = useState(true);
  const [events, setEvents] = useState<ComplianceEventItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadCompliance = useCallback(async () => {
    const [profRes, evRes] = await Promise.all([
      apiClient<ComplianceProfile | null>('/business-compliance/profile'),
      apiClient<ComplianceEventItem[]>('/business-compliance/events'),
    ]);
    if (profRes.success && profRes.data) {
      setCompanyName(profRes.data.companyName);
      setEntityType(profRes.data.entityType);
      setIndustry(profRes.data.industry);
      setStateName(profRes.data.state);
      setGstRegistered(profRes.data.gstRegistered);
      setEmployeeCountBand(profRes.data.employeeCountBand);
      setEmailRemindersEnabled(profRes.data.emailRemindersEnabled);
    }
    if (evRes.success && Array.isArray(evRes.data)) {
      setEvents(evRes.data);
    }
  }, []);

  useEffect(() => {
    loadCompliance();
  }, [loadCompliance]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    const res = await apiClient<{ eventsGenerated: number }>('/business-compliance/profile', {
      method: 'PUT',
      body: JSON.stringify({
        companyName: companyName.trim(),
        entityType,
        industry: industry.trim(),
        state: stateName.trim(),
        gstRegistered,
        employeeCountBand,
        emailRemindersEnabled,
      }),
    });
    setSaving(false);
    if (res.success) {
      setFeedback(`Compliance profile saved (${res.data?.eventsGenerated ?? 0} new deadline(s) added).`);
      await loadCompliance();
    } else {
      setFeedback(res.error?.message || 'Unable to save compliance profile.');
    }
  };

  const handleToggleEvent = async (ev: ComplianceEventItem) => {
    const nextStatus = ev.status === 'COMPLETED' ? 'UPCOMING' : 'COMPLETED';
    const res = await apiClient(`/business-compliance/events/${ev._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.success) {
      await loadCompliance();
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-5 h-5 text-[#4F9692]" />
          <h3 className="text-base font-bold">Business Compliance Profile</h3>
        </div>
        <p className="text-xs text-[var(--lp-muted)] mb-4">
          Configure your entity details to generate verified statutory & tax filing deadlines with automated Brevo email reminders.
        </p>
        {feedback && (
          <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {feedback}
          </div>
        )}
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Registered Business Name"
            className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
          />
          <select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value as ComplianceProfile['entityType'])}
            className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-sm"
          >
            <option value="PRIVATE_LIMITED">Private Limited</option>
            <option value="LLP">LLP</option>
            <option value="OPC">One Person Company (OPC)</option>
            <option value="PARTNERSHIP">Partnership Firm</option>
            <option value="PROPRIETORSHIP">Sole Proprietorship</option>
          </select>
          <input
            required
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            placeholder="State (e.g., Maharashtra)"
            className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
          />
          <input
            required
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="Industry"
            className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
          />
          <select
            value={employeeCountBand}
            onChange={(e) => setEmployeeCountBand(e.target.value as ComplianceProfile['employeeCountBand'])}
            className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-sm"
          >
            <option value="1-10">1-10 Employees</option>
            <option value="11-50">11-50 Employees</option>
            <option value="51-200">51-200 Employees</option>
            <option value="200+">200+ Employees</option>
          </select>
          <div className="flex items-center gap-4 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={gstRegistered}
                onChange={(e) => setGstRegistered(e.target.checked)}
              />
              GST Registered
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={emailRemindersEnabled}
                onChange={(e) => setEmailRemindersEnabled(e.target.checked)}
              />
              <Bell className="w-3.5 h-3.5" /> Email Reminders
            </label>
          </div>
          <div className="md:col-span-3 flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save & Sync Calendar'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="text-base font-bold">Upcoming & Statutory Deadlines ({events.length})</h3>
        {events.length === 0 ? (
          <p className="text-sm text-[var(--lp-muted)]">
            No compliance events yet. Save your Business Compliance Profile above to generate applicable deadlines.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--lp-border)] text-xs uppercase text-[var(--lp-muted)]">
                  <th className="py-2 pr-3">Obligation</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Due Date</th>
                  <th className="py-2 pr-3">Official Source</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev._id} className="border-b border-[var(--lp-border)]/60">
                    <td className="py-2.5 pr-3 font-medium">{ev.title}</td>
                    <td className="py-2.5 pr-3 text-xs text-[var(--lp-muted)]">{ev.category}</td>
                    <td className="py-2.5 pr-3 font-mono text-xs">
                      {new Date(ev.dueDate).toISOString().slice(0, 10)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <a
                        href={ev.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#4F9692] hover:underline"
                      >
                        {ev.sourceTitle} <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge tone={ev.status === 'COMPLETED' ? 'accent' : ev.status === 'OVERDUE' ? 'highlight' : 'neutral'}>
                        {ev.status}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5 text-right">
                      <Button variant="outline" onClick={() => handleToggleEvent(ev)}>
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        {ev.status === 'COMPLETED' ? 'Reopen' : 'Mark Completed'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
