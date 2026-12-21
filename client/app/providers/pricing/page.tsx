import type { Metadata } from 'next';
import { PricingPageClient } from './PricingPageClient';

export const metadata: Metadata = {
  title: 'Pricing Plans',
  description:
    'Simple software and operational workspace subscription plans for law firms and legal service providers on My Legal Team. Free for customers and clients.',
  alternates: { canonical: '/providers/pricing' },
};

export default function ProviderPricingPage() {
  return <PricingPageClient />;
}
