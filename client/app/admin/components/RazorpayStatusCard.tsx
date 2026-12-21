'use client';

import { useEffect, useState } from 'react';
import { CreditCard, Eye, EyeOff } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface RazorpayStatus {
  activeMode: 'test' | 'live';
  testConfigured: boolean;
  liveConfigured: boolean;
  activeConfigured: boolean;
  webhookConfigured: boolean;
  source?: 'database' | 'env';
  testKeyId?: string;
  liveKeyId?: string;
}

export function RazorpayStatusCard() {
  const [status, setStatus] = useState<RazorpayStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [mode, setMode] = useState<'test' | 'live'>('test');
  const [testKeyId, setTestKeyId] = useState('');
  const [testKeySecret, setTestKeySecret] = useState('');
  const [liveKeyId, setLiveKeyId] = useState('');
  const [liveKeySecret, setLiveKeySecret] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');

  useEffect(() => {
    apiClient<RazorpayStatus>('/payments/razorpay/status')
      .then((res) => {
        if (res.success && res.data) {
          setStatus(res.data);
          setMode(res.data.activeMode);
          setTestKeyId(res.data.testKeyId || '');
          setLiveKeyId(res.data.liveKeyId || '');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (mode === 'live' && status?.activeMode !== 'live') {
      if (!window.confirm('Switch Razorpay to LIVE mode? Real customer payments will be processed.')) {
        return;
      }
    }
    setSaving(true);
    setMsg(null);
    try {
      const payload: Record<string, string> = { mode };
      if (testKeyId.trim()) payload.testKeyId = testKeyId.trim();
      if (testKeySecret.trim()) payload.testKeySecret = testKeySecret.trim();
      if (liveKeyId.trim()) payload.liveKeyId = liveKeyId.trim();
      if (liveKeySecret.trim()) payload.liveKeySecret = liveKeySecret.trim();
      if (webhookSecret.trim()) payload.webhookSecret = webhookSecret.trim();

      const res = await apiClient<RazorpayStatus>('/payments/razorpay/config', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (!res.success || !res.data) {
        setMsg({ type: 'error', text: res.error?.message || 'Failed to save Razorpay settings.' });
        return;
      }
      setStatus(res.data);
      setMode(res.data.activeMode);
      setTestKeySecret('');
      setLiveKeySecret('');
      setWebhookSecret('');
      setMsg({ type: 'success', text: `Razorpay settings saved (${res.data.activeMode.toUpperCase()} mode).` });
    } catch {
      setMsg({ type: 'error', text: 'Unable to save Razorpay settings.' });
    } finally {
      setSaving(false);
    }
  };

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
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          {msg && (
            <p className={`text-xs font-semibold ${msg.type === 'error' ? 'text-red-600' : 'text-[var(--lp-accent)]'}`}>
              {msg.text}
            </p>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-[var(--lp-border)]">
              <p className="text-[var(--lp-muted)]">Active Mode</p>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'test' | 'live')}
                className="lp-input !h-9 !py-0 mt-1 text-xs font-bold"
              >
                <option value="test">Test Mode</option>
                <option value="live">Live Mode</option>
              </select>
            </div>
            <div className="p-3 rounded-xl border border-[var(--lp-border)]">
              <p className="text-[var(--lp-muted)]">Test Keys</p>
              <p className="font-bold text-[var(--lp-inverse)] mt-2">
                {status?.testConfigured ? 'Configured' : 'Missing'}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-[var(--lp-border)]">
              <p className="text-[var(--lp-muted)]">Live Keys</p>
              <p className="font-bold text-[var(--lp-inverse)] mt-2">
                {status?.liveConfigured ? 'Configured' : 'Missing'}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-[var(--lp-border)]">
              <p className="text-[var(--lp-muted)]">Webhook Secret</p>
              <p className="font-bold text-[var(--lp-inverse)] mt-2">
                {status?.webhookConfigured ? 'Configured' : 'Optional / Missing'}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="lp-label">Test Key ID</label>
              <input
                value={testKeyId}
                onChange={(e) => setTestKeyId(e.target.value)}
                placeholder="rzp_test_..."
                className="lp-input font-mono text-xs"
              />
            </div>
            <div>
              <label className="lp-label">Test Key Secret</label>
              <div className="relative">
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={testKeySecret}
                  onChange={(e) => setTestKeySecret(e.target.value)}
                  placeholder={status?.testConfigured ? 'Saved (leave blank to keep)' : 'Enter test key secret'}
                  className="lp-input font-mono text-xs !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowSecrets((v) => !v)}
                  aria-label={showSecrets ? 'Hide secrets' : 'Show secrets'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
                >
                  {showSecrets ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="lp-label">Live Key ID</label>
              <input
                value={liveKeyId}
                onChange={(e) => setLiveKeyId(e.target.value)}
                placeholder="rzp_live_..."
                className="lp-input font-mono text-xs"
              />
            </div>
            <div>
              <label className="lp-label">Live Key Secret</label>
              <input
                type={showSecrets ? 'text' : 'password'}
                value={liveKeySecret}
                onChange={(e) => setLiveKeySecret(e.target.value)}
                placeholder={status?.liveConfigured ? 'Saved (leave blank to keep)' : 'Enter live key secret'}
                className="lp-input font-mono text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Webhook Secret (Optional)</label>
              <input
                type={showSecrets ? 'text' : 'password'}
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
                placeholder={status?.webhookConfigured ? 'Saved (leave blank to keep)' : 'Enter webhook secret'}
                className="lp-input font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[var(--lp-muted)]">
              Secrets are encrypted with AES-256-GCM before storage and are never returned to the browser.
            </p>
            <Button type="submit" variant="primary" loading={saving} disabled={saving}>
              Save Razorpay Settings
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
