'use client';

import { ChevronDown } from 'lucide-react';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function FAQ() {
  const { faq } = HOMEPAGE_CONTENT;

  return (
    <section id="faq" className="w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]">
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <FadeInSection className="flex flex-col gap-[12px] max-w-[720px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {faq.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-text)]">
            {faq.titleLead}{' '}
            <em className="italic text-[var(--lp-primary)]">{faq.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-muted)] lp-font-sans">
            {faq.subtitle}
          </p>
        </FadeInSection>

        <FadeInSection className="flex flex-col gap-[12px] pt-[16px]">
          {faq.items.map((item, index) => (
            <details
              key={item.question}
              open={index === 0}
              className="group lp-card rounded-[3px]"
            >
              <summary className="list-none cursor-pointer p-[16px] flex items-center justify-between gap-[16px] text-left lp-focus rounded-[3px]">
                <span className="text-[16px] leading-[1.7] font-bold text-[var(--lp-text)] lp-font-sans">
                  {item.question}
                </span>
                <span
                  aria-hidden="true"
                  className="w-[28px] h-[28px] rounded-[3px] bg-[var(--lp-inverse)] border border-[var(--lp-border)] flex items-center justify-center shrink-0 text-[var(--lp-primary)] transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none motion-reduce:group-open:rotate-0"
                >
                  <ChevronDown className="w-[16px] h-[16px]" />
                </span>
              </summary>
              <div className="px-[16px] pb-[16px] pt-[12px] border-t border-[var(--lp-border)] text-[15px] leading-[1.65] text-[var(--lp-muted)] lp-font-sans">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </FadeInSection>
      </div>
    </section>
  );
}
