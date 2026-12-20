'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { reportFrontendError } from '@/lib/analytics';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportFrontendError(error.message || 'Application rendering error', {
      severity: 'CRITICAL',
      stack: error.stack,
    });
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F4EF] px-5 text-[#080808]">
      <div className="max-w-md w-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 text-center space-y-4">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
          Something went wrong
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.02em]">
          We encountered an unexpected error
        </h1>
        <p className="text-[14px] text-[#414141] leading-relaxed">
          Our monitoring system has been notified. Please try refreshing the page or return to the homepage.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium hover:bg-[#242424] transition-colors"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-full border border-[#080808] text-[#080808] px-5 py-2.5 text-[14px] font-medium hover:bg-[#080808]/5 transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
