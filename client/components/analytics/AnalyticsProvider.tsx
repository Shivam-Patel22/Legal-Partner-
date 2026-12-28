'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import {
  getAnalyticsConsent,
  setAnalyticsConsent,
  trackPageView,
  trackBackendFunnelStep,
  reportFrontendError,
} from '@/lib/analytics';

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);
  const pageEnteredAtRef = useRef<number>(Date.now());
  const [consent, setConsent] = useState<'granted' | 'denied' | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setConsent(getAnalyticsConsent());
  }, []);

  // Track SPA route changes without duplicate page_view events
  useEffect(() => {
    if (!pathname) return;
    if (lastTrackedPathRef.current === pathname) return;

    // Record engagement time for the previous route
    if (lastTrackedPathRef.current !== null) {
      const duration = Math.min(3600000, Math.max(0, Date.now() - pageEnteredAtRef.current));
      if (duration >= 1000) {
        trackBackendFunnelStep('ENGAGEMENT', {
          path: lastTrackedPathRef.current,
          engagementMs: duration,
        });
      }
    }

    lastTrackedPathRef.current = pathname;
    pageEnteredAtRef.current = Date.now();
    trackPageView(pathname);
  }, [pathname]);

  // Global JS & unhandled promise error capture (filtered + 60s client-side deduplication)
  useEffect(() => {
    const reportedRecently = new Map<string, number>();
    const shouldReport = (msg: string) => {
      if (!msg || /^(Script error\.?|ResizeObserver loop|AbortError)/i.test(msg)) return false;
      const now = Date.now();
      const last = reportedRecently.get(msg);
      if (last && now - last < 60_000) return false;
      reportedRecently.set(msg, now);
      return true;
    };

    const onError = (event: ErrorEvent) => {
      if (!event.message || !shouldReport(event.message)) return;
      reportFrontendError(event.message, {
        severity: 'CRITICAL',
        stack: event.error instanceof Error ? event.error.stack : undefined,
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : typeof event.reason === 'string'
          ? event.reason
          : 'Unhandled Promise Rejection';
      if (!shouldReport(reason)) return;
      reportFrontendError(reason, {
        severity: 'WARNING',
        stack: event.reason instanceof Error ? event.reason.stack : undefined,
      });
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  const handleConsent = (choice: 'granted' | 'denied') => {
    setAnalyticsConsent(choice);
    setConsent(choice);
  };

  return (
    <>
      {GA_MEASUREMENT_ID && consent === 'granted' && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
            crossOrigin="anonymous"
          />
          <Script id="lp-ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}', {
                send_page_view: false,
                anonymize_ip: true
              });
            `}
          </Script>
        </>
      )}

      {children}

      {mounted && consent === null && (
        <aside
          aria-label="Analytics consent"
          className="fixed bottom-4 left-4 right-4 sm:left-auto z-50 sm:max-w-sm rounded-2xl border border-[#DCD8D1] bg-[#F7F4EF] p-4 shadow-[0_14px_34px_-12px_rgba(8,8,8,0.18)] text-[#080808]"
        >
          <p className="text-[13px] font-semibold">Analytics &amp; Privacy</p>
          <p className="text-[12px] text-[#414141] mt-1 leading-relaxed">
            We use privacy-safe analytics to improve service discovery and platform reliability. No personal data is shared.
          </p>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleConsent('denied')}
              className="rounded-full border border-[#080808] px-3.5 py-1.5 text-[12px] font-medium text-[#080808] hover:bg-[#080808]/5 transition-colors"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => handleConsent('granted')}
              className="rounded-full bg-[#080808] px-3.5 py-1.5 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#242424] transition-colors"
            >
              Accept Analytics
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
