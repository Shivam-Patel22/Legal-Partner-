'use client';

import { useEffect, useState, useCallback } from 'react';
import { Download, Loader2, RefreshCw, CreditCard } from 'lucide-react';
import { apiClient, getApiBaseUrl } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';
import {
  formatCurrencyAmount,
  formatPaymentDateTime,
  type SubscriptionTransactionView,
} from './PaymentResultCard';

interface ActiveSubscription {
  planKey: string;
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  effectiveStatus: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  startDate: string;
  endDate: string;
  lastTransactionId: string;
}

function getTone(status: string): 'accent' | 'highlight' | 'inverse' | 'neutral' {
  switch (status) {
    case 'SUCCESS':
    case 'ACTIVE':
      return 'accent';
    case 'PENDING':
    case 'CREATED':
      return 'highlight';
    case 'FAILED':
    case 'EXPIRED':
      return 'inverse';
    default:
      return 'neutral';
  }
}

export function PaymentHistoryPanel() {
  const [subscription, setSubscription] = useState<ActiveSubscription | null>(null);
  const [transactions, setTransactions] = useState<SubscriptionTransactionView[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [subRes, histRes] = await Promise.all([
        apiClient<ActiveSubscription | null>('/payments/subscription/me'),
        apiClient<SubscriptionTransactionView[]>('/payments/history'),
      ]);
      if (subRes.success) {
        setSubscription(subRes.data || null);
      }
      if (histRes.success && Array.isArray(histRes.data)) {
        setTransactions(histRes.data);
      }
    } catch {
      setError('Unable to load subscription payment history right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDownloadInvoice = async (tx: SubscriptionTransactionView) => {
    if (downloadingId) return;
    setDownloadingId(tx.transactionId);
    setError(null);
    try {
      const response = await fetch(
        `${getApiBaseUrl()}/payments/invoice/${encodeURIComponent(tx.transactionId)}`,
        { credentials: 'include' }
      );
      if (!response.ok) {
        setError('Unable to download invoice PDF for this transaction.');
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${tx.invoiceNumber || tx.transactionId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Invoice download failed. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <Card className="p-6 space-y-5 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[var(--lp-accent)]" />
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
            Subscription &amp; Payment History
          </h3>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-border)] px-3 py-1.5 text-xs font-semibold text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)] transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {subscription && (
        <div className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lp-muted)]">
              Current Subscription
            </p>
            <p className="text-base font-bold text-[var(--lp-inverse)]">
              {subscription.planName}{' '}
              <span className="text-xs font-medium text-[var(--lp-muted)]">
                ({subscription.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'})
              </span>
            </p>
            <p className="text-xs text-[var(--lp-muted)]">
              Active since {formatPaymentDateTime(subscription.startDate)} · Valid until{' '}
              {formatPaymentDateTime(subscription.endDate)}
            </p>
          </div>
          <StatusBadge tone={getTone(subscription.effectiveStatus)}>
            {subscription.effectiveStatus}
          </StatusBadge>
        </div>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[var(--lp-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading payment history...
        </div>
      ) : transactions.length === 0 ? (
        <p className="text-sm text-[var(--lp-muted)] py-4">
          No subscription payment transactions recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)] uppercase tracking-wider">
                <th className="py-2.5 pr-3 font-semibold">Transaction ID</th>
                <th className="py-2.5 px-3 font-semibold">Plan</th>
                <th className="py-2.5 px-3 font-semibold">Amount</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Method</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 pl-3 font-semibold text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lp-border)]/70">
              {transactions.map((tx) => (
                <tr key={tx.transactionId} className="hover:bg-[var(--lp-surface)]/50">
                  <td className="py-3 pr-3 font-mono font-semibold text-[var(--lp-inverse)] whitespace-nowrap">
                    {tx.transactionId}
                  </td>
                  <td className="py-3 px-3 text-[var(--lp-inverse)] whitespace-nowrap">
                    {tx.planName}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[var(--lp-inverse)] whitespace-nowrap">
                    {formatCurrencyAmount(tx.totalAmount, tx.currency)}
                  </td>
                  <td className="py-3 px-3 text-[var(--lp-muted)] whitespace-nowrap">
                    {formatPaymentDateTime(tx.paidAt || tx.createdAt)}
                  </td>
                  <td className="py-3 px-3 text-[var(--lp-muted)] whitespace-nowrap">
                    {tx.paymentMethod || '—'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <StatusBadge tone={getTone(tx.status)}>
                      {tx.status === 'SUCCESS' ? 'PAID' : tx.status}
                    </StatusBadge>
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    {tx.status === 'SUCCESS' ? (
                      <button
                        type="button"
                        onClick={() => void handleDownloadInvoice(tx)}
                        disabled={downloadingId === tx.transactionId}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 text-[11px] font-semibold text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)] disabled:opacity-60"
                      >
                        {downloadingId === tx.transactionId ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Download className="w-3 h-3" />
                        )}
                        PDF
                      </button>
                    ) : (
                      <span className="text-[var(--lp-muted)]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
