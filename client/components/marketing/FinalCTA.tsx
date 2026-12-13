'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function FinalCTA() {
  const { finalCta } = HOMEPAGE_CONTENT;
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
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
    { scope: rootRef }
  );

  return (
    <section
      ref={rootRef}
      aria-label="Get started"
      className="w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px]">
        <div
          data-reveal
          className="lp-card rounded-[22px] p-[24px] sm:p-[40px] flex flex-col lg:flex-row lg:items-center justify-between gap-[24px]"
        >
          <div className="flex flex-col gap-[12px] max-w-[660px]">
            <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
              {finalCta.sectionLabel}
            </p>
            <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
              {finalCta.titleLead}{' '}
              <em className="italic text-[var(--lp-primary-highlight)]">{finalCta.titleEmphasis}</em>
            </h2>
            <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
              {finalCta.description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[12px] shrink-0">
            <Link
              href={finalCta.primaryHref}
              className="lp-btn-primary marketing-primary-button lp-focus gap-[8px]"
            >
              <span>{finalCta.primaryLabel}</span>
              <ArrowRight className="w-[14px] h-[14px] marketing-arrow-icon" aria-hidden="true" />
            </Link>
            <Link
              href={finalCta.secondaryHref}
              className="lp-btn-secondary marketing-secondary-button lp-focus"
            >
              {finalCta.secondaryLabel}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
