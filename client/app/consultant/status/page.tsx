'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, LogOut, ShieldAlert, XCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface ConsultantStatusData {
  name: string;
  email: string;
  expertise: string[];
  yearsOfExperience: number;
  hourlyRate: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt?: string;
}

export default function ConsultantStatusPage() {
  const router = useRouter();
  const [data, setData] = useState<ConsultantStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient<ConsultantStatusData>('/consultants/me/status').then((res) => {
      if (!active) return;
      if (!res.success || !res.data) {
        setError(res.error?.message || 'Unable to load consultant application status.');
        setLoading(false);
        return;
      }
      setData(res.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await apiClient('/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('lp_user');
    localStorage.removeItem('lp_token');
    router.push('/auth/login?portal=consultant');
  };

  if (loading) {
    return (
      <main className="lp-editorial min-h-screen flex items-center justify-center p-6">
        <p className="text-sm text-[var(--lp-muted)]">Checking your consultant application status...</p>
      </main>
    );
  }

  return (
    <main className="lp-editorial min-h-screen flex flex-col justify-between p-4 sm:p-6 antialiased">
      <header className="max-w-[1100px] mx-auto w-full flex justify-between items-center py-3 border-b border-[var(--lp-border)]">
        <Link href="/" className="inline-flex items-center">
          <img
            src="/brand/my-legal-team-logo-1.png"
            alt="My Legal Team"
            className="w-[155px] sm:w-[185px] h-auto object-contain"
          />
        </Link>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="w-4 h-4 mr-1.5" /> Sign Out
        </Button>
      </header>

      <div className="max-w-[640px] mx-auto w-full my-10">
        <Card className="p-6 sm:p-8 space-y-5 bg-[var(--lp-background)]">
          {error || !data ? (
            <div className="space-y-4">
              <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Consultant Status Unavailable</h1>
              <p className="text-sm text-[var(--lp-muted)]">{error || 'Please sign in with a Consultant account.'}</p>
              <Link href="/auth/login?portal=consultant">
                <Button variant="primary">Go to Consultant Sign In</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lp-muted)]">
                    Consultant Verification
                  </p>
                  <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)] mt-1">{data.name}</h1>
                  <p className="text-xs text-[var(--lp-muted)] mt-0.5">{data.email}</p>
                </div>
                <StatusBadge
                  tone={
                    data.status === 'approved'
                      ? 'accent'
                      : data.status === 'pending'
                        ? 'neutral'
                        : 'highlight'
                  }
                >
                  {data.status.toUpperCase()}
                </StatusBadge>
              </div>

              {data.status === 'pending' && (
                <div className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] p-4 flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[var(--lp-accent)] shrink-0 mt-0.5" />
                  <div className="text-sm space-y-1">
                    <p className="font-bold text-[var(--lp-inverse)]">Application Under Review</p>
                    <p className="text-[var(--lp-text)]">
                      Your ID/qualification document and profile are currently being reviewed by our admin team. You will receive an email once approved.
                    </p>
                  </div>
                </div>
              )}

              {data.status === 'rejected' && (
                <div className="rounded-xl border border-red-300 bg-red-50/70 p-4 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  <div className="text-sm space-y-1">
                    <p className="font-bold text-red-900">Application Not Approved</p>
                    <p className="text-red-800">
                      {data.rejectionReason || 'Your application did not meet verification requirements.'}
                    </p>
                  </div>
                </div>
              )}

              {data.status === 'suspended' && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-sm space-y-1">
                    <p className="font-bold text-amber-900">Consultant Account Suspended</p>
                    <p className="text-amber-800">
                      {data.rejectionReason || 'Access to consultant services has been suspended by an administrator.'}
                    </p>
                  </div>
                </div>
              )}

              {data.status === 'approved' && (
                <div className="rounded-xl border border-[var(--lp-accent)] bg-[var(--lp-surface)] p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[var(--lp-accent)] shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-bold text-[var(--lp-inverse)]">Application Approved</p>
                      <p className="text-[var(--lp-text)]">Your Consultant Dashboard is ready.</p>
                    </div>
                  </div>
                  <Button variant="primary" onClick={() => router.push('/workspace')}>
                    Open Consultant Dashboard
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--lp-border)] text-xs">
                <div>
                  <span className="text-[var(--lp-muted)]">Hourly Rate</span>
                  <p className="font-bold text-[var(--lp-inverse)] mt-0.5">
                    {data.currency} {data.hourlyRate.toLocaleString()} / hr
                  </p>
                </div>
                <div>
                  <span className="text-[var(--lp-muted)]">Experience</span>
                  <p className="font-bold text-[var(--lp-inverse)] mt-0.5">
                    {data.yearsOfExperience} years
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-[var(--lp-muted)]">Expertise</span>
                  <p className="font-semibold text-[var(--lp-inverse)] mt-0.5">
                    {data.expertise.join(', ')}
                  </p>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <footer className="max-w-[1100px] mx-auto w-full text-center text-xs text-[var(--lp-muted)] py-3 border-t border-[var(--lp-border)]">
        My Legal Team &bull; Consultant Onboarding
      </footer>
    </main>
  );
}
