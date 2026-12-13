'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function HowItWorks() {
  const { howItWorks } = HOMEPAGE_CONTENT;
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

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

      mm.add('(prefers-reduced-motion: no-preference) and (min-width: 768px)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: listRef.current,
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: 0.6,
          },
        });
        tl.fromTo(
          '[data-line-horizontal]',
          { scaleX: 0, transformOrigin: 'left center' },
          { scaleX: 1, ease: 'none', duration: 1 }
        ).fromTo(
          '[data-step-num]',
          { opacity: 0.25 },
          { opacity: 1, stagger: 0.25, duration: 0.25, ease: 'power1.out' },
          0
        );
      });

      mm.add('(prefers-reduced-motion: no-preference) and (max-width: 767px)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: listRef.current,
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: 0.6,
          },
        });
        tl.fromTo(
          '[data-line-vertical]',
          { scaleY: 0, transformOrigin: 'top center' },
          { scaleY: 1, ease: 'none', duration: 1 }
        ).fromTo(
          '[data-step-num]',
          { opacity: 0.25 },
          { opacity: 1, stagger: 0.25, duration: 0.25, ease: 'power1.out' },
          0
        );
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
      id="how-it-works"
      className="marketing-scroll-section w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <div data-reveal className="flex flex-col gap-[12px] max-w-[720px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {howItWorks.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            {howItWorks.titleLead}{' '}
            <em className="italic text-[var(--lp-primary-highlight)]">{howItWorks.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
            {howItWorks.subtitle}
          </p>
        </div>

        <div ref={listRef} className="relative pt-[16px]">
          <div
            data-line-horizontal
            aria-hidden="true"
            className="hidden md:block absolute top-[44px] left-0 right-0 h-[1px] bg-[var(--lp-primary-highlight)] pointer-events-none"
          />
          <div
            data-line-vertical
            aria-hidden="true"
            className="md:hidden absolute top-[16px] bottom-[16px] left-[16px] w-[1px] bg-[var(--lp-primary-highlight)] pointer-events-none"
          />

          <ol className="relative grid grid-cols-1 md:grid-cols-4 gap-[16px]">
            {howItWorks.steps.map((step) => (
              <li
                key={step.number}
                data-reveal
                className="lp-card h-full p-[16px] flex flex-col gap-[12px]"
              >
                <span
                  data-step-num
                  className="lp-font-serif italic text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-primary-highlight)]"
                >
                  {step.number}
                </span>
                <h3 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
                  {step.title}
                </h3>
                <p className="text-[15px] leading-[1.65] text-[var(--lp-text)] lp-font-sans">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
