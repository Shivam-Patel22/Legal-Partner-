import type { Metadata } from 'next';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { LegalPolicyClient } from '@/components/marketplace/LegalPolicyClient';

const { privacy } = PUBLIC_PAGES_CONTENT;

export const metadata: Metadata = {
  title: { absolute: 'My Legal Service' },
  description: privacy.metaDescription,
};

export default function PrivacyPage() {
  return <LegalPolicyClient policyType="privacy" />;
}
