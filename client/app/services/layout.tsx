import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Explore Legal Services',
  description: 'Browse verified legal services, compare transparent offerings, request custom quotations, and book legal support online.',
  alternates: { canonical: '/services' },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
