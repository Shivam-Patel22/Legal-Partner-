import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import '../styles/tokens.css';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { AnalyticsProvider } from '@/components/analytics/AnalyticsProvider';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-lp-sans',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://legal-partner.vercel.app';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#00A5EC',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'My Legal Team',
    template: 'My Legal Team',
  },
  description:
    'Discover verified law firms and legal service providers, compare transparent service listings, request custom quotations, and book legal services in one place.',
  applicationName: 'My Legal Team',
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
      { url: '/icon-32.png?v=3', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png?v=3', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: [{ url: '/icon-32.png?v=3', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png?v=3', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'My Legal Team',
    description:
      'Discover verified law firms and legal service providers, compare transparent service listings, request custom quotations, and book legal services in one place.',
    url: SITE_URL,
    siteName: 'My Legal Team',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'My Legal Team — Legal Services Marketplace',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'My Legal Team',
    description:
      'Discover verified law firms and legal service providers, compare transparent service listings, request custom quotations, and book legal services in one place.',
    images: [`${SITE_URL}/og-image.png`],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('lp_theme');var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`scroll-smooth ${inter.variable}`}>
      <body className="antialiased lp-font-sans bg-[var(--lp-background)] text-[var(--lp-text)] min-h-screen">
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <ThemeProvider>
          <AnalyticsProvider>{children}</AnalyticsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
