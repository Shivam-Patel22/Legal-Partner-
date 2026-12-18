'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import type { CmsLegalPolicyLookup } from '@/lib/cms';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';

export function LegalPolicyClient({ policyType }: { policyType: 'privacy' | 'terms' }) {
  const [lookup, setLookup] = useState<CmsLegalPolicyLookup | null>(null);
  const fallback = policyType === 'privacy' ? PUBLIC_PAGES_CONTENT.privacy : PUBLIC_PAGES_CONTENT.terms;

  useEffect(() => {
    apiClient<CmsLegalPolicyLookup>(`/cms/legal/${policyType}`).then((res) => {
      if (res.success && res.data) {
        setLookup(res.data);
      }
    });
  }, [policyType]);

  const published = lookup?.configured && !lookup.intentionallyUnpublished ? lookup.policy : null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
            {published ? `Legal — Version ${published.version}` : fallback.eyebrow}
          </p>
          <h1 className="lp-font-serif text-4xl sm:text-5xl leading-[1.05] text-[var(--lp-inverse)]">
            {published?.title || fallback.title}
          </h1>
          {published ? (
            <div className="flex flex-wrap gap-3 text-xs text-[var(--lp-muted)]">
              {published.effectiveDate && (
                <span>Effective: {new Date(published.effectiveDate).toLocaleDateString()}</span>
              )}
              {published.publishedAt && (
                <span>Published: {new Date(published.publishedAt).toLocaleDateString()}</span>
              )}
            </div>
          ) : (
            <div>
              <p role="note" className="lp-badge lp-badge-highlight">
                {fallback.draftNotice}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {(published?.sections || fallback.sections).map((section) => (
            <section key={section.heading} className="lp-card p-6 space-y-2">
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">{section.heading}</h2>
              <p className="text-sm leading-relaxed text-[var(--lp-text)] whitespace-pre-line">{section.body}</p>
            </section>
          ))}
        </div>
      </main>
      <MarketplaceFooter />
    </div>
  );
}
