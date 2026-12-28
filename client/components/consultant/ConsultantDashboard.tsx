'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface WeeklySlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  enabled: boolean;
}

interface ConsultantProfile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  expertise: string[];
  yearsOfExperience: number;
  bio: string;
  hourlyRate: number;
  currency: string;
  status: string;
  weeklyAvailability: WeeklySlot[];
  blockedDates: string[];
}

interface ConsultantBooking {
  _id: string;
  bookingCode: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  startAt: string;
  workDetails: string;
  totalAmount: number;
  commissionAmount: number;
  consultantAmount: number;
  currency: string;
  status: 'held' | 'confirmed' | 'completed' | 'cancelled' | 'refunded' | 'expired';
  meetingLink?: string;
  payoutStatus: 'pending' | 'paid';
  razorpayPaymentId?: string;
  customerId?: { fullName?: string; email?: string; phone?: string };
}

interface EarningsData {
  currency: string;
  commissionRate: number;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  paidOutAmount: number;
  pendingPayoutAmount: number;
  bookings: ConsultantBooking[];
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function bookingTone(status: ConsultantBooking['status']): 'accent' | 'highlight' | 'neutral' {
  if (status === 'confirmed' || status === 'completed') return 'accent';
  if (status === 'held') return 'neutral';
  return 'highlight';
}

export function ConsultantDashboard({
  user,
  onLogout,
}: {
  user: { id: string; email: string; role: string; fullName: string };
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<'bookings' | 'profile' | 'earnings'>('bookings');
  const [profile, setProfile] = useState<ConsultantProfile | null>(null);
  const [bookings, setBookings] = useState<ConsultantBooking[]>([]);
  const [earnings, setEarnings] = useState<EarningsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Editable profile state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [expertiseText, setExpertiseText] = useState('');
  const [yearsExp, setYearsExp] = useState('0');
  const [hourlyRate, setHourlyRate] = useState('1000');
  const [bio, setBio] = useState('');
  const [weeklyAvailability, setWeeklyAvailability] = useState<WeeklySlot[]>([]);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  // Meeting link editor per booking
  const [meetingInputs, setMeetingInputs] = useState<Record<string, string>>({});

  const notify = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [profRes, bookRes, earnRes] = await Promise.all([
        apiClient<ConsultantProfile>('/consultants/me/profile'),
        apiClient<ConsultantBooking[]>('/consultants/me/bookings'),
        apiClient<EarningsData>('/consultants/me/earnings'),
      ]);

      if (profRes.success && profRes.data) {
        const p = profRes.data;
        setProfile(p);
        setName(p.name);
        setPhone(p.phone);
        setExpertiseText(p.expertise.join(', '));
        setYearsExp(String(p.yearsOfExperience));
        setHourlyRate(String(p.hourlyRate));
        setBio(p.bio);
        setWeeklyAvailability(p.weeklyAvailability || []);
        setBlockedDates(p.blockedDates || []);
      }
      if (bookRes.success && Array.isArray(bookRes.data)) {
        setBookings(bookRes.data);
        const linkMap: Record<string, string> = {};
        for (const b of bookRes.data) {
          if (b.meetingLink) linkMap[b._id] = b.meetingLink;
        }
        setMeetingInputs(linkMap);
      }
      if (earnRes.success && earnRes.data) {
        setEarnings(earnRes.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const expertise = expertiseText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiClient<ConsultantProfile>('/consultants/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          expertise,
          yearsOfExperience: Number(yearsExp),
          hourlyRate: Number(hourlyRate),
          bio: bio.trim(),
          weeklyAvailability,
          blockedDates,
        }),
      });
      if (!res.success) {
        notify('error', res.error?.message || 'Failed to save profile & availability.');
        return;
      }
      if (res.data) setProfile(res.data);
      notify('success', 'Profile, hourly rate, and availability updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMeetingLink = async (bookingId: string) => {
    const meetingLink = (meetingInputs[bookingId] || '').trim();
    if (!meetingLink) {
      notify('error', 'Please enter a valid meeting URL.');
      return;
    }
    const res = await apiClient(`/consultants/me/bookings/${bookingId}/meeting-link`, {
      method: 'PATCH',
      body: JSON.stringify({ meetingLink }),
    });
    if (!res.success) {
      notify('error', res.error?.message || 'Failed to update meeting link.');
      return;
    }
    notify('success', 'Meeting link saved and shared with the client.');
    void loadAll();
  };

  const handleCompleteBooking = async (bookingId: string) => {
    const res = await apiClient(`/consultants/me/bookings/${bookingId}/complete`, {
      method: 'PATCH',
    });
    if (!res.success) {
      notify('error', res.error?.message || 'Unable to mark booking completed.');
      return;
    }
    notify('success', 'Consultation marked as completed.');
    void loadAll();
  };

  const handleCancelBooking = async (bookingId: string) => {
    const res = await apiClient(`/consultants/me/bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Cancelled by consultant' }),
    });
    if (!res.success) {
      notify('error', res.error?.message || 'Unable to cancel booking.');
      return;
    }
    notify('success', 'Booking cancelled and full refund initiated for the client.');
    void loadAll();
  };

  const nowMs = Date.now();
  const upcomingBookings = bookings.filter(
    (b) => ['held', 'confirmed'].includes(b.status) && new Date(b.startAt).getTime() >= nowMs - 3600_000
  );
  const pastBookings = bookings.filter((b) => !upcomingBookings.includes(b));

  return (
    <div className="lp-app-shell min-h-screen">
      <header className="border-b border-[var(--lp-border)] bg-[var(--lp-surface)] px-4 sm:px-8 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/brand/my-legal-team-logo-1.png"
              alt="My Legal Team"
              className="w-[140px] h-auto object-contain"
            />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--lp-muted)] border-l border-[var(--lp-border)] pl-3">
              Consultant Portal
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--lp-muted)] hidden sm:inline">{user.email}</span>
            <ThemeToggle />
            <Button variant="outline" onClick={() => void loadAll()} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button variant="outline" onClick={onLogout}>
              <LogOut className="w-3.5 h-3.5 mr-1" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">
              {profile?.name || user.fullName}
            </h1>
            <p className="text-xs text-[var(--lp-muted)]">
              {profile ? `${profile.currency} ${profile.hourlyRate.toLocaleString()}/hr · Approved Consultant` : 'Loading...'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant={tab === 'bookings' ? 'primary' : 'outline'} onClick={() => setTab('bookings')}>
              <Calendar className="w-3.5 h-3.5 mr-1.5" /> Bookings ({bookings.length})
            </Button>
            <Button variant={tab === 'profile' ? 'primary' : 'outline'} onClick={() => setTab('profile')}>
              <User className="w-3.5 h-3.5 mr-1.5" /> Profile &amp; Availability
            </Button>
            <Button variant={tab === 'earnings' ? 'primary' : 'outline'} onClick={() => setTab('earnings')}>
              <DollarSign className="w-3.5 h-3.5 mr-1.5" /> Earnings
            </Button>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-semibold ${
              feedback.type === 'success'
                ? 'border-[var(--lp-accent)] bg-[var(--lp-surface)] text-[var(--lp-inverse)]'
                : 'border-red-300 bg-red-50 text-red-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {tab === 'bookings' && (
          <div className="space-y-6">
            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
                Upcoming Consultations ({upcomingBookings.length})
              </h2>
              {upcomingBookings.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)]">No upcoming consultations scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingBookings.map((b) => (
                    <div key={b._id} className="p-4 rounded-xl border border-[var(--lp-border)] space-y-3 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[var(--lp-inverse)]">{b.bookingCode}</span>
                            <StatusBadge tone={bookingTone(b.status)}>{b.status.toUpperCase()}</StatusBadge>
                          </div>
                          <p className="text-[var(--lp-muted)] mt-0.5">
                            {b.date} at {b.startTime} ({b.durationMinutes} min) &middot; Client:{' '}
                            {b.customerId?.fullName || b.customerId?.email || 'Client'}
                          </p>
                          <p className="text-[var(--lp-text)] mt-1">{b.workDetails}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[var(--lp-inverse)]">
                            {b.currency} {b.totalAmount.toLocaleString()}
                          </p>
                          <p className="text-[11px] text-[var(--lp-muted)]">
                            Net: {b.currency} {b.consultantAmount.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {b.status === 'confirmed' && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--lp-border)]/60">
                          <div className="flex-1 min-w-[220px] flex items-center gap-2">
                            <Link2 className="w-3.5 h-3.5 text-[var(--lp-muted)] shrink-0" />
                            <input
                              type="url"
                              value={meetingInputs[b._id] || ''}
                              onChange={(e) => setMeetingInputs((p) => ({ ...p, [b._id]: e.target.value }))}
                              placeholder="https://meet.google.com/..."
                              className="lp-input !h-8 text-xs w-full"
                            />
                            <Button variant="compact" onClick={() => void handleSaveMeetingLink(b._id)}>
                              Save Link
                            </Button>
                          </div>
                          <Button variant="primary" onClick={() => void handleCompleteBooking(b._id)}>
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark Completed
                          </Button>
                          <Button variant="destructive" onClick={() => void handleCancelBooking(b._id)}>
                            <XCircle className="w-3.5 h-3.5 mr-1" /> Cancel &amp; Refund
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
                Past &amp; Closed Consultations ({pastBookings.length})
              </h2>
              {pastBookings.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)]">No past consultations yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {pastBookings.map((b) => (
                    <div
                      key={b._id}
                      className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[var(--lp-inverse)]">{b.bookingCode}</span>{' '}
                        <span className="text-[var(--lp-muted)]">
                          &middot; {b.date} {b.startTime} ({b.durationMinutes} min) &middot;{' '}
                          {b.customerId?.fullName || 'Client'}
                        </span>
                        {b.meetingLink && (
                          <a
                            href={b.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 ml-2 text-[var(--lp-accent)] hover:underline"
                          >
                            Meeting <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">
                          {b.currency} {b.consultantAmount.toLocaleString()}
                        </span>
                        <StatusBadge tone={bookingTone(b.status)}>{b.status.toUpperCase()}</StatusBadge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Profile &amp; Hourly Rate</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Full Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="lp-input w-full" required />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="lp-input w-full" required />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Expertise (comma-separated)</label>
                  <input
                    value={expertiseText}
                    onChange={(e) => setExpertiseText(e.target.value)}
                    className="lp-input w-full"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Experience (yrs)</label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={yearsExp}
                      onChange={(e) => setYearsExp(e.target.value)}
                      className="lp-input w-full"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Hourly Rate (INR)</label>
                    <input
                      type="number"
                      min={100}
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      className="lp-input w-full"
                      required
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Professional Bio</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="lp-input w-full"
                    required
                  />
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Weekly Availability</h2>
              <div className="space-y-2 text-xs">
                {weeklyAvailability.map((slot, idx) => (
                  <div
                    key={slot.dayOfWeek}
                    className="grid grid-cols-1 sm:grid-cols-[140px_100px_1fr_1fr] items-center gap-2 p-2.5 rounded-xl border border-[var(--lp-border)]"
                  >
                    <span className="font-bold text-[var(--lp-inverse)]">{DAY_NAMES[slot.dayOfWeek]}</span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={slot.enabled}
                        onChange={(e) => {
                          const next = [...weeklyAvailability];
                          next[idx] = { ...slot, enabled: e.target.checked };
                          setWeeklyAvailability(next);
                        }}
                      />
                      <span>{slot.enabled ? 'Available' : 'Off'}</span>
                    </label>
                    <input
                      type="time"
                      disabled={!slot.enabled}
                      value={slot.startTime}
                      onChange={(e) => {
                        const next = [...weeklyAvailability];
                        next[idx] = { ...slot, startTime: e.target.value };
                        setWeeklyAvailability(next);
                      }}
                      className="lp-input !h-8"
                    />
                    <input
                      type="time"
                      disabled={!slot.enabled}
                      value={slot.endTime}
                      onChange={(e) => {
                        const next = [...weeklyAvailability];
                        next[idx] = { ...slot, endTime: e.target.value };
                        setWeeklyAvailability(next);
                      }}
                      className="lp-input !h-8"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[var(--lp-border)] space-y-3 text-xs">
                <h3 className="font-bold text-sm text-[var(--lp-inverse)]">Blocked Dates</h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={newBlockedDate}
                    onChange={(e) => setNewBlockedDate(e.target.value)}
                    className="lp-input !h-9 max-w-[180px]"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!newBlockedDate || blockedDates.includes(newBlockedDate)) return;
                      setBlockedDates((prev) => [...prev, newBlockedDate].sort());
                      setNewBlockedDate('');
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Block Date
                  </Button>
                </div>
                {blockedDates.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {blockedDates.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-border)] bg-[var(--lp-surface)] px-3 py-1"
                      >
                        <Clock className="w-3 h-3 text-[var(--lp-muted)]" />
                        {d}
                        <button
                          type="button"
                          onClick={() => setBlockedDates((prev) => prev.filter((x) => x !== d))}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile & Availability'}
                </Button>
              </div>
            </Card>
          </form>
        )}

        {tab === 'earnings' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-4 bg-[var(--lp-background)]">
                <p className="text-xs text-[var(--lp-muted)]">Gross Earnings</p>
                <p className="lp-font-serif text-2xl text-[var(--lp-inverse)] mt-1">
                  {earnings?.currency || 'INR'} {(earnings?.grossAmount ?? 0).toLocaleString()}
                </p>
              </Card>
              <Card className="p-4 bg-[var(--lp-background)]">
                <p className="text-xs text-[var(--lp-muted)]">
                  Platform Commission ({Math.round((earnings?.commissionRate ?? 0.2) * 100)}%)
                </p>
                <p className="lp-font-serif text-2xl text-[var(--lp-inverse)] mt-1">
                  {earnings?.currency || 'INR'} {(earnings?.commissionAmount ?? 0).toLocaleString()}
                </p>
              </Card>
              <Card className="p-4 bg-[var(--lp-background)]">
                <p className="text-xs text-[var(--lp-muted)]">Net Earnings (80%)</p>
                <p className="lp-font-serif text-2xl text-[var(--lp-accent)] mt-1">
                  {earnings?.currency || 'INR'} {(earnings?.netAmount ?? 0).toLocaleString()}
                </p>
              </Card>
              <Card className="p-4 bg-[var(--lp-background)]">
                <p className="text-xs text-[var(--lp-muted)]">Pending Payout</p>
                <p className="lp-font-serif text-2xl text-[var(--lp-inverse)] mt-1">
                  {earnings?.currency || 'INR'} {(earnings?.pendingPayoutAmount ?? 0).toLocaleString()}
                </p>
                <p className="text-[11px] text-[var(--lp-muted)] mt-0.5">
                  Paid out: {earnings?.currency || 'INR'} {(earnings?.paidOutAmount ?? 0).toLocaleString()}
                </p>
              </Card>
            </div>

            <Card className="p-6 space-y-3 bg-[var(--lp-background)]">
              <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Earnings &amp; Payout Ledger</h2>
              {!earnings || earnings.bookings.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)]">No confirmed or completed bookings yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                        <th className="py-2 px-3">Booking</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Gross</th>
                        <th className="py-2 px-3">Commission (20%)</th>
                        <th className="py-2 px-3">Net (80%)</th>
                        <th className="py-2 px-3">Payout</th>
                      </tr>
                    </thead>
                    <tbody>
                      {earnings.bookings.map((b) => (
                        <tr key={b._id} className="border-b border-[var(--lp-border)]/60">
                          <td className="py-2.5 px-3 font-bold text-[var(--lp-inverse)]">{b.bookingCode}</td>
                          <td className="py-2.5 px-3">{b.date} {b.startTime}</td>
                          <td className="py-2.5 px-3">{b.currency} {b.totalAmount.toLocaleString()}</td>
                          <td className="py-2.5 px-3">{b.currency} {b.commissionAmount.toLocaleString()}</td>
                          <td className="py-2.5 px-3 font-semibold">{b.currency} {b.consultantAmount.toLocaleString()}</td>
                          <td className="py-2.5 px-3">
                            <StatusBadge tone={b.payoutStatus === 'paid' ? 'accent' : 'neutral'}>
                              {b.payoutStatus.toUpperCase()}
                            </StatusBadge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
