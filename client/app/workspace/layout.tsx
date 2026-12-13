import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Restricted Placement Workspace | Legal Partner',
  description: 'Confidential lateral partner recruitment and placement workspace.',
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

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="lp-app-shell min-h-screen">{children}</div>;
}
