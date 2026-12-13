'use client';

import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { Check } from 'lucide-react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function ConfidentialityTimeline() {
  const { confidentialityTimeline } = HOMEPAGE_CONTENT;
  const [activeIndex, setActiveIndex] = useState(0);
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

  const activeStage = confidentialityTimeline.stages[activeIndex] || confidentialityTimeline.stages[0];
  const progressFraction = (activeIndex + 1) / confidentialityTimeline.stages.length;

  return (
    <section
      ref={rootRef}
      id="confidentiality-timeline"
      aria-label="Confidentiality and activity timeline"
      className="marketing-scroll-section w-full bg-[var(--lp-inverse)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[24px]">
        <div data-reveal className="flex flex-col gap-[12px] max-w-[760px]">
          <div className="flex flex-wrap items-center gap-[12px]">
            <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-on-inverse)] lp-font-sans">
              {confidentialityTimeline.sectionLabel}
            </p>
            <span className="lp-badge lp-badge-accent">
              {confidentialityTimeline.badge}
            </span>
          </div>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-on-inverse)]">
            {confidentialityTimeline.titleLead}{' '}
            <em className="italic text-[var(--lp-primary-highlight)]">
              {confidentialityTimeline.titleEmphasis}
            </em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-on-inverse)] lp-font-sans">
            {confidentialityTimeline.subtitle}
          </p>
        </div>

        <div data-reveal className="flex flex-col gap-[16px]">
          <div className="relative h-[2px] w-full bg-[var(--lp-text)] overflow-hidden">
            <div
              className="h-full bg-[var(--lp-primary-highlight)] transition-transform duration-300 origin-left motion-reduce:transition-none"
              style={{ transform: `scaleX(${progressFraction})` }}
            />
          </div>

          <div
            role="tablist"
            aria-label="Confidential introduction stages"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-[12px]"
          >
            {confidentialityTimeline.stages.map((stage, idx) => {
              const isActive = idx === activeIndex;
              const isCompleted = idx <= activeIndex;
              return (
                <button
                  key={stage.step}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(idx)}
                  className={`lp-focus text-left p-[14px] rounded-[3px] border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--lp-surface)] border-[var(--lp-primary-highlight)] text-[var(--lp-inverse)]'
                      : 'bg-transparent border-[var(--lp-text)] text-[var(--lp-on-inverse)] hover:border-[var(--lp-on-inverse)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-[8px] mb-[6px]">
                    <span
                      className={`lp-font-serif italic text-[24px] leading-none ${
                        isActive ? 'text-[var(--lp-primary-highlight)]' : 'text-[var(--lp-on-inverse)]'
                      }`}
                    >
                      {stage.step}
                    </span>
                    {isCompleted && (
                      <span
                        className="w-[18px] h-[18px] rounded-full bg-[var(--lp-surface)] text-[var(--lp-accent)] inline-flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <Check className="w-[12px] h-[12px]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[14px] font-bold leading-snug">{stage.title}</p>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            aria-live="polite"
            className="p-[20px] rounded-[3px] bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-inverse)] flex flex-col gap-[6px]"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
              Stage {activeStage.step} — {activeStage.title}
            </p>
            <p className="text-[16px] leading-[1.7] text-[var(--lp-inverse)]">
              {activeStage.description}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
