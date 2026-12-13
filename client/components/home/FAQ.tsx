'use client';

import { ChevronDown } from 'lucide-react';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function FAQ() {
  const { faq } = HOMEPAGE_CONTENT;

  return (
    <section id="faq" className="w-full bg-[#14213D] border-b border-[#233862] py-14 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-8">
        <FadeInSection className="max-w-2xl space-y-2">
          <p className="text-sm font-medium text-[#CBD5E1]">
            {faq.sectionNumber}. Frequently asked questions
          </p>
          <h2 className="font-sans text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {faq.title}
          </h2>
          <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
            {faq.subtitle}
          </p>
        </FadeInSection>

        <FadeInSection className="space-y-3">
          {faq.items.map((item, index) => (
            <details
              key={item.question}
              open={index === 0}
              className="group rounded bg-[#1E2D4A] border border-[#233862] transition-colors"
            >
              <summary className="list-none cursor-pointer px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1E2D4A] rounded">
                <h3 className="font-sans text-base sm:text-lg font-semibold text-[#F8FAFC] leading-snug">
                  {item.question}
                </h3>
                <span
                  aria-hidden="true"
                  className="w-7 h-7 rounded bg-[#14213D] border border-[#233862] flex items-center justify-center shrink-0 text-[#F4EDE0] transition-transform duration-200 group-open:rotate-180"
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </summary>
              <div className="px-5 sm:px-6 pb-5 pt-2.5 border-t border-[#233862] text-sm text-[#CBD5E1] leading-relaxed">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </FadeInSection>
      </div>
    </section>
  );
}
