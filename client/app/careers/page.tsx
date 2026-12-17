'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Briefcase, MapPin, Clock, ArrowRight, Search } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsJobOpening } from '@/lib/cms';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function CareersPage() {
  const [openings, setOpenings] = useState<CmsJobOpening[]>([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (typeFilter !== 'ALL') params.set('type', typeFilter);
    if (q.trim()) params.set('q', q.trim());
    setLoading(true);
    apiClient<CmsJobOpening[]>(`/cms/careers?${params.toString()}`).then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setOpenings(res.data);
      }
      setLoading(false);
    });
  }, [typeFilter, q]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <StatusBadge tone="accent">
            <Briefcase className="w-3 h-3" aria-hidden="true" />
            Careers & Internships
          </StatusBadge>
          <h1 className="lp-font-serif text-4xl sm:text-5xl text-[var(--lp-inverse)]">
            Join the Legal Partner Team
          </h1>
          <p className="text-sm sm:text-base text-[var(--lp-muted)] max-w-2xl">
            Explore full-time roles, contract opportunities, and legal & technology internships at Legal Partner.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search role, department, or location..."
              className="lp-input !pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['ALL', 'All Openings'],
                ['FULL_TIME', 'Full Time'],
                ['INTERNSHIP', 'Internships'],
                ['PART_TIME', 'Part Time'],
                ['CONTRACT', 'Contract'],
              ] as const
            ).map(([val, label]) => (
              <Button
                key={val}
                variant={typeFilter === val ? 'primary' : 'outline'}
                onClick={() => setTypeFilter(val)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--lp-muted)]">Loading career openings...</p>
        ) : openings.length === 0 ? (
          <Card className="p-8 text-center space-y-2 bg-[var(--lp-surface)]">
            <p className="font-bold text-[var(--lp-inverse)]">No open positions at the moment</p>
            <p className="text-xs text-[var(--lp-muted)]">
              Published job openings and internship opportunities will appear here.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {openings.map((job) => (
              <Card key={job._id} className="p-6 bg-[var(--lp-surface)] flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge tone={job.employmentType === 'INTERNSHIP' ? 'highlight' : 'accent'}>
                      {job.employmentType.replace('_', ' ')}
                    </StatusBadge>
                    <span className="text-xs font-semibold text-[var(--lp-muted)]">{job.department}</span>
                  </div>
                  <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">{job.title}</h2>
                  <div className="flex flex-wrap gap-4 text-xs text-[var(--lp-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {job.experienceRequired}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--lp-text)] leading-relaxed line-clamp-3">{job.description}</p>
                </div>

                <div className="pt-3 border-t border-[var(--lp-border)]/40 flex items-center justify-between">
                  {job.deadline ? (
                    <span className="text-[11px] text-[var(--lp-muted)]">
                      Apply by {new Date(job.deadline).toLocaleDateString()}
                    </span>
                  ) : (
                    <span />
                  )}
                  <Link href={`/careers/${job.slug}`}>
                    <Button variant="primary" trailingIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                      View & Apply
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
