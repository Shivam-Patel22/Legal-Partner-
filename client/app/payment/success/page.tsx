'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Download, Loader2 } from 'lucide-react';
import { apiClient, getApiBaseUrl } from '@/lib/api';
import {
  PaymentResultCard,
  formatCurrencyAmount,
  formatPaymentDateTime,
  type SubscriptionTransactionView,
} from '@/components/payment/PaymentResultCard';

function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transactionId = searchParams.get('transactionId') || '';

  const [tx, setTx] = useState<SubscriptionTransactionView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!transactionId) {
      setError('No transaction reference was provided. Please check your dashboard payment history.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    apiClient<{ transaction: SubscriptionTransactionView }>(
      `/payments/status/${encodeURIComponent(transactionId)}`
    )
      .then((res) => {
        if (cancelled) return;
        if (!res.success || !res.data?.transaction) {
          setError(
            res.error?.message ||
              'Unable to verify this transaction right now. Please check your dashboard.'
          );
          return;
        }
        const verifiedTx = res.data.transaction;
        // Never display a success screen unless backend confirms SUCCESS
        if (verifiedTx.status === 'PENDING' || verifiedTx.status === 'CREATED') {
          router.replace(`/payment/pending?transactionId=${encodeURIComponent(transactionId)}`);
          return;
        }
        if (verifiedTx.status === 'FAILED') {
          router.replace(`/payment/failed?transactionId=${encodeURIComponent(transactionId)}`);
          return;
        }
        if (verifiedTx.status === 'CANCELLED') {
          router.replace(`/payment/cancelled?transactionId=${encodeURIComponent(transactionId)}`);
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

  const handleDownloadInvoice = async () => {
    if (!tx || downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(
        `${getApiBaseUrl()}/payments/invoice/${encodeURIComponent(tx.transactionId)}`,
        { credentials: 'include' }
      );
      if (!response.ok) {
        setError('Invoice PDF is not available yet. Please try again in a moment.');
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
      setError('Unable to download invoice PDF right now.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <PaymentResultCard
        status="PENDING"
        heading="Verifying Payment..."
        description="Please wait while we confirm your transaction status with our server."
        details={transactionId ? [{ label: 'Transaction ID', value: transactionId }] : []}
        actions={
          <div className="inline-flex items-center gap-2 text-[14px] text-[#5C5A55]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking server verification
          </div>
        }
      />
    );
  }

  if (!tx) {
    return (
      <PaymentResultCard
        status="PENDING"
        heading="Verification Needed"
        description={
          error ||
          'We could not verify this payment on the server. Please check your dashboard before retrying.'
        }
        details={transactionId ? [{ label: 'Transaction ID', value: transactionId }] : []}
        actions={
          <>
            <Link
              href="/workspace"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-3 text-[14px] font-semibold hover:bg-[#1f1f1f] transition-colors"
            >
              Go to Dashboard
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

  const details = [
    { label: 'Amount Paid', value: formatCurrencyAmount(tx.totalAmount, tx.currency) },
    {
      label: 'Plan',
      value: `${tx.planName} (${tx.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'})`,
    },
    { label: 'Payment Status', value: 'PAID' },
    { label: 'Transaction ID', value: tx.transactionId },
    { label: 'Payment Date & Time', value: formatPaymentDateTime(tx.paidAt || tx.verifiedAt) },
    ...(tx.paymentMethod ? [{ label: 'Payment Method', value: tx.paymentMethod }] : []),
    ...(tx.subscriptionStartDate
      ? [{ label: 'Subscription Activated', value: formatPaymentDateTime(tx.subscriptionStartDate) }]
      : []),
    ...(tx.subscriptionEndDate
      ? [{ label: 'Subscription Expiry', value: formatPaymentDateTime(tx.subscriptionEndDate) }]
      : []),
  ];

  return (
    <PaymentResultCard
      status="SUCCESS"
      heading="Payment Successful!"
      description="Your payment has been received successfully. Your subscription is now active."
      details={details}
      notice={
        error ? (
          <p className="text-[13px] text-center text-[#A62626] font-medium">{error}</p>
        ) : undefined
      }
      actions={
        <>
          <Link
            href="/workspace"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-3 text-[14px] font-semibold hover:bg-[#1f1f1f] transition-colors"
          >
            Go to Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={handleDownloadInvoice}
            disabled={downloading}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#080808] text-[#080808] px-6 py-3 text-[14px] font-semibold hover:bg-[#080808] hover:text-[#FFFFFF] transition-colors disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Download Invoice
          </button>
        </>
      }
    />
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <PaymentResultCard
          status="PENDING"
          heading="Loading Payment Details..."
          description="Please wait while we retrieve your verified payment information."
          details={[]}
          actions={<Loader2 className="w-5 h-5 animate-spin text-[#5C5A55]" />}
        />
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
