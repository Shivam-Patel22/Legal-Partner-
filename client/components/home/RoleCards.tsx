'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function RoleCards() {
  const { roles } = HOMEPAGE_CONTENT;
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const cleanupFocus = attachFocusReveal(rootRef.current);
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-reveal]', {
          opacity: 0,
          y: 24,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
        });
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
      id="roles"
      className="marketing-scroll-section w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[16px]">
        <div data-reveal className="flex flex-col gap-[12px] max-w-[720px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {roles.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            {roles.titleLead}{' '}
            <em className="italic text-[var(--lp-primary-highlight)]">{roles.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
            {roles.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px] pt-[16px]">
          {roles.items.map((role) => (
            <article
              key={role.title}
              data-reveal
              className="lp-card marketing-card-interactive h-full p-[16px] flex flex-col justify-between gap-[16px]"
            >
              <div className="flex flex-col gap-[12px]">
                <h3 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
                  {role.title}
                </h3>
                <p className="text-[15px] leading-[1.65] text-[var(--lp-text)] lp-font-sans">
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
          ))}
        </div>
      </div>
    </section>
  );
}
