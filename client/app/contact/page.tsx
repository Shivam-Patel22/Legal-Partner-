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
      <div className="space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {contact.eyebrow}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC]">
            {contact.title}
          </h1>
          <p className="text-base text-[#CBD5E1] leading-relaxed">
            {contact.intro}
          </p>
        </div>

        <ContactForm configuredInbox={contact.configuredInbox} />
      </div>
    </PublicPageShell>
  );
}
