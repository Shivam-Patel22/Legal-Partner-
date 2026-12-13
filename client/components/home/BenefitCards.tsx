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
    <section id="benefits" className="w-full bg-[#14213D] border-b border-[#233862] py-14 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-8">
        <FadeInSection className="max-w-2xl space-y-2">
          <p className="text-sm font-medium text-[#F4EDE0]">
            {benefits.sectionNumber}. Benefits
          </p>
          <h2 className="font-sans text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {benefits.title}
          </h2>
          <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
            {benefits.subtitle}
          </p>
        </FadeInSection>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {benefits.items.map((item) => {
            const Icon = ICONS[item.icon as keyof typeof ICONS] || ShieldCheck;
            return (
              <FadeInSection key={item.id}>
                <article className="h-full rounded bg-[#1E2D4A] border border-[#233862] p-6 space-y-3.5">
                  <div
                    className="w-9 h-9 rounded bg-[#14213D] border border-[#233862] flex items-center justify-center text-[#F4EDE0]"
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-sans text-lg font-semibold text-[#F8FAFC]">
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
