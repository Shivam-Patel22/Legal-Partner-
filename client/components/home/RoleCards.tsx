'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function RoleCards() {
  const { roles } = HOMEPAGE_CONTENT;

  return (
    <section id="roles" className="w-full bg-[#0B1220] border-b border-[#1E2D4A] py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-10">
        <FadeInSection className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {roles.sectionNumber} &mdash; Who it is for
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {roles.title}
          </h2>
          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
            {roles.subtitle}
          </p>
        </FadeInSection>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.items.map((role) => (
            <FadeInSection key={role.title}>
              <article className="h-full rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-6 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <h3 className="font-serif text-xl font-semibold text-[#F8FAFC] leading-snug">
                    {role.title}
                  </h3>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed">
                    {role.description}
                  </p>
                </div>

                <div>
                  <Link
                    href={role.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF6B5B] hover:text-[#FA5846] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111B2E] rounded"
                  >
                    <span>{role.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </FadeInSection>
          ))}
        </div>
      </div>
    </section>
  );
}
