'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function Hero() {
  const { hero } = HOMEPAGE_CONTENT;
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const cleanupFocus = attachFocusReveal(rootRef.current);
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline();
        tl.from('[data-hero-line]', {
          opacity: 0,
          y: 16,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power2.out',
          clearProps: 'transform',
        }).from(
          '[data-hero-card]',
          {
            opacity: 0,
            y: 16,
            duration: 0.7,
            ease: 'power2.out',
            clearProps: 'transform',
          },
          '+=0.2'
        );
      });

      return () => {
        cleanupFocus();
        mm.revert();
      };
    },
    { scope: rootRef }
  );

  return (
    <section
      ref={rootRef}
      className="w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px] grid grid-cols-1 lg:grid-cols-12 gap-[16px] items-start">
        <div className="lg:col-span-7 flex flex-col gap-[16px]">
          <p
            data-hero-line
            className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans"
          >
            {hero.sectionLabel}
          </p>

          <h1 className="lp-font-serif font-normal text-[56px] md:text-[96px] leading-[0.95] tracking-[-0.03em] text-[var(--lp-inverse)]">
            <span data-hero-line className="block">
              {hero.headlineLead}
            </span>
            <em data-hero-line className="block italic text-[var(--lp-primary-highlight)]">
              {hero.headlineEmphasis}
            </em>
          </h1>

          <p
            data-hero-line
            className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans max-w-[60ch]"
          >
            {hero.supportingText}
          </p>

          <div
            data-hero-line
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[12px] pt-[8px]"
          >
            <Link href={hero.primaryCta.href} className="lp-btn-primary lp-focus">
              {hero.primaryCta.label}
            </Link>
            <Link href={hero.secondaryCta.href} className="lp-btn-secondary lp-focus">
              {hero.secondaryCta.label}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <aside
            data-hero-card
            aria-label={hero.profileMockup.heading}
            className="lp-card rounded-[22px] p-[16px] flex flex-col gap-[16px] lg:rotate-[1deg]"
          >
            <div className="flex flex-wrap items-center justify-between gap-[8px] border-b border-[var(--lp-border)] pb-[12px]">
              <p className="text-[14px] font-bold text-[var(--lp-muted)] lp-font-sans">
                {hero.profileMockup.heading}
              </p>
              <span className="inline-flex items-center gap-[6px] rounded-full border border-[var(--lp-accent)] px-[10px] py-[2px] text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-accent)] lp-font-sans">
                <span className="w-[6px] h-[6px] rounded-full bg-[var(--lp-accent)]" aria-hidden="true" />
                Illustrative
              </span>
            </div>

            <p className="text-[15px] leading-[1.65] text-[var(--lp-muted)] lp-font-sans">
              {hero.profileMockup.status}
            </p>

            <dl className="flex flex-col gap-[12px]">
              {hero.profileMockup.fields.map((field) => (
                <div
                  key={field.label}
                  className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-[4px] border-b border-[var(--lp-border)] pb-[12px] last:border-b-0 last:pb-0"
                >
                  <dt className="text-[14px] font-bold text-[var(--lp-muted)] lp-font-sans">
                    {field.label}
                  </dt>
                  <dd className="text-[15px] leading-[1.65] text-[var(--lp-inverse)] lp-font-sans">
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="text-[15px] leading-[1.65] text-[var(--lp-text)] bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-[3px] p-[12px] lp-font-sans">
              {hero.profileMockup.note}
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
