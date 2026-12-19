import type { Metadata } from 'next';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { LegalPolicyClient } from '@/components/marketplace/LegalPolicyClient';

const { terms } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: { absolute: 'My Legal Service' },
  description: terms.metaDescription,
};

export default function TermsPage() {
  return <LegalPolicyClient policyType="terms" />;
}
