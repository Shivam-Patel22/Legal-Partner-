import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Legal Insights & Blog',
  description: 'Read legal insights, articles, guides, and platform announcements from My Legal Team.',
  alternates: { canonical: '/blog' },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
