import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Payment Gateway Test',
  robots: { index: false, follow: false },
};

export default function PaymentTestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
