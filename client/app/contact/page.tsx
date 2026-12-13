import type { Metadata } from 'next';
import { PublicPageShell } from '@/components/home/PublicPageShell';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { ContactForm } from './ContactForm';

const { contact } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: contact.metaTitle,
  description: contact.metaDescription,
};

export default function ContactPage() {
  return (
    <PublicPageShell>
      <div className="flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[12px]">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)] lp-font-sans">
            {contact.eyebrow}
          </p>
          <h1 className="lp-font-serif font-normal text-[36px] md:text-[56px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            {contact.title}
          </h1>
          <p className="text-[16px] leading-[1.7] text-[var(--lp-text)] lp-font-sans">
            {contact.intro}
          </p>
        </div>

        <ContactForm configuredInbox={contact.configuredInbox} />
      </div>
    </PublicPageShell>
  );
}
