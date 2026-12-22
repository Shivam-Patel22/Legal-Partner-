'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import {
  PaymentResultCard,
  type SubscriptionTransactionView,
} from '@/components/payment/PaymentResultCard';

function PaymentCancelledContent() {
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

    // Confirm actual status with backend before presenting cancelled
    apiClient<{ transaction: SubscriptionTransactionView }>(
      `/payments/cancel/${encodeURIComponent(transactionId)}`,
      { method: 'POST' }
    )
      .then((res) => {
        if (cancelled || !res.success || !res.data?.transaction) return;
        const confirmed = res.data.transaction;
        if (confirmed.status === 'SUCCESS') {
          router.replace(`/payment/success?transactionId=${encodeURIComponent(transactionId)}`);
          return;
        }
        if (confirmed.status === 'PENDING' || confirmed.status === 'CREATED') {
          router.replace(`/payment/pending?transactionId=${encodeURIComponent(transactionId)}`);
          return;
        }
        setTx(confirmed);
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
        heading="Confirming Cancellation..."
        description="Please wait while we verify your transaction status with our server."
        details={transactionId ? [{ label: 'Transaction ID', value: transactionId }] : []}
        actions={<Loader2 className="w-5 h-5 animate-spin text-[#5C5A55]" />}
      />
    );
  }

  const restartPlan = tx?.planKey || planParam;
  const restartCycle = tx?.billingCycle || cycleParam;
  const continueHref = restartPlan
    ? `/providers/pricing?plan=${encodeURIComponent(restartPlan)}&cycle=${encodeURIComponent(restartCycle)}`
    : '/providers/pricing';

  const details = [
    ...(tx?.transactionId || transactionId
      ? [{ label: 'Reference ID', value: tx?.transactionId || transactionId }]
      : []),
    ...(tx?.planName
      ? [
          {
            label: 'Selected Plan',
            value: `${tx.planName} (${tx.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'})`,
          },
        ]
      : []),
    { label: 'Payment Status', value: 'CANCELLED' },
  ];

  return (
    <PaymentResultCard
      status="CANCELLED"
      heading="Payment Cancelled"
      description="You cancelled the payment before completing the transaction. No subscription has been activated."
      details={details}
      actions={
        <>
          <Link
            href={continueHref}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-3 text-[14px] font-semibold hover:bg-[#1f1f1f] transition-colors"
          >
            Continue to Payment
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/providers/pricing"
            className="inline-flex items-center justify-center rounded-full border border-[#080808] text-[#080808] px-6 py-3 text-[14px] font-semibold hover:bg-[#080808] hover:text-[#FFFFFF] transition-colors"
          >
            Back to Pricing
          </Link>
        </>
      }
    />
  );
}

export default function PaymentCancelledPage() {
  return (
    <Suspense
      fallback={
        <PaymentResultCard
          status="CANCELLED"
          heading="Payment Cancelled"
          description="Loading transaction details..."
          details={[]}
          actions={<Loader2 className="w-5 h-5 animate-spin text-[#5C5A55]" />}
        />
      }
    >
      <PaymentCancelledContent />
    </Suspense>
  );
}
