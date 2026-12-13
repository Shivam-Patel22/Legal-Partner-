'use client';

import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { EyeOff, ShieldCheck } from 'lucide-react';
import { gsap, attachFocusReveal } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';

export function ProfileShowcase() {
  const { profileShowcase } = HOMEPAGE_CONTENT;
  const [revealed, setRevealed] = useState(false);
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

  const { profile } = profileShowcase;

  return (
    <section
      ref={rootRef}
      id="profile-showcase"
      className="marketing-scroll-section w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] py-[64px] md:py-[96px]"
    >
      <div className="max-w-[1200px] mx-auto px-[16px] grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-start">
        <div data-reveal className="lg:col-span-5 flex flex-col gap-[12px]">
          <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--lp-muted)] lp-font-sans">
            {profileShowcase.sectionLabel}
          </p>
          <h2 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            {profileShowcase.titleLead}{' '}
            <em className="italic text-[var(--lp-primary-highlight)]">{profileShowcase.titleEmphasis}</em>
          </h2>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
            {profileShowcase.subtitle}
          </p>

          <div className="flex flex-wrap gap-[10px] pt-[8px]" role="tablist" aria-label="Profile visibility mode">
            <button
              type="button"
              role="tab"
              aria-selected={!revealed}
              onClick={() => setRevealed(false)}
              className={`lp-focus ${!revealed ? 'lp-btn-primary marketing-primary-button' : 'lp-btn-secondary marketing-secondary-button'}`}
            >
              {profileShowcase.anonymisedTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={revealed}
              onClick={() => setRevealed(true)}
              className={`lp-focus ${revealed ? 'lp-btn-primary marketing-primary-button' : 'lp-btn-secondary marketing-secondary-button'}`}
            >
              {profileShowcase.consentedTab}
            </button>
          </div>
        </div>

        <div data-reveal className="lg:col-span-7">
          <div className="lp-card marketing-card-interactive rounded-[22px] p-[24px] flex flex-col gap-[16px]">
            <div className="flex flex-wrap items-center justify-between gap-[8px] border-b border-[var(--lp-border)] pb-[12px]">
              <span className="lp-badge lp-badge-highlight">
                {profileShowcase.badge}
              </span>
              <span className="lp-badge lp-badge-accent">
                {revealed ? (
                  <ShieldCheck className="w-[14px] h-[14px]" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-[14px] h-[14px]" aria-hidden="true" />
                )}
                {revealed ? 'Consent Recorded' : 'Anonymised'}
              </span>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-[16px]">
              <div className="flex flex-col gap-[4px]">
                <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
                  Practice area
                </dt>
                <dd className="text-[16px] font-bold text-[var(--lp-inverse)]">
                  {profile.practiceArea}
                </dd>
              </div>
              <div className="flex flex-col gap-[4px]">
                <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
                  Seniority
                </dt>
                <dd className="text-[16px] font-bold text-[var(--lp-inverse)]">
                  {profile.seniority}
                </dd>
              </div>
              <div className="flex flex-col gap-[4px]">
                <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
                  Illustrative portable book
                </dt>
                <dd className="text-[15px] text-[var(--lp-inverse)]">
                  {profile.portableBook}
                </dd>
              </div>
              <div className="flex flex-col gap-[4px]">
                <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
                  Availability
                </dt>
                <dd className="text-[15px] text-[var(--lp-inverse)]">
                  {profile.availability}
                </dd>
              </div>
            </dl>

            <div className="p-[14px] rounded-[3px] bg-[var(--lp-background)] border border-[var(--lp-border)] flex flex-col gap-[4px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
                Confidentiality status: {revealed ? profile.consentedStatus : profile.anonymisedStatus}
              </p>
              <p className="text-[15px] leading-[1.65] text-[var(--lp-inverse)]">
                {revealed ? profile.consentedIdentity : profile.anonymisedIdentity}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
