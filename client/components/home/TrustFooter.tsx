'use client';

import Link from 'next/link';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { getVerifiedClaims } from '@/content/claims';

export function TrustFooter() {
  const verifiedClaims = getVerifiedClaims();

  return (
    <footer className="w-full bg-[#0B1220] py-12 px-4 sm:px-6 lg:px-8 text-[#94A3B8]">
      <div className="max-w-[1140px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#1E2D4A]">
          <Link
            href="/"
            className="font-serif text-lg font-semibold text-[#F8FAFC] hover:text-[#FF6B5B] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] rounded"
          >
            {HOMEPAGE_CONTENT.brandName}
          </Link>

          <div className="flex flex-wrap items-center gap-5 text-sm">
            <Link
              href={HOMEPAGE_CONTENT.nav.signInHref}
              className="text-[#CBD5E1] hover:text-[#F8FAFC] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] rounded"
            >
              {HOMEPAGE_CONTENT.nav.signInLabel}
            </Link>
            <Link
              href={HOMEPAGE_CONTENT.nav.requestAccessHref}
              className="text-[#FF6B5B] hover:text-[#FA5846] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] rounded"
            >
              {HOMEPAGE_CONTENT.nav.requestAccessLabel}
            </Link>
          </div>
        </div>

        {verifiedClaims.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {verifiedClaims.map((claim) => (
              <span
                key={claim.id}
                className="px-3 py-1 rounded-full bg-[#111B2E] border border-[#1E2D4A] text-xs text-[#CBD5E1]"
              >
                {claim.label}
              </span>
            ))}
          </div>
        )}

        <p className="text-sm text-[#94A3B8] leading-relaxed max-w-3xl">
          {HOMEPAGE_CONTENT.footer.disclaimer}
        </p>

        <p className="text-xs text-[#64748B]">
          {HOMEPAGE_CONTENT.footer.copyright}
        </p>
      </div>
    </footer>
  );
}
