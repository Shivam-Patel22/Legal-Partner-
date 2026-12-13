'use client';

import Link from 'next/link';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function Hero() {
  const { hero } = HOMEPAGE_CONTENT;

  return (
    <section className="w-full bg-[#14213D] border-b border-[#233862] pt-10 pb-14 sm:pt-12 sm:pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <FadeInSection className="lg:col-span-7 space-y-5">
          <h1 className="font-sans text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#F8FAFC] leading-[1.15] tracking-tight">
            {hero.headline}
          </h1>

          <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-xl">
            {hero.supportingText}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <Link
              href={hero.primaryCta.href}
              className="inline-flex items-center justify-center px-6 py-3 rounded bg-[#F4EDE0] hover:bg-[#FAF6F0] text-[#14213D] font-semibold text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14213D]"
            >
              {hero.primaryCta.label}
            </Link>

            <Link
              href={hero.secondaryCta.href}
              className="inline-flex items-center justify-center px-6 py-3 rounded border border-[#233862] hover:border-[#64748B] bg-[#1E2D4A] text-[#F8FAFC] font-semibold text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14213D]"
            >
              {hero.secondaryCta.label}
            </Link>
          </div>
        </FadeInSection>

        <FadeInSection className="lg:col-span-5">
          <div className="bg-[#1E2D4A] border border-[#233862] p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#233862] pb-3.5">
              <div>
                <p className="text-sm font-semibold text-[#F8FAFC]">
                  {hero.profileMockup.heading}
                </p>
                <p className="text-xs text-[#CBD5E1] mt-1">
                  {hero.profileMockup.status}
                </p>
              </div>
              <span className="text-xs text-[#94A3B8] shrink-0">
                {hero.profileMockup.illustrativeNote}
              </span>
            </div>

            <dl className="space-y-3.5">
              {hero.profileMockup.fields.map((field) => (
                <div
                  key={field.label}
                  className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-[#233862]/70 pb-3 last:border-b-0 last:pb-0"
                >
                  <dt className="text-xs font-medium text-[#94A3B8]">
                    {field.label}
                  </dt>
                  <dd className="text-sm font-semibold text-[#F8FAFC]">
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="text-xs text-[#CBD5E1] leading-relaxed bg-[#14213D] border border-[#233862] px-3.5 py-2.5">
              {hero.profileMockup.note}
            </p>
          </div>
        </FadeInSection>
      </div>
    </section>
  );
}
