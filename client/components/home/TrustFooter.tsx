'use client';

import Link from 'next/link';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { getVerifiedClaims } from '@/content/claims';

export function TrustFooter() {
  const verifiedClaims = getVerifiedClaims();

  return (
    <footer className="w-full bg-[#14213D] py-12 px-4 sm:px-6 lg:px-8 text-[#CBD5E1]">
      <div className="max-w-[1140px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#233862]">
          <Link
            href="/"
            className="font-sans text-base font-semibold text-[#F8FAFC] hover:text-[#F4EDE0] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0] rounded"
          >
            {HOMEPAGE_CONTENT.brandName}
          </Link>

          <div className="flex flex-wrap items-center gap-5 text-sm">
            {HOMEPAGE_CONTENT.footer.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[#CBD5E1] hover:text-[#F8FAFC] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0] rounded"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={HOMEPAGE_CONTENT.nav.signInHref}
              className="text-[#CBD5E1] hover:text-[#F8FAFC] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0] rounded"
            >
              {HOMEPAGE_CONTENT.nav.signInLabel}
            </Link>
            <Link
              href={HOMEPAGE_CONTENT.nav.requestAccessHref}
              className="text-[#F4EDE0] hover:text-[#FAF6F0] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0] rounded"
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
                className="px-3 py-1 rounded bg-[#1E2D4A] border border-[#233862] text-xs text-[#CBD5E1]"
              >
                {claim.label}
              </span>
            ))}
          </div>
        )}

        <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-3xl">
          {HOMEPAGE_CONTENT.footer.disclaimer}
        </p>

        <p className="text-xs text-[#94A3B8]">
          {HOMEPAGE_CONTENT.footer.copyright}
        </p>
      </div>
    </footer>
  );
}
