import type { Metadata } from 'next';
import { PublicPageShell } from '@/components/home/PublicPageShell';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';

const { privacy } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: privacy.metaTitle,
  description: privacy.metaDescription,
};

export default function PrivacyPage() {
  return (
    <PublicPageShell>
      <div className="space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {privacy.eyebrow}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC]">
            {privacy.title}
          </h1>
          <p
            role="note"
            className="inline-block px-3 py-1 rounded bg-[#111B2E] border border-[#FF6B5B]/40 text-xs font-semibold text-[#FF6B5B]"
          >
            {privacy.draftNotice}
          </p>
        </div>

        <div className="space-y-6">
          {privacy.sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-6 space-y-2"
            >
              <h2 className="font-serif text-lg font-semibold text-[#F8FAFC]">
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
