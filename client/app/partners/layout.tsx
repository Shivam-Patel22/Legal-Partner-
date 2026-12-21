import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Clients & Partners',
  description: 'Meet the law firms, legal organizations, and strategic partners collaborating with My Legal Team.',
  alternates: { canonical: '/partners' },
};

export default function PartnersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
