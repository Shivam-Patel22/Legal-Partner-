import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import '../styles/tokens.css';

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-lp-serif',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-lp-sans',
  display: 'swap',
});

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
    default: 'Legal Partner | Legal Services Discovery & Booking Marketplace',
    template: '%s | Legal Partner',
  },
  description:
    'Discover verified law firms and legal service providers, compare transparent service listings, request custom quotations, and book legal services in one place.',
  applicationName: 'Legal Partner',
  authors: [{ name: 'Legal Partner' }],
  generator: 'Next.js',
  keywords: [
    'Legal services marketplace',
    'Book legal services online',
    'Company incorporation services',
    'Trademark registration services',
    'Contract drafting providers',
    'Corporate compliance legal services',
    'Law firm directory',
    'Legal service quotations',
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
    title: 'Legal Partner | Legal Services Discovery & Booking Marketplace',
    description:
      'Discover verified law firms and legal service providers, compare transparent service listings, request custom quotations, and book legal services in one place.',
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
  twitter: {
    card: 'summary_large_image',
    title: 'Legal Partner | Legal Services Discovery & Booking Marketplace',
    description:
      'Discover verified law firms and legal service providers, compare transparent service listings, request custom quotations, and book legal services in one place.',
    images: [`${SITE_URL}/og-image.png`],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`scroll-smooth ${instrumentSerif.variable} ${plusJakartaSans.variable}`}>
      <body className="antialiased lp-font-sans bg-[var(--lp-background)] text-[var(--lp-text)] min-h-screen">
        {children}
      </body>
    </html>
  );
}
