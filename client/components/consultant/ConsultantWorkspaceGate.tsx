'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { ConsultantDashboard } from './ConsultantDashboard';

interface ConsultantStatusSummary {
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
}

export function ConsultantWorkspaceGate({
  user,
  onLogout,
}: {
  user: { id: string; email: string; role: string; fullName: string };
  onLogout: () => void;
}) {
  const router = useRouter();
  const [approved, setApproved] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient<ConsultantStatusSummary>('/consultants/me/status').then((res) => {
      if (!active) return;
      if (!res.success || !res.data || res.data.status !== 'approved') {
        router.replace('/consultant/status');
        return;
      }
      setApproved(true);
    });
    return () => {
      active = false;
    };
  }, [router]);

  if (!approved) {
    return (
      <div className="lp-app-shell min-h-screen flex items-center justify-center">
        <p className="text-xs font-mono text-[var(--lp-muted)]">Verifying consultant approval status...</p>
      </div>
    );
  }

  return <ConsultantDashboard user={user} onLogout={onLogout} />;
}
