'use client';

import { Check } from 'lucide-react';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function DarkFeatureBand() {
  const { confidentialityBand } = HOMEPAGE_CONTENT;

  return (
    <section
      aria-label="Confidentiality architecture"
      className="w-full bg-[var(--lp-inverse)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px]">
        <FadeInSection className="grid grid-cols-1 lg:grid-cols-12 gap-[16px] items-start">
          <div className="lg:col-span-6 flex flex-col gap-[12px]">
            <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
              {confidentialityBand.sectionLabel}
            </p>
            <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-text)]">
              {confidentialityBand.titleLead}{' '}
              <em className="italic text-[var(--lp-primary)]">{confidentialityBand.titleEmphasis}</em>
            </h2>
            <div>
              <span className="inline-flex items-center gap-[8px] rounded-full border border-[var(--lp-accent)] px-[12px] py-[4px] text-[14px] font-bold text-[var(--lp-accent)] lp-font-sans">
                <Check className="w-[14px] h-[14px]" aria-hidden="true" />
                {confidentialityBand.statusText}
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-[16px]">
            <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
              {confidentialityBand.body}
            </p>

            <ul className="flex flex-col gap-[10px] border-t border-[var(--lp-border)] pt-[16px]">
              {confidentialityBand.points.map((point) => (
                <li key={point} className="flex items-start gap-[10px] text-[15px] leading-[1.65] text-[var(--lp-text)] lp-font-sans">
                  <span className="mt-[4px] shrink-0 text-[var(--lp-accent)]" aria-hidden="true">
                    <Check className="w-[16px] h-[16px]" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </FadeInSection>
      </div>
    </section>
  );
}
