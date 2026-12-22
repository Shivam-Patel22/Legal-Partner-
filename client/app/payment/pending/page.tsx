'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, RefreshCw } from 'lucide-react';
import { apiClient } from '@/lib/api';
import {
  PaymentResultCard,
  formatCurrencyAmount,
  formatPaymentDateTime,
  type SubscriptionTransactionView,
} from '@/components/payment/PaymentResultCard';

function PaymentPendingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transactionId = searchParams.get('transactionId') || '';

  const [tx, setTx] = useState<SubscriptionTransactionView | null>(null);
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    if (!transactionId || checking) return;
    setChecking(true);
    setStatusMessage(null);
    try {
      const res = await apiClient<{ transaction: SubscriptionTransactionView }>(
        `/payments/status/${encodeURIComponent(transactionId)}`
      );
      if (!res.success || !res.data?.transaction) {
        setStatusMessage(res.error?.message || 'Unable to verify status right now. Please try again.');
        return;
      }
      const updated = res.data.transaction;
      setTx(updated);
      if (updated.status === 'SUCCESS') {
        router.replace(`/payment/success?transactionId=${encodeURIComponent(transactionId)}`);
        return;
      }
      if (updated.status === 'FAILED') {
        router.replace(`/payment/failed?transactionId=${encodeURIComponent(transactionId)}`);
        return;
      }
      if (updated.status === 'CANCELLED') {
        router.replace(`/payment/cancelled?transactionId=${encodeURIComponent(transactionId)}`);
        return;
      }
      setStatusMessage('Payment is still awaiting confirmation. Please check again shortly.');
    } finally {
      setChecking(false);
    }
  }, [transactionId, checking, router]);

  useEffect(() => {
    if (transactionId) {
      void checkStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactionId]);

  const details = [
    ...(tx?.transactionId || transactionId
      ? [{ label: 'Transaction ID', value: tx?.transactionId || transactionId }]
      : []),
    ...(tx?.planName
      ? [
          {
            label: 'Selected Plan',
            value: `${tx.planName} (${tx.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'})`,
          },
        ]
      : []),
    ...(tx ? [{ label: 'Amount', value: formatCurrencyAmount(tx.totalAmount, tx.currency) }] : []),
    ...(tx?.createdAt ? [{ label: 'Initiated On', value: formatPaymentDateTime(tx.createdAt) }] : []),
    { label: 'Payment Status', value: 'PENDING' },
  ];

  return (
    <PaymentResultCard
      status="PENDING"
      heading="Payment Processing"
      description="We are waiting for confirmation from your bank. Please do not make another payment while we verify this transaction."
      details={details}
      notice={
        statusMessage ? (
          <p className="text-[13px] text-center text-[#8F5B00] font-medium">{statusMessage}</p>
        ) : undefined
      }
      actions={
        <>
          <button
            type="button"
            onClick={() => void checkStatus()}
            disabled={!transactionId || checking}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-3 text-[14px] font-semibold hover:bg-[#1f1f1f] transition-colors disabled:opacity-60"
          >
            {checking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Check Payment Status
          </button>
          <Link
            href="/workspace"
            className="inline-flex items-center justify-center rounded-full border border-[#080808] text-[#080808] px-6 py-3 text-[14px] font-semibold hover:bg-[#080808] hover:text-[#FFFFFF] transition-colors"
          >
            Go to Dashboard
          </Link>
        </>
      }
    />
  );
}

export default function PaymentPendingPage() {
  return (
    <Suspense
      fallback={
        <PaymentResultCard
          status="PENDING"
          heading="Payment Processing"
          description="Loading transaction details..."
          details={[]}
          actions={<Loader2 className="w-5 h-5 animate-spin text-[#5C5A55]" />}
        />
      }
    >
      <PaymentPendingContent />
    </Suspense>
  );
}
