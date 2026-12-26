'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Video, Calendar, Plus, Users } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface ConsultationSessionItem {
  _id: string;
  sessionCode: string;
  topic: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  companyId?: { name: string };
  customerId?: { fullName: string };
  providerUserId?: { fullName: string };
}

interface WorkshopRegItem {
  _id: string;
  status: string;
  workshopId?: {
    _id: string;
    title: string;
    scheduledAt: string;
    organizerName: string;
    status: string;
  };
}

interface OrganizerWorkshop {
  _id: string;
  workshopCode: string;
  title: string;
  scheduledAt: string;
  registeredCount: number;
  maxCapacity: number;
  status: string;
}

export function ConsultationAndWorkshopHubPanel({
  role,
}: {
  role: 'CUSTOMER' | 'PROVIDER';
}) {
  const [sessions, setSessions] = useState<ConsultationSessionItem[]>([]);
  const [myRegs, setMyRegs] = useState<WorkshopRegItem[]>([]);
  const [myWorkshops, setMyWorkshops] = useState<OrganizerWorkshop[]>([]);
  const [providers, setProviders] = useState<Array<{ _id: string; name: string }>>([]);

  // Customer book virtual consultation form
  const [showBook, setShowBook] = useState(false);
  const [companyId, setCompanyId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [topic, setTopic] = useState('');

  // Provider propose workshop form
  const [showPropose, setShowPropose] = useState(false);
  const [wTitle, setWTitle] = useState('');
  const [wTopic, setWTopic] = useState('');
  const [wCategory, setWCategory] = useState('STARTUP_LAW');
  const [wDate, setWDate] = useState('');
  const [wDesc, setWDesc] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    const [sRes, rRes] = await Promise.all([
      apiClient<ConsultationSessionItem[]>('/consultations/sessions'),
      apiClient<WorkshopRegItem[]>('/workshops/my/registrations'),
    ]);
    if (sRes.success && Array.isArray(sRes.data)) setSessions(sRes.data);
    if (rRes.success && Array.isArray(rRes.data)) setMyRegs(rRes.data);

    if (role === 'CUSTOMER') {
      const cRes = await apiClient<Array<{ _id: string; name: string }>>('/companies?limit=50');
      if (cRes.success && Array.isArray(cRes.data)) setProviders(cRes.data);
    } else {
      const oRes = await apiClient<OrganizerWorkshop[]>('/workshops/organizer/my');
      if (oRes.success && Array.isArray(oRes.data)) setMyWorkshops(oRes.data);
    }
  }, [role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBookConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await apiClient('/consultations/sessions', {
      method: 'POST',
      body: JSON.stringify({
        companyId,
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMinutes: 30,
        topic: topic.trim(),
      }),
    });
    if (res.success) {
      setShowBook(false);
      setTopic('');
      setFeedback('Virtual consultation scheduled! You can join from the session card below.');
      await loadAll();
    } else {
      setError(res.error?.message || 'Unable to book consultation.');
    }
  };

  const handleProposeWorkshop = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await apiClient('/workshops', {
      method: 'POST',
      body: JSON.stringify({
        title: wTitle.trim(),
        topic: wTopic.trim(),
        category: wCategory,
        description: wDesc.trim(),
        scheduledAt: new Date(wDate).toISOString(),
        durationMinutes: 60,
        maxCapacity: 50,
        submitForApproval: true,
      }),
    });
    if (res.success) {
      setShowPropose(false);
      setWTitle('');
      setWTopic('');
      setWDesc('');
      setFeedback('Workshop proposal submitted for Admin approval.');
      await loadAll();
    } else {
      setError(res.error?.message || 'Unable to submit workshop proposal.');
    }
  };

  return (
    <div className="space-y-6">
      {feedback && <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-emerald-800">{feedback}</div>}
      {error && <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800">{error}</div>}

      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Video className="w-4 h-4 text-[#4F9692]" /> Virtual Consultation Studio ({sessions.length})
          </h3>
          {role === 'CUSTOMER' && (
            <Button variant="primary" onClick={() => setShowBook((p) => !p)} icon={<Plus className="w-3.5 h-3.5" />}>
              Book Virtual Consultation
            </Button>
          )}
        </div>

        {role === 'CUSTOMER' && showBook && (
          <form onSubmit={handleBookConsultation} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-xl border border-[var(--lp-border)]">
            <select required value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="lp-input text-xs">
              <option value="">Select Verified Provider...</option>
              {providers.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
            <input
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="lp-input text-xs"
            />
            <input
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Consultation topic..."
              className="lp-input text-xs"
            />
            <div className="md:col-span-3 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowBook(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Confirm Booking</Button>
            </div>
          </form>
        )}

        {sessions.length === 0 ? (
          <p className="text-xs text-[var(--lp-muted)]">No virtual consultation sessions yet.</p>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((s) => (
              <div key={s._id} className="p-3.5 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono text-[#4F9692] mr-2">{s.sessionCode}</span>
                  <span className="font-bold">{s.topic}</span>
                  <p className="text-[var(--lp-muted)] mt-0.5">
                    {new Date(s.scheduledAt).toLocaleString()} · {s.companyId?.name || s.providerUserId?.fullName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={s.status === 'LIVE' ? 'accent' : 'neutral'}>{s.status}</StatusBadge>
                  <Link href={`/consultations/${s._id}`}>
                    <Button variant="primary">Open Studio</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Users className="w-4 h-4 text-[#4F9692]" /> Legal Clinics & Workshops
          </h3>
          <div className="flex gap-2">
            <Link href="/workshops">
              <Button variant="outline">Browse All Clinics</Button>
            </Link>
            {role === 'PROVIDER' && (
              <Button variant="primary" onClick={() => setShowPropose((p) => !p)} icon={<Plus className="w-3.5 h-3.5" />}>
                Propose Workshop
              </Button>
            )}
          </div>
        </div>

        {role === 'PROVIDER' && showPropose && (
          <form onSubmit={handleProposeWorkshop} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl border border-[var(--lp-border)] text-xs">
            <input required value={wTitle} onChange={(e) => setWTitle(e.target.value)} placeholder="Workshop title" className="lp-input" />
            <input required value={wTopic} onChange={(e) => setWTopic(e.target.value)} placeholder="Topic" className="lp-input" />
            <select value={wCategory} onChange={(e) => setWCategory(e.target.value)} className="lp-input">
              <option value="STARTUP_LAW">Startup & Business Legal</option>
              <option value="GST_TAXATION">GST & Taxation</option>
              <option value="INTELLECTUAL_PROPERTY">Intellectual Property</option>
              <option value="EMPLOYMENT_LABOUR">Employment & Labour</option>
              <option value="CONTRACTS">Contracts & Agreements</option>
              <option value="DATA_PROTECTION">Data Protection & Privacy</option>
              <option value="CORPORATE_COMPLIANCE">Corporate Compliance</option>
            </select>
            <input type="datetime-local" required value={wDate} onChange={(e) => setWDate(e.target.value)} className="lp-input" />
            <textarea required rows={2} value={wDesc} onChange={(e) => setWDesc(e.target.value)} placeholder="Educational description & objectives..." className="md:col-span-2 lp-input" />
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowPropose(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Submit for Admin Approval</Button>
            </div>
          </form>
        )}

        {role === 'CUSTOMER' ? (
          myRegs.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">You have not registered for any workshops yet.</p>
          ) : (
            <div className="space-y-2">
              {myRegs.map((r) => (
                <div key={r._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold">{r.workshopId?.title || 'Workshop'}</p>
                    <p className="text-[var(--lp-muted)]">
                      {r.workshopId?.scheduledAt ? new Date(r.workshopId.scheduledAt).toLocaleString() : ''} · {r.workshopId?.organizerName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="accent">{r.status}</StatusBadge>
                    {r.workshopId?._id && (
                      <Link href={`/workshops/${r.workshopId._id}`}>
                        <Button variant="compact">Open Room</Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : myWorkshops.length === 0 ? (
          <p className="text-xs text-[var(--lp-muted)]">No workshop proposals submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {myWorkshops.map((w) => (
              <div key={w._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-[#4F9692] mr-2">{w.workshopCode}</span>
                  <span className="font-bold">{w.title}</span>
                  <p className="text-[var(--lp-muted)]">
                    <Calendar className="w-3 h-3 inline mr-1" />
                    {new Date(w.scheduledAt).toLocaleString()} · {w.registeredCount}/{w.maxCapacity} registered
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={w.status === 'PUBLISHED' ? 'accent' : 'neutral'}>{w.status}</StatusBadge>
                  <Link href={`/workshops/${w._id}`}>
                    <Button variant="compact">Manage Room</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
