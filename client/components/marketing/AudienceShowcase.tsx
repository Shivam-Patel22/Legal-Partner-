'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import { ArrowRight, Building2, Check, UserCheck } from 'lucide-react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function AudienceShowcase() {
  const { audienceShowcase } = HOMEPAGE_CONTENT;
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

  const cards = [
    { key: 'law-firms', icon: Building2, data: audienceShowcase.lawFirms, primary: true },
    { key: 'senior-partners', icon: UserCheck, data: audienceShowcase.seniorPartners, primary: false },
  ];

  return (
    <section
      ref={rootRef}
      id="audiences"
      className="marketing-scroll-section w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px] flex flex-col gap-[24px]">
        <div data-reveal className="flex flex-col gap-[12px] max-w-[720px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {audienceShowcase.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            {audienceShowcase.titleLead}{' '}
            <em className="italic text-[var(--lp-primary-highlight)]">{audienceShowcase.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
            {audienceShowcase.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px]">
          {cards.map(({ key, icon: Icon, data, primary }) => (
            <article
              key={key}
              data-reveal
              className="lp-card marketing-card-interactive rounded-[22px] p-[24px] flex flex-col justify-between gap-[20px]"
            >
              <div className="flex flex-col gap-[14px]">
                <div className="flex items-center justify-between gap-[12px]">
                  <span className="lp-badge">{data.eyebrow}</span>
                  <span
                    className="w-[34px] h-[34px] rounded-full border border-[var(--lp-accent)] text-[var(--lp-accent)] inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <Icon className="w-[16px] h-[16px]" />
                  </span>
                </div>

                <h3 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
                  {data.title}
                </h3>

                <p className="text-[15px] leading-[1.65] text-[var(--lp-text)]">{data.description}</p>

                <ul className="flex flex-col gap-[10px] pt-[8px] border-t border-[var(--lp-border)]">
                  {data.points.map((point) => (
                    <li key={point} className="flex items-start gap-[10px] text-[15px] leading-[1.6] text-[var(--lp-inverse)]">
                      <span className="mt-[4px] text-[var(--lp-accent)] shrink-0" aria-hidden="true">
                        <Check className="w-[15px] h-[15px]" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Link
                  href={data.href}
                  className={`lp-focus inline-flex items-center gap-[8px] ${
                    primary ? 'lp-btn-primary marketing-primary-button' : 'lp-btn-secondary marketing-secondary-button'
                  }`}
                >
                  <span>{data.ctaLabel}</span>
                  <ArrowRight className="w-[14px] h-[14px] marketing-arrow-icon" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
