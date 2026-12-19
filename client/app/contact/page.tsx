import type { Metadata } from 'next';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { ContactPageClient } from './ContactPageClient';

const { contact } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: { absolute: 'My Legal Service' },
  description: contact.metaDescription,
};

export default function ContactPage() {
  return <ContactPageClient />;
}
