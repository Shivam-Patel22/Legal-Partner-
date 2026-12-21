import type { Metadata } from 'next';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { AboutPageClient } from './AboutPageClient';

const { about } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: 'About Us',
  description: about.metaDescription,
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return <AboutPageClient />;
}
