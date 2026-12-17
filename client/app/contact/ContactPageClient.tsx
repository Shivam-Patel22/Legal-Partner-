'use client';

import { useEffect, useState } from 'react';
import { Mail, Phone, MapPin, Clock, Headphones } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsPageConfig, CmsPageLookup } from '@/lib/cms';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { ContactForm } from './ContactForm';

const fallbackContact = PUBLIC_PAGES_CONTENT.contact;

export function ContactPageClient() {
  const [cmsLookup, setCmsLookup] = useState<CmsPageLookup | null>(null);

  useEffect(() => {
    apiClient<CmsPageLookup>('/cms/pages/contact').then((res) => {
      if (res.success && res.data) {
        setCmsLookup(res.data);
      }
    });
  }, []);

  const page: CmsPageConfig | null =
    cmsLookup?.configured && !cmsLookup.intentionallyUnpublished ? cmsLookup.page : null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
            {page?.eyebrow || fallbackContact.eyebrow}
          </p>
          <h1 className="lp-font-serif text-4xl sm:text-5xl leading-[1.05] text-[var(--lp-inverse)]">
            {page?.title || fallbackContact.title}
          </h1>
          <p className="text-base leading-relaxed text-[var(--lp-text)]">
            {page?.intro || fallbackContact.intro}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="lp-card p-6 space-y-4">
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Contact Details</h2>
              {page?.contactEmail && (
                <div className="flex items-start gap-3 text-sm">
                  <Mail className="w-4 h-4 mt-0.5 text-[var(--lp-accent)] shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--lp-muted)]">Email</p>
                    <p className="font-semibold text-[var(--lp-inverse)]">{page.contactEmail}</p>
                  </div>
                </div>
              )}
              {page?.contactPhone && (
                <div className="flex items-start gap-3 text-sm">
                  <Phone className="w-4 h-4 mt-0.5 text-[var(--lp-accent)] shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--lp-muted)]">Phone</p>
                    <p className="font-semibold text-[var(--lp-inverse)]">{page.contactPhone}</p>
                  </div>
                </div>
              )}
              {page?.businessAddress && (
                <div className="flex items-start gap-3 text-sm">
                  <MapPin className="w-4 h-4 mt-0.5 text-[var(--lp-accent)] shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--lp-muted)]">Address</p>
                    <p className="text-[var(--lp-text)]">{page.businessAddress}</p>
                  </div>
                </div>
              )}
              {page?.businessHours && (
                <div className="flex items-start gap-3 text-sm">
                  <Clock className="w-4 h-4 mt-0.5 text-[var(--lp-accent)] shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--lp-muted)]">Business Hours</p>
                    <p className="text-[var(--lp-text)]">{page.businessHours}</p>
                  </div>
                </div>
              )}
              {page?.supportInfo && (
                <div className="flex items-start gap-3 text-sm">
                  <Headphones className="w-4 h-4 mt-0.5 text-[var(--lp-accent)] shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--lp-muted)]">Customer Support</p>
                    <p className="text-[var(--lp-text)]">{page.supportInfo}</p>
                  </div>
                </div>
              )}
              {!page?.contactEmail && !page?.contactPhone && !page?.businessAddress && (
                <p className="text-xs text-[var(--lp-muted)]">
                  Use the enquiry form to reach our support and platform administration team directly.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </main>
      <MarketplaceFooter />
    </div>
  );
}
