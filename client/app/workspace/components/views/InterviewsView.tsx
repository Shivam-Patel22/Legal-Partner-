'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Download,
  Star,
  X,
  FileText,
  UserCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { apiClient } from '@/lib/api';

export interface InterviewData {
  id: string;
  mandateId?: string;
  mandateTitle: string;
  candidateRef: string;
  firmId?: string;
  firmName: string;
  stage: string;
  format: 'IN_PERSON' | 'VIDEO' | 'PHONE' | 'DINNER';
  location: string;
  scheduledAt: string;
  durationMinutes: number;
  interviewerNames: string[];
  status: 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  bilateralNDAsSealed: boolean;
  notes?: string;
  feedback?: {
    submittedBy: string;
    submittedAt: string;
    technicalScore: number;
    culturalScore: number;
    portabilityScore: number;
    recommendation: 'STRONG_HIRE' | 'HIRE' | 'HOLD' | 'NO_HIRE';
    comments: string;
  } | null;
  createdAt?: string;
}

interface InterviewsViewProps {
  onNavigateView: (view: string) => void;
  userRole?: string;
}

export function InterviewsView({ onNavigateView, userRole }: InterviewsViewProps) {
  const [interviews, setInterviews] = useState<InterviewData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | 'UPCOMING' | 'COMPLETED' | 'PENDING_FEEDBACK' | 'CANCELLED'>('ALL');

  // Modals state
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [feedbackInterview, setFeedbackInterview] = useState<InterviewData | null>(null);

  const canSchedule = [
    'PLATFORM_ADMIN',
    'SUPER_ADMIN',
    'RECRUITER',
    'SENIOR_CONSULTANT',
    'CONSULTANT',
  ].includes(userRole || '');

  const fetchInterviews = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get<InterviewData[]>('/interviews');
      if (res.data) {
        setInterviews(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load lateral interviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  const filteredInterviews = useMemo(() => {
    const now = new Date();
    return interviews.filter((item) => {
      const interviewDate = new Date(item.scheduledAt);
      if (activeTab === 'ALL') return true;
      if (activeTab === 'UPCOMING') {
        return (item.status === 'SCHEDULED' || item.status === 'CONFIRMED') && interviewDate >= now;
      }
      if (activeTab === 'COMPLETED') {
        return item.status === 'COMPLETED' || item.feedback !== null;
      }
      if (activeTab === 'PENDING_FEEDBACK') {
        return (
          interviewDate < now &&
          item.status !== 'CANCELLED' &&
          !item.feedback
        );
      }
      if (activeTab === 'CANCELLED') {
        return item.status === 'CANCELLED';
      }
      return true;
    });
  }, [interviews, activeTab]);

  const handleDownloadIcs = (interview: InterviewData) => {
    const startDate = new Date(interview.scheduledAt);
    const endDate = new Date(startDate.getTime() + interview.durationMinutes * 60 * 1000);

    const formatDate = (date: Date) =>
      date.toISOString().replace(/-|:|\.\d+/g, '');

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Legal Partner//Lateral Placement//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:interview-${interview.id}@legalpartner.local`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${formatDate(startDate)}`,
      `DTEND:${formatDate(endDate)}`,
      `SUMMARY:Lateral Interview: ${interview.candidateRef} × ${interview.firmName}`,
      `DESCRIPTION:Mandate: ${interview.mandateTitle}\\nStage: ${interview.stage}\\nPanel: ${interview.interviewerNames.join(', ')}\\nConfidentiality: Bilateral NDAs Sealed`,
      `LOCATION:${interview.location}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview-${interview.candidateRef}-${interview.id.slice(-6)}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#14213D]">Lateral Interview Pipeline</h2>
          <p className="text-xs text-[#64748B]">
            Multi-stage partner screening, committee dinners, and management board reviews.
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={fetchInterviews}
            className="p-2 rounded border border-[#E2E8F0] text-[#64748B] hover:text-[#14213D] transition hover:bg-[#F8FAFC]"
            title="Refresh interviews"
            aria-label="Refresh interviews"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {canSchedule && (
            <button
              onClick={() => setIsScheduleOpen(true)}
              className="px-4 py-2 bg-[#14213D] text-white rounded text-xs font-semibold hover:bg-[#000A24] transition flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule Interview</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#E2E8F0] gap-4 text-xs font-semibold">
        {(
          [
            ['ALL', 'All Interviews'],
            ['UPCOMING', 'Upcoming'],
            ['PENDING_FEEDBACK', 'Pending Feedback'],
            ['COMPLETED', 'Completed Scorecards'],
            ['CANCELLED', 'Cancelled'],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            onClick={() => setActiveTab(tabKey)}
            className={`pb-2.5 transition border-b-2 cursor-pointer ${
              activeTab === tabKey
                ? 'border-[#14213D] text-[#14213D]'
                : 'border-transparent text-[#64748B] hover:text-[#14213D]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={fetchInterviews} className="font-semibold underline hover:text-red-900 cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && interviews.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white p-5 rounded-lg border border-[#E2E8F0] shadow-sm space-y-3 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/4"></div>
              <div className="h-5 bg-slate-200 rounded w-3/4"></div>
              <div className="h-4 bg-slate-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredInterviews.length === 0 && (
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-12 text-center shadow-sm space-y-3">
          <Calendar className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h3 className="font-serif text-lg font-bold text-[#14213D]">No Interviews in this Stage</h3>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            {activeTab === 'ALL'
              ? 'No lateral interviews have been scheduled yet.'
              : `No interviews currently match the ${activeTab.replace(/_/g, ' ').toLowerCase()} filter.`}
          </p>
          {canSchedule && (
            <button
              onClick={() => setIsScheduleOpen(true)}
              className="mt-2 px-4 py-2 bg-[#14213D] text-white rounded text-xs font-semibold hover:bg-[#000A24] transition inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule First Interview</span>
            </button>
          )}
        </div>
      )}

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredInterviews.map((interview) => {
          const scheduledDate = new Date(interview.scheduledAt);
          const isPast = scheduledDate < new Date();

          return (
            <div
              key={interview.id}
              className="bg-white p-5 rounded-lg border border-[#E2E8F0] shadow-sm space-y-3 flex flex-col justify-between hover:border-[#14213D]/40 transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold bg-[#14213D] text-white px-2 py-0.5 rounded uppercase">
                    {interview.format}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                      interview.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : interview.status === 'CANCELLED'
                        ? 'bg-red-100 text-red-800'
                        : isPast && !interview.feedback
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {interview.status === 'SCHEDULED' && isPast && !interview.feedback
                      ? 'PENDING FEEDBACK'
                      : interview.status}
                  </span>
                </div>

                <div className="mt-2.5">
                  <div className="font-bold text-sm text-[#14213D]">
                    Candidate {interview.candidateRef} &times; {interview.firmName}
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">{interview.mandateTitle}</div>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5 text-xs text-[#334155] mt-3">
                  <div className="flex items-center gap-2 text-[#64748B]">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {scheduledDate.toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      &bull;{' '}
                      {scheduledDate.toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      ({interview.durationMinutes}m)
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[#64748B]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{interview.location}</span>
                  </div>

                  <div className="flex items-center gap-2 text-[#64748B]">
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Panel: {interview.interviewerNames.join(', ')}</span>
                  </div>
                </div>

                <div className="text-[11px] text-emerald-700 font-semibold pt-2 border-t border-[#E2E8F0] mt-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Bilateral NDAs Sealed</span>
                </div>

                {interview.feedback && (
                  <div className="mt-2.5 p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-[#14213D] text-[11px]">Scorecard Feedback:</span>
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {interview.feedback.recommendation.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64748B] flex gap-2">
                      <span>Tech: {interview.feedback.technicalScore}/5</span>
                      <span>Cult: {interview.feedback.culturalScore}/5</span>
                      <span>Port: {interview.feedback.portabilityScore}/5</span>
                    </div>
                    <p className="text-[11px] text-[#334155] italic">&ldquo;{interview.feedback.comments}&rdquo;</p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex gap-2">
                <button
                  onClick={() => handleDownloadIcs(interview)}
                  className="flex-1 py-1.5 px-2.5 rounded border border-[#E2E8F0] hover:border-[#14213D] text-[11px] font-semibold text-[#14213D] hover:bg-[#F8FAFC] transition flex items-center justify-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Calendar (.ics)</span>
                </button>

                {!interview.feedback && (
                  <button
                    onClick={() => setFeedbackInterview(interview)}
                    className="flex-1 py-1.5 px-2.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-[11px] font-semibold transition flex items-center justify-center gap-1"
                  >
                    <FileText className="w-3 h-3" />
                    <span>Submit Feedback</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Schedule Modal */}
      <ScheduleInterviewModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        onSuccess={(newItem) => setInterviews((prev) => [newItem, ...prev])}
      />

      {/* Feedback Modal */}
      {feedbackInterview && (
        <FeedbackModal
          interview={feedbackInterview}
          onClose={() => setFeedbackInterview(null)}
          onSuccess={(updated) => {
            setInterviews((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setFeedbackInterview(null);
          }}
        />
      )}
    </div>
  );
}

// -------------------------------------------------------------
// Schedule Interview Modal
// -------------------------------------------------------------
function ScheduleInterviewModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newItem: InterviewData) => void;
}) {
  const [candidateRef, setCandidateRef] = useState('');
  const [mandateTitle, setMandateTitle] = useState('');
  const [firmName, setFirmName] = useState('');
  const [stage, setStage] = useState('PRELIMINARY_SCREENING');
  const [format, setFormat] = useState<'IN_PERSON' | 'VIDEO' | 'PHONE' | 'DINNER'>('VIDEO');
  const [location, setLocation] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [interviewerNames, setInterviewerNames] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const interviewers = interviewerNames
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);

    if (interviewers.length === 0) {
      setError('Please provide at least one interviewer / panel member.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        candidateRef: candidateRef.trim(),
        mandateTitle: mandateTitle.trim(),
        firmName: firmName.trim(),
        stage,
        format,
        location: location.trim(),
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMinutes: Number(durationMinutes),
        interviewerNames: interviewers,
        notes: notes.trim() || undefined,
      };

      const res = await apiClient.post<InterviewData>('/interviews', payload);
      if (res.data) {
        onSuccess(res.data);
        onClose();
      } else {
        setError('Server returned empty response.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule interview.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl w-full max-w-2xl overflow-hidden my-8"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] bg-[#14213D] text-white">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-[#FF6B5B]" />
              <div>
                <h3 className="font-serif text-lg font-bold tracking-tight">Schedule Lateral Interview</h3>
                <p className="text-[11px] text-slate-300">Confidential screening & panel coordination</p>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-white transition p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Candidate Reference ID *
                </label>
                <input
                  type="text"
                  required
                  value={candidateRef}
                  onChange={(e) => setCandidateRef(e.target.value)}
                  placeholder="e.g. REF-7718"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Hiring Law Firm *
                </label>
                <input
                  type="text"
                  required
                  value={firmName}
                  onChange={(e) => setFirmName(e.target.value)}
                  placeholder="e.g. Clifford Chance"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Mandate Title *
              </label>
              <input
                type="text"
                required
                value={mandateTitle}
                onChange={(e) => setMandateTitle(e.target.value)}
                placeholder="e.g. Lateral Partner — Private Equity / M&A"
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Interview Stage *
                </label>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] bg-white"
                >
                  <option value="PRELIMINARY_SCREENING">Preliminary Screening</option>
                  <option value="PRACTICE_LEADER_INTERVIEW">Practice Leader Interview</option>
                  <option value="PARTNERSHIP_COMMITTEE_DINNER">Partnership Committee Dinner</option>
                  <option value="FINAL_MANAGEMENT_BOARD">Final Management Board</option>
                  <option value="OFFER_DISCUSSION">Offer Discussion</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Format *
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as any)}
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] bg-white"
                >
                  <option value="VIDEO">Video Conference (Zoom / Teams)</option>
                  <option value="DINNER">Private Dinner / Closed Club</option>
                  <option value="IN_PERSON">In-Person Office Meeting</option>
                  <option value="PHONE">Confidential Phone Call</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Date &amp; Time (Local) *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Duration (Mins)
                </label>
                <input
                  type="number"
                  min="15"
                  max="480"
                  step="15"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Location or Secure Video Link *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Private Dining Room, The Ned (London) or https://zoom.us/j/..."
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Interviewer / Panel Names *
              </label>
              <input
                type="text"
                required
                value={interviewerNames}
                onChange={(e) => setInterviewerNames(e.target.value)}
                placeholder="Comma-separated: Senior Partner John Smith, Managing Partner Sarah Jones"
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loading ? 'Scheduling...' : 'Schedule Interview'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

// -------------------------------------------------------------
// Feedback Scorecard Modal
// -------------------------------------------------------------
function FeedbackModal({
  interview,
  onClose,
  onSuccess,
}: {
  interview: InterviewData;
  onClose: () => void;
  onSuccess: (updated: InterviewData) => void;
}) {
  const [technicalScore, setTechnicalScore] = useState(4);
  const [culturalScore, setCulturalScore] = useState(4);
  const [portabilityScore, setPortabilityScore] = useState(4);
  const [recommendation, setRecommendation] = useState<'STRONG_HIRE' | 'HIRE' | 'HOLD' | 'NO_HIRE'>('HIRE');
  const [comments, setComments] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    setLoading(true);
    try {
      const payload = {
        technicalScore: Number(technicalScore),
        culturalScore: Number(culturalScore),
        portabilityScore: Number(portabilityScore),
        recommendation,
        comments: comments.trim(),
      };

      const res = await apiClient.post<InterviewData>(`/interviews/${interview.id}/feedback`, payload);
      if (res.data) {
        onSuccess(res.data);
      } else {
        setError('Server returned empty response.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit scorecard feedback.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl w-full max-w-xl overflow-hidden my-8"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] bg-[#14213D] text-white">
            <div className="flex items-center gap-2.5">
              <Star className="w-5 h-5 text-amber-400" />
              <div>
                <h3 className="font-serif text-lg font-bold tracking-tight">Interview Scorecard &amp; Feedback</h3>
                <p className="text-[11px] text-slate-300">
                  Candidate {interview.candidateRef} &times; {interview.firmName}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-white transition p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3">
              {[
                { label: 'Technical & Subject Mastery (1-5)', val: technicalScore, set: setTechnicalScore },
                { label: 'Cultural & Partnership Fit (1-5)', val: culturalScore, set: setCulturalScore },
                { label: 'Portable Practice & Client Stickiness (1-5)', val: portabilityScore, set: setPortabilityScore },
              ].map((item, idx) => (
                <div key={idx} className="flex justify-between items-center bg-[#F8FAFC] p-3 rounded border border-[#E2E8F0]">
                  <span className="text-xs font-semibold text-[#14213D]">{item.label}</span>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => item.set(num)}
                        className={`w-7 h-7 rounded text-xs font-bold transition ${
                          item.val === num
                            ? 'bg-[#14213D] text-white'
                            : 'bg-white border border-[#E2E8F0] text-[#64748B] hover:border-[#14213D]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Overall Committee Recommendation *
              </label>
              <select
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value as any)}
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] bg-white font-semibold"
              >
                <option value="STRONG_HIRE">STRONG HIRE — Expedite to Partner Offer</option>
                <option value="HIRE">HIRE — Advance to Next Evaluation Stage</option>
                <option value="HOLD">HOLD — Pending Additional Practice Vetting</option>
                <option value="NO_HIRE">NO HIRE — Not Aligned with Partnership Criteria</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Confidential Feedback Comments *
              </label>
              <textarea
                required
                rows={4}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Provide detailed observations on commercial acumen, client relationships, billings portability, and leadership demeanor..."
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit Scorecard'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
