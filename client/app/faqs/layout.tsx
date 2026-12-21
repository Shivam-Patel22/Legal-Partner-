import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Find answers to common questions about browsing, quoting, booking, and offering legal services on My Legal Team.',
  alternates: { canonical: '/faqs' },
};

export default function FaqsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
