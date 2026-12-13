'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function ComparisonTable() {
  const { comparison } = HOMEPAGE_CONTENT;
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
      id="comparison"
      className="marketing-scroll-section w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <div data-reveal className="flex flex-col gap-[12px] max-w-[720px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {comparison.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            {comparison.titleLead}{' '}
            <em className="italic text-[var(--lp-primary-highlight)]">{comparison.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
            {comparison.subtitle}
          </p>
        </div>

        <div data-reveal className="pt-[16px]">
          {/* Desktop Table */}
          <div className="hidden md:block lp-card rounded-[22px] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--lp-border)] bg-[var(--lp-inverse)]">
                  <th scope="col" className="py-[14px] px-[16px] text-[14px] font-bold text-[var(--lp-on-inverse)] lp-font-sans w-1/4">
                    Area
                  </th>
                  <th scope="col" className="py-[14px] px-[16px] text-[14px] font-bold text-[var(--lp-on-inverse)] lp-font-sans w-[37.5%]">
                    {comparison.leftColumn}
                  </th>
                  <th scope="col" className="py-[14px] px-[16px] text-[14px] font-bold text-[var(--lp-on-inverse)] lp-font-sans w-[37.5%]">
                    {comparison.rightColumn}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lp-border)]">
                {comparison.rows.map((row) => (
                  <tr key={row.topic}>
                    <th scope="row" className="py-[16px] px-[16px] text-[14px] font-bold text-[var(--lp-inverse)] lp-font-sans align-top">
                      {row.topic}
                    </th>
                    <td className="py-[16px] px-[16px] text-[15px] leading-[1.65] text-[var(--lp-muted)] lp-font-sans align-top">
                      {row.generic}
                    </td>
                    <td className="py-[16px] px-[16px] text-[15px] leading-[1.65] text-[var(--lp-inverse)] lp-font-sans align-top">
                      {row.platform}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden flex flex-col gap-[16px]">
            {comparison.rows.map((row) => (
              <div key={row.topic} className="lp-card p-[16px] flex flex-col gap-[12px]">
                <h3 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
                  {row.topic}
                </h3>
                <div className="flex flex-col gap-[4px]">
                  <p className="text-[14px] font-bold text-[var(--lp-muted)] lp-font-sans">
                    {comparison.leftColumn}
                  </p>
                  <p className="text-[15px] leading-[1.65] text-[var(--lp-muted)] lp-font-sans">
                    {row.generic}
                  </p>
                </div>
                <div className="flex flex-col gap-[4px] pt-[12px] border-t border-[var(--lp-border)]">
                  <p className="text-[14px] font-bold text-[var(--lp-inverse)] lp-font-sans">
                    {comparison.rightColumn}
                  </p>
                  <p className="text-[15px] leading-[1.65] text-[var(--lp-inverse)] lp-font-sans">
                    {row.platform}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
