'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { getVerifiedClaims } from '@/content/claims';

interface TrustFooterProps {
  animateReveal?: boolean;
}

export function TrustFooter({ animateReveal = false }: TrustFooterProps) {
  const verifiedClaims = getVerifiedClaims();
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!animateReveal) return;
      const cleanupFocus = attachFocusReveal(rootRef.current);
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-reveal]', {
          opacity: 0,
          y: 24,
          duration: 0.8,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
        });
      });

      return () => {
        cleanupFocus();
        mm.revert();
      };
    },
    { scope: rootRef, dependencies: [animateReveal] }
  );

  return (
    <footer
      ref={rootRef}
      className="w-full bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] py-[64px] lp-font-sans"
    >
      <div data-reveal className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] pb-[16px] border-b border-[var(--lp-text)]">
          <Link
            href="/"
            className="lp-link-inverse lp-focus text-[16px] font-bold rounded-[3px]"
          >
            {HOMEPAGE_CONTENT.brandName}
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
