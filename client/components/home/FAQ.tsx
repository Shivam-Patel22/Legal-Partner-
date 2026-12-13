'use client';

import { ChevronDown } from 'lucide-react';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function FAQ() {
  const { faq } = HOMEPAGE_CONTENT;

  return (
    <section id="faq" className="w-full bg-[#0E1628] border-b border-[#1E2D4A] py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-10">
        <FadeInSection className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {faq.sectionNumber} &mdash; FAQ
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {faq.title}
          </h2>
          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
            {faq.subtitle}
          </p>
        </FadeInSection>

        <FadeInSection className="space-y-3">
          {faq.items.map((item, index) => (
            <details
              key={item.question}
              open={index === 0}
              className="group rounded-xl bg-[#111B2E] border border-[#1E2D4A] open:border-[#334155] transition-colors"
            >
              <summary className="list-none cursor-pointer px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111B2E] rounded-xl">
                <h3 className="font-serif text-base sm:text-lg font-semibold text-[#F8FAFC] leading-snug">
                  {item.question}
                </h3>
                <span
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full bg-[#0B1220] border border-[#1E2D4A] flex items-center justify-center shrink-0 text-[#CBD5E1] transition-transform duration-200 group-open:rotate-180"
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </summary>
              <div className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#1E2D4A] text-sm text-[#CBD5E1] leading-relaxed">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </FadeInSection>
      </div>
    </section>
  );
}
