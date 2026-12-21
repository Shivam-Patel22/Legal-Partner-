import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Share Feedback',
  description: 'Share your feedback and suggestions to help improve the My Legal Team platform.',
  alternates: { canonical: '/feedback' },
};

export default function FeedbackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
