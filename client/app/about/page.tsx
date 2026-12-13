import type { Metadata } from 'next';
import { PublicPageShell } from '@/components/home/PublicPageShell';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';

const { about } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: about.metaTitle,
  description: about.metaDescription,
};

export default function AboutPage() {
  return (
    <PublicPageShell>
      <div className="flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[12px]">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)] lp-font-sans">
            {about.eyebrow}
          </p>
          <h1 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            {about.title}
          </h1>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
            {about.intro}
          </p>
        </div>

        <div className="flex flex-col gap-[16px]">
          {about.sections.map((section) => (
            <section key={section.heading} className="lp-card p-[24px] flex flex-col gap-[8px]">
              <h2 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
                {section.heading}
              </h2>
              <p className="text-[15px] leading-[1.65] text-[var(--lp-text)] lp-font-sans">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </PublicPageShell>
  );
}
