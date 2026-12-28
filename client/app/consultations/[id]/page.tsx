'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Video, FileText, Download, Upload, ArrowLeft, ShieldCheck } from 'lucide-react';
import { apiClient, API_BASE_URL } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { WebRtcStudioRoom } from '@/components/video/WebRtcStudioRoom';

interface SessionDetail {
  _id: string;
  sessionCode: string;
  roomToken: string;
  topic: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  customerId: { _id: string; fullName: string; email: string };
  providerUserId: { _id: string; fullName: string; email: string };
  companyId?: { name: string };
  documentIds: Array<{ _id: string; fileName: string; mimeType: string }>;
  summary?: {
    mainDiscussionPoints: string;
    customerRequirement: string;
    documentsRequested: string[];
    recommendedNextSteps: string;
    followUpRecommendations?: string;
    isPublishedToCustomer: boolean;
  };
}

export default function ConsultationStudioPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [joinedData, setJoinedData] = useState<{ peerUserId: string; iceServers: RTCIceServer[] } | null>(null);
  const [currentUserId, setCurrentUserId] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Summary form (provider)
  const [points, setPoints] = useState('');
  const [requirement, setRequirement] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [publishSummary, setPublishSummary] = useState(true);

  const loadSession = useCallback(async () => {
    const [meRes, sessRes] = await Promise.all([
      apiClient<{ id: string }>('/auth/me'),
      apiClient<SessionDetail>(`/consultations/sessions/${id}`),
    ]);
    if (meRes.success && meRes.data) setCurrentUserId(meRes.data.id);
    if (sessRes.success && sessRes.data) {
      setSession(sessRes.data);
      if (sessRes.data.summary) {
        setPoints(sessRes.data.summary.mainDiscussionPoints);
        setRequirement(sessRes.data.summary.customerRequirement);
        setNextSteps(sessRes.data.summary.recommendedNextSteps);
      }
    } else {
      setError(sessRes.error?.message || 'Unable to load consultation session.');
    }
  }, [id]);

  useEffect(() => {
    if (id) loadSession();
  }, [id, loadSession]);

  const handleJoin = async () => {
    setError('');
    const res = await apiClient<{ peerUserId: string; iceServers: RTCIceServer[] }>(
      `/consultations/sessions/${id}/join`,
      { method: 'POST', body: JSON.stringify({ roomToken: session?.roomToken }) }
    );
    if (res.success && res.data) {
      setJoinedData(res.data);
      await loadSession();
    } else {
      setError(res.error?.message || 'Unable to join consultation.');
    }
  };

  const handleUploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const up = await apiClient<{ _id: string }>('/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: file.name,
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          contentBase64: String(reader.result || ''),
          visibility: 'PRIVATE',
        }),
      });
      if (up.success && up.data) {
        await apiClient(`/consultations/sessions/${id}/documents`, {
          method: 'POST',
          body: JSON.stringify({ documentId: up.data._id }),
        });
        setFeedback('Document shared securely with consultation participant.');
        await loadSession();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiClient(`/consultations/sessions/${id}/summary`, {
      method: 'POST',
      body: JSON.stringify({
        mainDiscussionPoints: points.trim(),
        customerRequirement: requirement.trim(),
        recommendedNextSteps: nextSteps.trim(),
        isPublishedToCustomer: publishSummary,
      }),
    });
    if (res.success) {
      setFeedback('Consultation summary saved.');
      await loadSession();
    } else {
      setError(res.error?.message || 'Unable to save summary.');
    }
  };

  const isProvider = Boolean(session && currentUserId && String(session.providerUserId?._id) === currentUserId);

  return (
    <div className="min-h-screen bg-[#F4EFE7] text-[#151515] p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/workspace" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F9692]">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          {session && <StatusBadge tone="accent">{session.status}</StatusBadge>}
        </div>

        {error && <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-800">{error}</div>}
        {feedback && <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-sm text-emerald-800">{feedback}</div>}

        {session && (
          <>
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-mono text-[#4F9692]">{session.sessionCode}</span>
                  <h1 className="text-2xl font-bold mt-1">{session.topic}</h1>
                  <p className="text-sm text-[var(--lp-muted)] mt-1">
                    Scheduled: {new Date(session.scheduledAt).toLocaleString()} ({session.durationMinutes} min) ·{' '}
                    {session.companyId?.name || session.providerUserId?.fullName} & {session.customerId?.fullName}
                  </p>
                </div>
                {!joinedData && !['CANCELLED', 'COMPLETED'].includes(session.status) && (
                  <Button variant="primary" onClick={handleJoin} icon={<Video className="w-4 h-4" />}>
                    Join Consultation Studio
                  </Button>
                )}
              </div>

              {joinedData && (
                <WebRtcStudioRoom
                  mode="consultation"
                  roomId={session._id}
                  peerUserIds={[joinedData.peerUserId]}
                  iceServers={joinedData.iceServers}
                  signalEventName="consultation:signal"
                  title={`${session.sessionCode} — Encrypted Consultation`}
                  isHost={isProvider}
                  onLeave={() => setJoinedData(null)}
                  onEndSession={async () => {
                    await apiClient(`/consultations/sessions/${id}/end`, { method: 'POST' });
                    setJoinedData(null);
                    await loadSession();
                  }}
                />
              )}
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#4F9692]" /> Shared Documents
                  </h2>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F9692] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Share File
                    <input type="file" className="hidden" onChange={handleUploadDoc} />
                  </label>
                </div>
                {session.documentIds.length === 0 ? (
                  <p className="text-xs text-[var(--lp-muted)]">No documents shared in this consultation yet.</p>
                ) : (
                  <div className="space-y-2">
                    {session.documentIds.map((doc) => (
                      <div key={doc._id} className="p-2.5 rounded-lg border border-[var(--lp-border)] flex items-center justify-between text-xs">
                        <span className="truncate">{doc.fileName}</span>
                        <a
                          href={`${API_BASE_URL}/documents/${doc._id}/download`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#4F9692] hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-3">
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#4F9692]" /> Consultation Summary
                </h2>
                {isProvider ? (
                  <form onSubmit={handleSubmitSummary} className="space-y-2.5 text-xs">
                    <textarea
                      required
                      rows={3}
                      value={points}
                      onChange={(e) => setPoints(e.target.value)}
                      placeholder="Main discussion points..."
                      className="lp-input"
                    />
                    <input
                      required
                      value={requirement}
                      onChange={(e) => setRequirement(e.target.value)}
                      placeholder="Customer requirement"
                      className="lp-input"
                    />
                    <textarea
                      required
                      rows={2}
                      value={nextSteps}
                      onChange={(e) => setNextSteps(e.target.value)}
                      placeholder="Recommended next steps..."
                      className="lp-input"
                    />
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={publishSummary} onChange={(e) => setPublishSummary(e.target.checked)} />
                      Publish summary to customer
                    </label>
                    <Button type="submit" variant="primary">Save Consultation Summary</Button>
                  </form>
                ) : session.summary ? (
                  <div className="space-y-2 text-xs">
                    <p><strong>Discussion:</strong> {session.summary.mainDiscussionPoints}</p>
                    <p><strong>Requirement:</strong> {session.summary.customerRequirement}</p>
                    <p><strong>Next Steps:</strong> {session.summary.recommendedNextSteps}</p>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--lp-muted)]">
                    The professional has not published the consultation summary yet.
                  </p>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
