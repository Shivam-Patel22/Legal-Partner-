import type { Metadata } from 'next';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { ContactPageClient } from './ContactPageClient';

const { contact } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: 'Contact Us',
  description: contact.metaDescription,
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return <ContactPageClient />;
}
