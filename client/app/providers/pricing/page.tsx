import type { Metadata } from 'next';
import { PricingPageClient } from './PricingPageClient';

export const metadata: Metadata = {
  title: 'Plans & Pricing for Service Providers | Legal Partner',
  description:
    'Simple software and operational workspace subscription plans for law firms and legal service providers on Legal Partner. Free for customers and clients.',
};

export default function ProviderPricingPage() {
  return <PricingPageClient />;
}
