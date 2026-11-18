import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Authentication Gateway | Legal Partner',
  description: 'Confidential institutional gateway and session authentication.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      'max-video-preview': -1,
      'max-image-preview': 'none',
      'max-snippet': -1,
    },
  },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
