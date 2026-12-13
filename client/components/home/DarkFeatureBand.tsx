'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { Check } from 'lucide-react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function DarkFeatureBand() {
  const { confidentialityBand } = HOMEPAGE_CONTENT;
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
          stagger: 0.08,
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
      aria-label="Confidentiality architecture"
      className="w-full bg-[var(--lp-inverse)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[16px] items-start">
          <div data-reveal className="lg:col-span-6 flex flex-col gap-[12px]">
            <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-on-inverse)] lp-font-sans">
              {confidentialityBand.sectionLabel}
            </p>
            <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-on-inverse)]">
              {confidentialityBand.titleLead}{' '}
              <em className="italic text-[var(--lp-primary-highlight)]">{confidentialityBand.titleEmphasis}</em>
            </h2>
            <div>
              <span className="inline-flex items-center gap-[8px] rounded-full bg-[var(--lp-surface)] border border-[var(--lp-accent)] px-[12px] py-[4px] text-[14px] font-bold text-[var(--lp-accent)] lp-font-sans">
                <Check className="w-[14px] h-[14px]" aria-hidden="true" />
                {confidentialityBand.statusText}
              </span>
            </div>
          </div>

          <div data-reveal className="lg:col-span-6 flex flex-col gap-[16px]">
            <p className="text-[16px] leading-[1.7] text-[var(--lp-on-inverse)] lp-font-sans">
              {confidentialityBand.body}
            </p>

            <ul className="flex flex-col gap-[10px] border-t border-[var(--lp-text)] pt-[16px]">
              {confidentialityBand.points.map((point) => (
                <li key={point} className="flex items-start gap-[10px] text-[15px] leading-[1.65] text-[var(--lp-on-inverse)] lp-font-sans">
                  <span
                    className="mt-[4px] w-[18px] h-[18px] rounded-full bg-[var(--lp-surface)] inline-flex items-center justify-center shrink-0 text-[var(--lp-accent)]"
                    aria-hidden="true"
                  >
                    <Check className="w-[12px] h-[12px]" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
