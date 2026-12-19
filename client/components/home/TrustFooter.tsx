import Link from 'next/link';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { getVerifiedClaims } from '@/content/claims';

export function TrustFooter() {
  const verifiedClaims = getVerifiedClaims();

  return (
    <footer className="w-full bg-[#142033] dark:bg-[#070C16] text-white py-[64px] lp-font-sans">
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] pb-[16px] border-b border-[var(--lp-text)]">
          <Link
            href="/"
            className="inline-flex items-center rounded-lg bg-white/95 px-2.5 py-1.5 lp-focus w-fit"
            title={HOMEPAGE_CONTENT.brandName}
          >
            <img
              src="/brand/my-legal-team-high-resolution-logo.png"
              alt="MY LEGAL TEAM"
              className="w-[155px] sm:w-[175px] h-auto object-contain"
            />
          </Link>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-[16px]">
            {HOMEPAGE_CONTENT.footer.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="lp-link-inverse lp-focus text-[14px] font-bold rounded-[3px]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={HOMEPAGE_CONTENT.nav.signInHref}
              className="lp-link-inverse lp-focus text-[14px] font-bold rounded-[3px]"
            >
              {HOMEPAGE_CONTENT.nav.signInLabel}
            </Link>
            <Link
              href={HOMEPAGE_CONTENT.nav.requestAccessHref}
              className="lp-btn-on-inverse marketing-primary-button lp-focus"
            >
              {HOMEPAGE_CONTENT.nav.requestAccessLabel}
            </Link>
          </nav>
        </div>

        {verifiedClaims.length > 0 && (
          <div className="flex flex-wrap gap-[12px]">
            {verifiedClaims.map((claim) => (
              <span
                key={claim.id}
                className="px-[12px] py-[4px] rounded-full bg-[var(--lp-surface)] border border-[var(--lp-accent)] text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-accent)]"
              >
                {claim.label}
              </span>
            ))}
          </div>
        )}

        <p className="text-[15px] leading-[1.65] text-[var(--lp-on-inverse)] max-w-[72ch]">
          {HOMEPAGE_CONTENT.footer.disclaimer}
        </p>

        <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-on-inverse)]">
          {HOMEPAGE_CONTENT.footer.copyright}
        </p>
      </div>
    </footer>
  );
}
