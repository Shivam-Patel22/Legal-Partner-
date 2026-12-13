'use client';

import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function HowItWorks() {
  const { howItWorks } = HOMEPAGE_CONTENT;

  return (
    <section id="how-it-works" className="w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]">
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <FadeInSection className="flex flex-col gap-[12px] max-w-[720px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {howItWorks.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-text)]">
            {howItWorks.titleLead}{' '}
            <em className="italic text-[var(--lp-primary)]">{howItWorks.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-muted)] lp-font-sans">
            {howItWorks.subtitle}
          </p>
        </FadeInSection>

        <ol className="flex flex-col border-t border-[var(--lp-border)] pt-[8px]">
          {howItWorks.steps.map((step) => (
            <FadeInSection key={step.number}>
              <li className="border-b border-[var(--lp-border)] py-[16px] grid grid-cols-1 md:grid-cols-12 gap-[12px] md:gap-[16px] items-baseline">
                <span className="md:col-span-2 lp-font-serif italic text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-primary)]">
                  {step.number}
                </span>
                <h3 className="md:col-span-4 lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-text)]">
                  {step.title}
                </h3>
                <p className="md:col-span-6 text-[15px] leading-[1.65] text-[var(--lp-muted)] lp-font-sans">
                  {step.description}
                </p>
              </li>
            </FadeInSection>
          ))}
        </ol>
      </div>
    </section>
  );
}
