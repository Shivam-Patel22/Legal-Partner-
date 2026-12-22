'use client';

import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Loader2, RefreshCw, Search } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';
import {
  formatCurrencyAmount,
  formatPaymentDateTime,
  type SubscriptionTransactionView,
} from '@/components/payment/PaymentResultCard';

interface AdminTransactionRow extends SubscriptionTransactionView {
  customerName: string;
  customerEmail: string;
}

function getTone(status: string): 'accent' | 'highlight' | 'inverse' | 'neutral' {
  switch (status) {
    case 'SUCCESS':
      return 'accent';
    case 'PENDING':
    case 'CREATED':
      return 'highlight';
    case 'FAILED':
      return 'inverse';
    default:
      return 'neutral';
  }
}

export function PaymentTransactionsSection() {
  const [rows, setRows] = useState<AdminTransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);

      const query = params.toString();
      const res = await apiClient<AdminTransactionRow[]>(
        `/payments/admin/transactions${query ? `?${query}` : ''}`
      );
      if (res.success && Array.isArray(res.data)) {
        setRows(res.data);
      } else {
        setError(res.error?.message || 'Unable to load payment transactions.');
      }
    } catch {
      setError('Unable to load payment transactions.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, fromDate, toDate]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  return (
    <Card className="p-6 space-y-5 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[var(--lp-accent)]" />
          <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
            Subscription Payment Transactions
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void loadTransactions()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-border)] px-3 py-1.5 text-xs font-semibold text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)] disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search TXN ID, plan, gateway ref"
            className="lp-input !h-9 !pl-8 !py-0 w-full text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="lp-input !h-9 !py-0 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="SUCCESS">SUCCESS (PAID)</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
          <option value="CANCELLED">CANCELLED</option>
          <option value="CREATED">CREATED</option>
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          aria-label="From date"
          className="lp-input !h-9 !py-0 text-xs"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          aria-label="To date"
          className="lp-input !h-9 !py-0 text-xs"
        />
      </div>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[var(--lp-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading transactions...
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-[var(--lp-muted)] py-4">
          No subscription payment transactions match the selected filters.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)] uppercase tracking-wider">
                <th className="py-2.5 pr-3 font-semibold">Transaction ID</th>
                <th className="py-2.5 px-3 font-semibold">Customer</th>
                <th className="py-2.5 px-3 font-semibold">Plan</th>
                <th className="py-2.5 px-3 font-semibold">Amount</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Method</th>
                <th className="py-2.5 px-3 font-semibold">Gateway Ref</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 pl-3 font-semibold">Failure Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lp-border)]/70">
              {rows.map((tx) => (
                <tr key={tx.transactionId} className="hover:bg-[var(--lp-surface)]/50">
                  <td className="py-3 pr-3 font-mono font-semibold text-[var(--lp-inverse)] whitespace-nowrap">
                    {tx.transactionId}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-semibold text-[var(--lp-inverse)]">{tx.customerName}</div>
                    <div className="text-[11px] text-[var(--lp-muted)]">{tx.customerEmail}</div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-[var(--lp-inverse)]">
                    {tx.planName}
                  </td>
                  <td className="py-3 px-3 font-semibold whitespace-nowrap text-[var(--lp-inverse)]">
                    {formatCurrencyAmount(tx.totalAmount, tx.currency)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-[var(--lp-muted)]">
                    {formatPaymentDateTime(tx.paidAt || tx.createdAt)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-[var(--lp-muted)]">
                    {tx.paymentMethod || '—'}
                  </td>
                  <td className="py-3 px-3 font-mono whitespace-nowrap text-[var(--lp-muted)]">
                    {tx.gatewayPaymentId || tx.gatewayOrderId || '—'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <StatusBadge tone={getTone(tx.status)}>
                      {tx.status === 'SUCCESS' ? 'PAID' : tx.status}
                    </StatusBadge>
                  </td>
                  <td className="py-3 pl-3 text-[var(--lp-muted)] max-w-[200px] truncate">
                    {tx.failureReason || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[11px] text-[var(--lp-muted)]">
        Read-only transaction log. Transactions are marked PAID only via verified server-side gateway confirmation or webhook signatures.
      </p>
    </Card>
  );
}
