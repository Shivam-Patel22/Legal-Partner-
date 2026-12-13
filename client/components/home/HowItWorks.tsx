'use client';

import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function HowItWorks() {
  const { howItWorks } = HOMEPAGE_CONTENT;

  return (
    <section id="how-it-works" className="w-full bg-[#14213D] border-b border-[#233862] py-14 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-8">
        <FadeInSection className="max-w-2xl space-y-2">
          <p className="text-sm font-medium text-[#CBD5E1]">
            {howItWorks.sectionNumber}. How it works
          </p>
          <h2 className="font-sans text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {howItWorks.title}
          </h2>
          <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
            {howItWorks.subtitle}
          </p>
        </FadeInSection>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {howItWorks.steps.map((step) => (
            <FadeInSection key={step.number}>
              <li className="h-full rounded bg-[#1E2D4A] border border-[#233862] p-6 space-y-3">
                <span className="inline-block text-sm font-semibold text-[#F4EDE0]">
                  {step.number}
                </span>
                <h3 className="font-sans text-lg font-semibold text-[#F8FAFC]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">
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
