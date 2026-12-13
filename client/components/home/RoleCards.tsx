'use client';

import Link from 'next/link';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function RoleCards() {
  const { roles } = HOMEPAGE_CONTENT;

  return (
    <section id="roles" className="w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]">
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <FadeInSection className="flex flex-col gap-[12px] max-w-[720px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {roles.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-text)]">
            {roles.titleLead}{' '}
            <em className="italic text-[var(--lp-primary)]">{roles.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-muted)] lp-font-sans">
            {roles.subtitle}
          </p>
        </FadeInSection>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px] pt-[16px]">
          {roles.items.map((role) => (
            <FadeInSection key={role.title}>
              <article className="lp-card h-full p-[16px] flex flex-col justify-between gap-[16px]">
                <div className="flex flex-col gap-[12px]">
                  <h3 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-text)]">
                    {role.title}
                  </h3>
                  <p className="text-[15px] leading-[1.65] text-[var(--lp-muted)] lp-font-sans">
                    {role.description}
                  </p>
                </div>

                <div>
                  <Link
                    href={role.href}
                    className="lp-link lp-focus inline-flex items-center text-[14px] font-bold lp-font-sans rounded-[3px]"
                  >
                    {role.ctaLabel}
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
