'use client';

import { ShieldCheck, FileCheck2, Handshake } from 'lucide-react';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

const ICONS = {
  shield: ShieldCheck,
  file: FileCheck2,
  handshake: Handshake,
} as const;

export function BenefitCards() {
  const { benefits } = HOMEPAGE_CONTENT;

  return (
    <section id="benefits" className="w-full bg-[#0E1628] border-b border-[#1E2D4A] py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-10">
        <FadeInSection className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {benefits.sectionNumber} &mdash; Why Legal Partner
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {benefits.title}
          </h2>
          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
            {benefits.subtitle}
          </p>
        </FadeInSection>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {benefits.items.map((item) => {
            const Icon = ICONS[item.icon as keyof typeof ICONS] || ShieldCheck;
            return (
              <FadeInSection key={item.id}>
                <article className="h-full rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-6 space-y-4">
                  <div
                    className="w-10 h-10 rounded-lg bg-[#0B1220] border border-[#1E2D4A] flex items-center justify-center text-[#FF6B5B]"
                    aria-hidden="true"
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#F8FAFC]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed">
                    {item.description}
                  </p>
                </article>
              </FadeInSection>
            );
          })}
        </div>
      </div>
    </section>
  );
}
