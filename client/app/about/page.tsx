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
      <div className="space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {about.eyebrow}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC]">
            {about.title}
          </h1>
          <p className="text-base text-[#CBD5E1] leading-relaxed">
            {about.intro}
          </p>
        </div>

        <div className="space-y-6">
          {about.sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-6 space-y-2"
            >
              <h2 className="font-serif text-xl font-semibold text-[#F8FAFC]">
                {section.heading}
              </h2>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </PublicPageShell>
  );
}
