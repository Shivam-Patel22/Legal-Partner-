'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { loadRazorpayScript } from '@/lib/loadRazorpay';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface StatusData {
  activeMode: 'test' | 'live';
  activeConfigured: boolean;
}

interface VerifiedReceipt {
  orderId: string;
  paymentId: string;
  amount: number;
  mode: 'test' | 'live';
}

export default function PaymentTestPage() {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);
  const [amount, setAmount] = useState('1');
  const [description, setDescription] = useState('My Legal Team — Gateway Verification');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<VerifiedReceipt | null>(null);

  useEffect(() => {
    apiClient<StatusData>('/payments/razorpay/status')
      .then((res) => {
        if (res.success && res.data) {
          setIsAuthed(true);
          setStatus(res.data);
        } else {
          setIsAuthed(false);
        }
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 100000) {
      setError('Enter an amount between ₹1 and ₹100,000.');
      return;
    }

    setError(null);
    setReceipt(null);
    setBusy(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError('Unable to load Razorpay Checkout. Check your internet connection.');
        return;
      }

      const orderRes = await apiClient<{
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
        mode: 'test' | 'live';
        prefill?: { name?: string; email?: string };
      }>('/payments/razorpay/test-order', {
        method: 'POST',
        body: JSON.stringify({ amount: numericAmount, description: description.trim() }),
      });

      if (!orderRes.success || !orderRes.data) {
        setError(orderRes.error?.message || 'Unable to create Razorpay order.');
        return;
      }

      const ord = orderRes.data;
      const rzp = new window.Razorpay({
        key: ord.keyId,
        amount: ord.amount,
        currency: ord.currency,
        name: 'My Legal Team',
        description: description.trim() || `Gateway Check (${ord.mode.toUpperCase()})`,
        order_id: ord.orderId,
        prefill: ord.prefill,
        theme: { color: '#080808' },
        handler: async (response) => {
          const verifyRes = await apiClient<{
            verified: boolean;
            orderId: string;
            paymentId: string;
            mode: 'test' | 'live';
          }>('/payments/razorpay/test-verify', {
            method: 'POST',
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              mode: ord.mode,
            }),
          });
          if (verifyRes.success && verifyRes.data?.verified) {
            setReceipt({
              orderId: verifyRes.data.orderId,
              paymentId: verifyRes.data.paymentId,
              amount: numericAmount,
              mode: verifyRes.data.mode,
            });
          } else {
            setError(verifyRes.error?.message || 'Payment signature verification failed.');
          }
          setBusy(false);
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
      rzp.open();
    } catch {
      setError('Unable to initiate Razorpay Checkout.');
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />
      <main className="flex-1 max-w-lg w-full mx-auto px-5 py-14 space-y-6">
        <Card className="p-6 sm:p-8 space-y-5 bg-[var(--lp-background)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Razorpay Payment Test</h1>
              <p className="text-xs text-[var(--lp-muted)]">
                Verify live or test checkout with server-side HMAC signature verification.
              </p>
            </div>
            {status && (
              <StatusBadge tone={status.activeConfigured ? 'accent' : 'highlight'}>
                {status.activeMode.toUpperCase()} MODE
              </StatusBadge>
            )}
          </div>

          {checkingAuth ? (
            <p className="text-xs text-[var(--lp-muted)]">Checking session and gateway status...</p>
          ) : !isAuthed ? (
            <div className="space-y-3 text-xs">
              <p className="text-[var(--lp-text)]">Please sign in to run a verified Razorpay checkout test.</p>
              <Link href="/auth/login?redirect=/payment-test">
                <Button variant="primary" className="w-full">Sign In to Continue</Button>
              </Link>
            </div>
          ) : !status?.activeConfigured ? (
            <p className="text-xs font-semibold text-amber-700">
              Razorpay keys are not configured for the active mode yet. Add them in Admin → Settings → Razorpay Payment Gateway.
            </p>
          ) : (
            <form onSubmit={handlePay} className="space-y-4">
              {error && (
                <div role="alert" className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="lp-label" htmlFor="test-amount">Amount (INR)</label>
                <input
                  id="test-amount"
                  type="number"
                  min={1}
                  max={100000}
                  step="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="lp-input"
                />
              </div>

              <div>
                <label className="lp-label" htmlFor="test-desc">Description</label>
                <input
                  id="test-desc"
                  type="text"
                  maxLength={120}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="lp-input"
                />
              </div>

              <Button type="submit" variant="primary" loading={busy} disabled={busy} className="w-full py-3">
                <CreditCard className="w-4 h-4" />
                {status.activeMode === 'live'
                  ? `Pay ₹${amount || '1'} (Live Mode)`
                  : `Pay ₹${amount || '1'} (Test Mode)`}
              </Button>

              <p className="text-[11px] text-[var(--lp-muted)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--lp-accent)] shrink-0" />
                Secured by Razorpay Checkout &amp; backend HMAC-SHA256 verification.
              </p>
            </form>
          )}

          {receipt && (
            <div className="p-4 rounded-xl border border-[var(--lp-accent)] bg-[var(--lp-surface)]/50 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[var(--lp-accent)]">
                <CheckCircle2 className="w-4 h-4" />
                Payment Verified ({receipt.mode.toUpperCase()} Mode)
              </div>
              <p>Amount: <strong>INR {receipt.amount}</strong></p>
              <p className="font-mono break-all">Payment ID: {receipt.paymentId}</p>
              <p className="font-mono break-all">Order ID: {receipt.orderId}</p>
            </div>
          )}
        </Card>
      </main>
      <CustomFooter />
    </div>
  );
}
