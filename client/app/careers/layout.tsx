import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Careers',
  description: 'Explore career opportunities and open roles at My Legal Team.',
  alternates: { canonical: '/careers' },
};

export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
