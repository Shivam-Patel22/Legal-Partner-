import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Companies Directory',
  description: 'Discover verified law firms and independent legal service providers on My Legal Team.',
  alternates: { canonical: '/companies' },
};

export default function CompaniesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
