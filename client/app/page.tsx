import type { Metadata } from 'next';
import { HomePageClient } from './HomePageClient';
import { FAQ_ITEMS } from './faq-data';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://legal-partner.vercel.app';

export const metadata: Metadata = {
  title: 'Legal Partner | Institutional Legal Recruitment & Lateral Partner Placements',
  description:
    'Legal Partner helps law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed placement.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Legal Partner | Institutional Legal Recruitment & Lateral Partner Placements',
    description:
      'Legal Partner helps law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed placement.',
    url: SITE_URL,
    siteName: 'Legal Partner',
    locale: 'en_GB',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'Legal Partner — Institutional Legal Recruitment & Lateral Partner Placements',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Legal Partner | Institutional Legal Recruitment & Lateral Partner Placements',
    description:
      'Legal Partner helps law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed placement.',
    images: [`${SITE_URL}/og-image.png`],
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
          'Institutional legal recruitment and lateral partner placement clearinghouse for corporate law firms.',
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Legal Partner',
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: 'Legal Partner | Institutional Legal Recruitment & Lateral Partner Placements',
        description:
          'Legal Partner helps law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed placement.',
        isPartOf: {
          '@id': `${SITE_URL}/#website`,
        },
        about: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      {
        '@type': 'Service',
        '@id': `${SITE_URL}/#service`,
        name: 'Lateral Legal Partner Recruitment & Placement',
        serviceType: 'Legal Executive Search & Placement',
        provider: {
          '@id': `${SITE_URL}/#organization`,
        },
        description:
          'Confidential discovery, partner portability intelligence, SRA conflict screening, and informed lateral placement advisory for law firms and lateral partner candidates.',
        areaServed: ['United Kingdom', 'United States', 'Europe', 'Global'],
        audience: {
          '@type': 'Audience',
          audienceType: 'Law Firm Managing Partners, Hiring Committees, and Senior Legal Partners',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        name: 'Frequently Answered Questions — Legal Partner Lateral Placement',
        isPartOf: {
          '@id': `${SITE_URL}/#webpage`,
        },
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${SITE_URL}/#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
        ],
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
