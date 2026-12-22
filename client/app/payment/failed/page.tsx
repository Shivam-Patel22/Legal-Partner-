'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, RotateCcw } from 'lucide-react';
import { apiClient } from '@/lib/api';
import {
  PaymentResultCard,
  formatCurrencyAmount,
  formatPaymentDateTime,
  type SubscriptionTransactionView,
} from '@/components/payment/PaymentResultCard';

function PaymentFailedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transactionId = searchParams.get('transactionId') || '';
  const planParam = searchParams.get('plan') || '';
  const cycleParam = searchParams.get('cycle') === 'yearly' ? 'yearly' : 'monthly';

  const [tx, setTx] = useState<SubscriptionTransactionView | null>(null);
  const [loading, setLoading] = useState(Boolean(transactionId));

  useEffect(() => {
    if (!transactionId) return;
    let cancelled = false;
    apiClient<{ transaction: SubscriptionTransactionView }>(
      `/payments/status/${encodeURIComponent(transactionId)}`
    )
      .then((res) => {
        if (cancelled || !res.success || !res.data?.transaction) return;
        const verifiedTx = res.data.transaction;
        if (verifiedTx.status === 'SUCCESS') {
          router.replace(`/payment/success?transactionId=${encodeURIComponent(transactionId)}`);
          return;
        }
        if (verifiedTx.status === 'PENDING' || verifiedTx.status === 'CREATED') {
          router.replace(`/payment/pending?transactionId=${encodeURIComponent(transactionId)}`);
          return;
        }
        setTx(verifiedTx);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [transactionId, router]);

  if (loading) {
    return (
      <PaymentResultCard
        status="PENDING"
        heading="Checking Payment Status..."
        description="Please wait while we verify this transaction."
        details={transactionId ? [{ label: 'Transaction ID', value: transactionId }] : []}
        actions={<Loader2 className="w-5 h-5 animate-spin text-[#5C5A55]" />}
      />
    );
  }

  const retryPlan = tx?.planKey || planParam;
  const retryCycle = tx?.billingCycle || cycleParam;
  const retryHref = retryPlan
    ? `/providers/pricing?plan=${encodeURIComponent(retryPlan)}&cycle=${encodeURIComponent(retryCycle)}`
    : '/providers/pricing';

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
    ...(tx ? [{ label: 'Attempted Amount', value: formatCurrencyAmount(tx.totalAmount, tx.currency) }] : []),
    ...(tx?.createdAt ? [{ label: 'Date & Time', value: formatPaymentDateTime(tx.createdAt) }] : []),
    { label: 'Payment Status', value: 'FAILED' },
    ...(tx?.failureReason ? [{ label: 'Reason', value: tx.failureReason }] : []),
  ];

  return (
    <PaymentResultCard
      status="FAILED"
      heading="Payment Failed"
      description="Unfortunately, your payment could not be completed. No subscription has been activated."
      details={details}
      actions={
        <>
          <Link
            href={retryHref}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-3 text-[14px] font-semibold hover:bg-[#1f1f1f] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Try Again
          </Link>
          <Link
            href="/workspace"
            className="inline-flex items-center justify-center rounded-full border border-[#080808] text-[#080808] px-6 py-3 text-[14px] font-semibold hover:bg-[#080808] hover:text-[#FFFFFF] transition-colors"
          >
            Back to Dashboard
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full border border-[#DCD8D1] text-[#414141] px-6 py-3 text-[14px] font-semibold hover:border-[#080808] hover:text-[#080808] transition-colors"
          >
            Contact Support
          </Link>
        </>
      }
    />
  );
}

export default function PaymentFailedPage() {
  return (
    <Suspense
      fallback={
        <PaymentResultCard
          status="FAILED"
          heading="Payment Failed"
          description="Loading transaction details..."
          details={[]}
          actions={<Loader2 className="w-5 h-5 animate-spin text-[#5C5A55]" />}
        />
      }
    >
      <PaymentFailedContent />
    </Suspense>
  );
}
