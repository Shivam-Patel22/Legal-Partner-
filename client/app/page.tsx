import type { Metadata } from 'next';
import { HomePageClient } from './HomePageClient';
import { FAQ_ITEMS } from './faq-data';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://legal-partner.vercel.app';

export const metadata: Metadata = {
  title: 'Legal Partner | Find the Right Legal Expertise for Your Business',
  description:
    'Discover trusted legal service providers, explore professional legal services, compare law firms, and book or request custom quotations in one place.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Legal Partner | Legal Services Discovery & Booking Marketplace',
    description:
      'Discover trusted legal service providers, explore professional legal services, and get the legal support your business needs, all in one place.',
    url: SITE_URL,
    siteName: 'Legal Partner',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'Legal Partner — Legal Services Marketplace',
      },
    ],
  },
};

export default function Page() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Legal Partner',
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        description:
          'Legal services listing and booking marketplace connecting businesses and individuals with verified legal service providers.',
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Legal Partner',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        name: 'Frequently Asked Questions — Legal Partner Marketplace',
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <HomePageClient />
    </>
  );
}
