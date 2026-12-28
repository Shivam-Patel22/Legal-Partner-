'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Users, Search, ArrowRight, Video } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';

interface WorkshopItem {
  _id: string;
  workshopCode: string;
  title: string;
  description: string;
  topic: string;
  category: string;
  organizerName: string;
  scheduledAt: string;
  durationMinutes: number;
  language: string;
  maxCapacity: number;
  registeredCount: number;
  status: string;
}

const CATEGORIES = [
  { value: 'ALL', label: 'All Topics' },
  { value: 'STARTUP_LAW', label: 'Startup & Business Legal' },
  { value: 'GST_TAXATION', label: 'GST & Taxation' },
  { value: 'INTELLECTUAL_PROPERTY', label: 'Intellectual Property' },
  { value: 'EMPLOYMENT_LABOUR', label: 'Employment & Labour' },
  { value: 'CONTRACTS', label: 'Contracts & Agreements' },
  { value: 'DATA_PROTECTION', label: 'Data Protection & Privacy' },
  { value: 'CORPORATE_COMPLIANCE', label: 'Corporate Compliance' },
];

export default function LegalClinicsWorkshopsPage() {
  const [workshops, setWorkshops] = useState<WorkshopItem[]>([]);
  const [category, setCategory] = useState('ALL');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadWorkshops = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'ALL') params.set('category', category);
    if (q.trim()) params.set('q', q.trim());
    const res = await apiClient<WorkshopItem[]>(`/workshops?${params.toString()}`);
    if (res.success && Array.isArray(res.data)) setWorkshops(res.data);
    setLoading(false);
  }, [category, q]);

  useEffect(() => {
    loadWorkshops();
  }, [loadWorkshops]);

  const handleRegister = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await apiClient(`/workshops/${id}/register`, { method: 'POST' });
    if (res.success) {
      setFeedback('Registration confirmed! Open the workshop room to join at the scheduled time.');
      await loadWorkshops();
    } else {
      setError(res.error?.message || 'Please sign in to register for this workshop.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4EFE7] text-[#151515] flex flex-col">
      <CustomNavbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-12 space-y-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4F9692]">
            Legal Clinics & Interactive Workshops
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Practical legal learning for founders and teams.
          </h1>
          <p className="text-sm text-[#414141]">
            Join live, moderated legal awareness sessions led by verified professionals.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#414141] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search workshops by title, topic, or organizer..."
              className="lp-input !pl-9 bg-white"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="lp-input max-w-[240px] bg-white"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {feedback && <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-sm text-emerald-800">{feedback}</div>}
        {error && <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-800">{error}</div>}

        {loading ? (
          <p className="text-sm text-[#414141]">Loading upcoming workshops...</p>
        ) : workshops.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[#414141] bg-white">
            No upcoming approved workshops match your filters right now.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {workshops.map((w) => {
              const seatsLeft = Math.max(0, w.maxCapacity - w.registeredCount);
              return (
                <Card key={w._id} className="p-5 bg-white flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StatusBadge tone="accent">{w.category.replace(/_/g, ' ')}</StatusBadge>
                      <span className="font-mono text-[#414141]">{w.language}</span>
                    </div>
                    <h2 className="text-lg font-bold leading-snug">{w.title}</h2>
                    <p className="text-xs text-[#414141] line-clamp-3">{w.description}</p>
                    <div className="space-y-1 text-xs text-[#414141] pt-1">
                      <p className="font-semibold text-[#151515]">Host: {w.organizerName}</p>
                      <p className="inline-flex items-center gap-1.5 mr-3">
                        <Calendar className="w-3.5 h-3.5 text-[#4F9692]" />
                        {new Date(w.scheduledAt).toLocaleString()}
                      </p>
                      <p className="inline-flex items-center gap-1.5 mr-3">
                        <Clock className="w-3.5 h-3.5 text-[#4F9692]" /> {w.durationMinutes} min
                      </p>
                      <p className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#4F9692]" /> {seatsLeft} / {w.maxCapacity} seats left
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#DCD8D1]">
                    <Button
                      variant="primary"
                      disabled={seatsLeft === 0}
                      onClick={() => handleRegister(w._id)}
                    >
                      {seatsLeft === 0 ? 'Full' : 'Register Free'}
                    </Button>
                    <Link href={`/workshops/${w._id}`}>
                      <Button variant="outline">
                        <Video className="w-3.5 h-3.5 mr-1" /> Room & Q&A <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <CustomFooter />
    </div>
  );
}
