'use client';

import { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';

interface RazorpayStatus {
  activeMode: 'test' | 'live';
  testConfigured: boolean;
  liveConfigured: boolean;
  activeConfigured: boolean;
  webhookConfigured: boolean;
}

export function RazorpayStatusCard() {
  const [status, setStatus] = useState<RazorpayStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient<RazorpayStatus>('/payments/razorpay/status')
      .then((res) => {
        if (res.success && res.data) setStatus(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[var(--lp-accent)]" />
          <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Razorpay Payment Gateway</h2>
        </div>
        {status && (
          <StatusBadge tone={status.activeConfigured ? 'accent' : 'highlight'}>
            {status.activeMode.toUpperCase()} MODE · {status.activeConfigured ? 'CONFIGURED' : 'KEYS REQUIRED'}
          </StatusBadge>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-[var(--lp-muted)]">Checking payment gateway status...</p>
      ) : !status ? (
        <p className="text-xs text-[var(--lp-muted)]">Unable to load Razorpay status.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-[var(--lp-border)]">
            <p className="text-[var(--lp-muted)]">Active Mode</p>
            <p className="font-bold text-[var(--lp-inverse)] uppercase mt-0.5">{status.activeMode}</p>
          </div>
          <div className="p-3 rounded-xl border border-[var(--lp-border)]">
            <p className="text-[var(--lp-muted)]">Test Keys</p>
            <p className="font-bold text-[var(--lp-inverse)] mt-0.5">
              {status.testConfigured ? 'Configured' : 'Missing'}
            </p>
          </div>
          <div className="p-3 rounded-xl border border-[var(--lp-border)]">
            <p className="text-[var(--lp-muted)]">Live Keys</p>
            <p className="font-bold text-[var(--lp-inverse)] mt-0.5">
              {status.liveConfigured ? 'Configured' : 'Missing'}
            </p>
          </div>
          <div className="p-3 rounded-xl border border-[var(--lp-border)]">
            <p className="text-[var(--lp-muted)]">Webhook Secret</p>
            <p className="font-bold text-[var(--lp-inverse)] mt-0.5">
              {status.webhookConfigured ? 'Configured' : 'Optional / Missing'}
            </p>
          </div>
        </div>
      )}

      <p className="text-[11px] text-[var(--lp-muted)]">
        Configure <code className="font-mono">RAZORPAY_MODE</code> (<code className="font-mono">test</code> /{' '}
        <code className="font-mono">live</code>), <code className="font-mono">RAZORPAY_TEST_KEY_ID</code>,{' '}
        <code className="font-mono">RAZORPAY_TEST_KEY_SECRET</code>, <code className="font-mono">RAZORPAY_LIVE_KEY_ID</code>,{' '}
        <code className="font-mono">RAZORPAY_LIVE_KEY_SECRET</code>, and optional{' '}
        <code className="font-mono">RAZORPAY_WEBHOOK_SECRET</code> in your backend environment. Secret values are never displayed here.
      </p>
    </Card>
  );
}
