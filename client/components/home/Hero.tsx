'use client';

import Link from 'next/link';
import { ArrowRight, Lock } from 'lucide-react';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function Hero() {
  const { hero } = HOMEPAGE_CONTENT;

  return (
    <section className="w-full bg-[#0B1220] border-b border-[#1E2D4A] py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <FadeInSection className="lg:col-span-7 space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {hero.eyebrow}
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[52px] font-semibold text-[#F8FAFC] leading-[1.12] tracking-tight">
            {hero.headline}
          </h1>

          <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-xl">
            {hero.supportingText}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <Link
              href={hero.primaryCta.href}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-[#FF6B5B] hover:bg-[#FA5846] text-[#0B1220] font-semibold text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1220]"
            >
              <span>{hero.primaryCta.label}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              href={hero.secondaryCta.href}
              className="inline-flex items-center justify-center px-6 py-3 rounded-md border border-[#334155] hover:border-[#64748B] bg-[#111B2E] hover:bg-[#16223A] text-[#F8FAFC] font-semibold text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1220]"
            >
              {hero.secondaryCta.label}
            </Link>
          </div>
        </FadeInSection>

        <FadeInSection className="lg:col-span-5">
          <div className="rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-6 sm:p-7 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#1E2D4A] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FF6B5B]">
                  {hero.profileMockup.heading}
                </p>
                <p className="text-sm text-[#CBD5E1] mt-1">
                  {hero.profileMockup.status}
                </p>
              </div>
              <span
                className="w-9 h-9 rounded-lg bg-[#0B1220] border border-[#1E2D4A] flex items-center justify-center text-[#FF6B5B] shrink-0"
                aria-hidden="true"
              >
                <Lock className="w-4 h-4" />
              </span>
            </div>

            <dl className="space-y-4">
              {hero.profileMockup.fields.map((field) => (
                <div
                  key={field.label}
                  className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-[#1E2D4A]/60 pb-3 last:border-b-0 last:pb-0"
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

            <p className="text-xs text-[#94A3B8] leading-relaxed bg-[#0B1220] border border-[#1E2D4A] rounded-lg px-3.5 py-2.5">
              {hero.profileMockup.note}
            </p>
          </div>
        </FadeInSection>
      </div>
    </section>
  );
}
