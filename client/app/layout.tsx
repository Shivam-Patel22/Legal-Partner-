import type { Metadata, Viewport } from 'next';
import './globals.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://legal-partner.vercel.app';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#14213D',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Legal Partner | Institutional Legal Recruitment & Lateral Partner Placements',
    template: '%s | Legal Partner',
  },
  description:
    'Legal Partner helps law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed placement.',
  applicationName: 'Legal Partner',
  authors: [{ name: 'Legal Partner Advisory Group' }],
  generator: 'Next.js',
  keywords: [
    'Legal recruitment platform',
    'Lateral partner recruitment',
    'Law firm partner recruitment',
    'Legal executive search',
    'Law firm partner placement',
    'Lateral partner search',
    'Legal talent acquisition',
    'Private equity legal recruitment',
    'Equity partner recruitment',
    'Legal talent assessment',
    'AmLaw lateral hiring',
    'Magic Circle recruitment',
  ],
  referrer: 'origin-when-cross-origin',
  creator: 'Legal Partner',
  publisher: 'Legal Partner',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="antialiased font-sans bg-[#F8FAFC] text-[#334155] min-h-screen">
        {children}
      </body>
    </html>
  );
}
