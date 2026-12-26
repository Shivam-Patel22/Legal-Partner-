'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Video, MessageSquare, Download, Upload, CheckCircle2 } from 'lucide-react';
import { apiClient, API_BASE_URL } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { WebRtcStudioRoom } from '@/components/video/WebRtcStudioRoom';

interface WorkshopDetail {
  _id: string;
  workshopCode: string;
  title: string;
  description: string;
  organizerName: string;
  scheduledAt: string;
  durationMinutes: number;
  maxCapacity: number;
  registeredCount: number;
  status: string;
  resourceDocs: Array<{ documentId: string; title: string; uploadedAt: string }>;
}

interface QuestionItem {
  _id: string;
  authorName: string;
  question: string;
  status: 'OPEN' | 'ANSWERED' | 'HIDDEN';
  isPrioritized: boolean;
  answerText?: string;
}

export default function WorkshopRoomPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [workshop, setWorkshop] = useState<WorkshopDetail | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [joined, setJoined] = useState<{ isHost: boolean; peerIds: string[]; iceServers: RTCIceServer[] } | null>(null);
  const [newQ, setNewQ] = useState('');
  const [answerMap, setAnswerMap] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    const [wRes, qRes] = await Promise.all([
      apiClient<WorkshopDetail>(`/workshops/${id}`),
      apiClient<QuestionItem[]>(`/workshops/${id}/questions`),
    ]);
    if (wRes.success && wRes.data) setWorkshop(wRes.data);
    if (qRes.success && Array.isArray(qRes.data)) setQuestions(qRes.data);
  }, [id]);

  useEffect(() => {
    if (id) loadData();
  }, [id, loadData]);

  const handleJoin = async () => {
    setError('');
    const res = await apiClient<{ isHost: boolean; peerIds: string[]; iceServers: RTCIceServer[] }>(
      `/workshops/${id}/join`,
      { method: 'POST' }
    );
    if (res.success && res.data) {
      setJoined(res.data);
      await loadData();
    } else {
      setError(res.error?.message || 'Unable to join workshop session.');
    }
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.trim()) return;
    const res = await apiClient(`/workshops/${id}/questions`, {
      method: 'POST',
      body: JSON.stringify({ question: newQ.trim() }),
    });
    if (res.success) {
      setNewQ('');
      await loadData();
    } else {
      setError(res.error?.message || 'Unable to submit question.');
    }
  };

  const handleAnswer = async (qId: string) => {
    const answerText = (answerMap[qId] || '').trim();
    if (!answerText) return;
    const res = await apiClient(`/workshops/${id}/questions/${qId}`, {
      method: 'PATCH',
      body: JSON.stringify({ answerText, status: 'ANSWERED' }),
    });
    if (res.success) await loadData();
  };

  const handleUploadResource = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        await apiClient(`/workshops/${id}/resources`, {
          method: 'POST',
          body: JSON.stringify({ documentId: up.data._id, title: file.name }),
        });
        setFeedback('Educational resource published to attendees.');
        await loadData();
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-[#F4EFE7] text-[#151515] p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/workshops" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F9692]">
            <ArrowLeft className="w-4 h-4" /> All Workshops
          </Link>
          {workshop && <StatusBadge tone="accent">{workshop.status}</StatusBadge>}
        </div>

        {error && <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-800">{error}</div>}
        {feedback && <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-sm text-emerald-800">{feedback}</div>}

        {workshop && (
          <>
            <Card className="p-6 space-y-4 bg-white">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-mono text-[#4F9692]">{workshop.workshopCode}</span>
                  <h1 className="text-2xl font-bold mt-1">{workshop.title}</h1>
                  <p className="text-xs text-[#414141] mt-1">
                    Host: {workshop.organizerName} · {new Date(workshop.scheduledAt).toLocaleString()} ·{' '}
                    {workshop.registeredCount}/{workshop.maxCapacity} registered
                  </p>
                </div>
                {!joined && (
                  <Button variant="primary" onClick={handleJoin} icon={<Video className="w-4 h-4" />}>
                    Join Live Session
                  </Button>
                )}
              </div>

              {joined && (
                <WebRtcStudioRoom
                  mode="workshop"
                  roomId={workshop._id}
                  peerUserIds={joined.peerIds}
                  iceServers={joined.iceServers}
                  signalEventName="workshop:signal"
                  title={`${workshop.title} — Interactive Clinic`}
                  isHost={joined.isHost}
                  onLeave={() => setJoined(null)}
                />
              )}
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-5 space-y-3 bg-white">
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#4F9692]" /> Moderated Q&A ({questions.length})
                </h2>
                <form onSubmit={handleAsk} className="flex gap-2">
                  <input
                    value={newQ}
                    onChange={(e) => setNewQ(e.target.value)}
                    placeholder="Ask a question..."
                    className="lp-input flex-1 text-xs"
                  />
                  <Button type="submit" variant="primary">Ask</Button>
                </form>
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {questions.map((q) => (
                    <div key={q._id} className="p-3 rounded-lg border border-[#DCD8D1] text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="font-bold">{q.authorName}</span>
                        <StatusBadge tone={q.status === 'ANSWERED' ? 'accent' : 'neutral'}>{q.status}</StatusBadge>
                      </div>
                      <p>{q.question}</p>
                      {q.answerText && (
                        <p className="text-emerald-800 font-medium inline-flex items-start gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {q.answerText}
                        </p>
                      )}
                      {joined?.isHost && q.status !== 'ANSWERED' && (
                        <div className="flex gap-2 pt-1">
                          <input
                            value={answerMap[q._id] || ''}
                            onChange={(e) => setAnswerMap((p) => ({ ...p, [q._id]: e.target.value }))}
                            placeholder="Type answer..."
                            className="lp-input flex-1 text-xs"
                          />
                          <Button variant="compact" onClick={() => handleAnswer(q._id)}>Answer</Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5 space-y-3 bg-white">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Educational Resources</h2>
                  {joined?.isHost && (
                    <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F9692] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Upload Material
                      <input type="file" className="hidden" onChange={handleUploadResource} />
                    </label>
                  )}
                </div>
                {workshop.resourceDocs.length === 0 ? (
                  <p className="text-xs text-[#414141]">No educational materials uploaded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {workshop.resourceDocs.map((r) => (
                      <div key={r.documentId} className="p-2.5 rounded-lg border border-[#DCD8D1] flex items-center justify-between text-xs">
                        <span>{r.title}</span>
                        <a
                          href={`${API_BASE_URL}/documents/${r.documentId}/download`}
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
            </div>
          </>
        )}
      </div>
    </div>
  );
}
