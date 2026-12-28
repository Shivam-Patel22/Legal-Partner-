'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Clock,
  Headphones,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsPageConfig, CmsPageLookup } from '@/lib/cms';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';
import { ContactForm } from './ContactForm';

const fallbackContact = PUBLIC_PAGES_CONTENT.contact;

const ENQUIRY_CHANNELS = [
  {
    icon: MessageSquare,
    title: 'General Enquiries',
    description: 'Questions about browsing legal services, categories, or how My Legal Team works.',
  },
  {
    icon: KeyRound,
    title: 'Account & Access Support',
    description: 'Assistance with account sign-in, onboarding status, or workspace access.',
  },
  {
    icon: Building2,
    title: 'Partnership Enquiries',
    description: 'Law firm onboarding, service provider listings, and organizational collaborations.',
  },
  {
    icon: Headphones,
    title: 'Platform Assistance',
    description: 'Technical help with bookings, quotations, document uploads, or invoices.',
  },
];

export function ContactPageClient() {
  const [cmsLookup, setCmsLookup] = useState<CmsPageLookup | null>(null);

  useEffect(() => {
    let active = true;
    apiClient<CmsPageLookup>('/cms/pages/contact')
      .then((res) => {
        if (active && res.success && res.data) {
          setCmsLookup(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const page: CmsPageConfig | null =
    cmsLookup?.configured && !cmsLookup.intentionallyUnpublished ? cmsLookup.page : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 min-w-0 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 space-y-12">
        {/* A. HERO SECTION */}
        <div className="space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E4F0E8] border border-[#DCD8D1] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#080808]">
            <span className="w-2 h-2 rounded-full bg-[#438E91]" aria-hidden="true" />
            {page?.eyebrow || 'Contact'}
          </div>
          <h1 className="font-bold text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[1.06] tracking-[-0.03em] text-[#080808]">
            {page?.title || "Let's Start a Conversation."}
          </h1>
          <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#414141]">
            {page?.intro || fallbackContact.intro}
          </p>
        </div>

        {/* B & C. CONTACT CHANNELS + REDESIGNED FORM */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 min-w-0 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              {ENQUIRY_CHANNELS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-5 flex items-start gap-3.5"
                  >
                    <span className="w-9 h-9 rounded-full bg-[#E4F0E8] text-[#438E91] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <h2 className="text-[15px] font-bold text-[#080808]">{item.title}</h2>
                      <p className="text-[13px] text-[#414141] leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {(page?.contactEmail || page?.contactPhone || page?.businessAddress || page?.businessHours) && (
              <div className="rounded-2xl border border-[#DCD8D1] bg-[#EFEBE5]/70 p-6 space-y-3.5">
                <h2 className="text-[15px] font-bold text-[#080808]">Official Contact Details</h2>
                {page.contactEmail && (
                  <div className="flex items-start gap-3 text-[13px]">
                    <Mail className="w-4 h-4 mt-0.5 text-[#438E91] shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c5a55]">Email</p>
                      <p className="font-semibold text-[#080808]">{page.contactEmail}</p>
                    </div>
                  </div>
                )}
                {page.contactPhone && (
                  <div className="flex items-start gap-3 text-[13px]">
                    <Phone className="w-4 h-4 mt-0.5 text-[#438E91] shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c5a55]">Phone</p>
                      <p className="font-semibold text-[#080808]">{page.contactPhone}</p>
                    </div>
                  </div>
                )}
                {page.businessAddress && (
                  <div className="flex items-start gap-3 text-[13px]">
                    <MapPin className="w-4 h-4 mt-0.5 text-[#438E91] shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c5a55]">Office</p>
                      <p className="font-semibold text-[#080808]">{page.businessAddress}</p>
                    </div>
                  </div>
                )}
                {page.businessHours && (
                  <div className="flex items-start gap-3 text-[13px]">
                    <Clock className="w-4 h-4 mt-0.5 text-[#438E91] shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c5a55]">Hours</p>
                      <p className="font-semibold text-[#080808]">{page.businessHours}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* E. CONTACT TRUST SECTION */}
            <div className="rounded-2xl border border-[#DCD8D1] bg-[#E4F0E8] p-5 space-y-2">
              <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-[#438E91]">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Confidential Handling
              </div>
              <p className="text-[13px] text-[#414141] leading-relaxed">
                Enquiries submitted here are stored securely for authorized platform administrators to review and respond. Please avoid sharing sensitive case documents in the initial enquiry message.{' '}
                <Link href="/privacy" className="font-semibold text-[#080808] underline">
                  Read Privacy Policy
                </Link>
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 min-w-0">
            <ContactForm />
          </div>
        </div>

        {/* F. CLOSING CTA */}
        <section className="rounded-[28px] bg-[#E4F0E8] border border-[#DCD8D1] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-[#080808]">
              Looking for a specific legal service?
            </h2>
            <p className="text-[14px] sm:text-[15px] text-[#414141]">
              Browse verified service listings or learn more about how My Legal Team works.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-3 text-[14px] font-semibold hover:bg-[#242424] transition-colors"
            >
              Explore Services
              <ArrowRight className="w-4 h-4 lp-cta-arrow" aria-hidden="true" />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center justify-center rounded-full border border-[#080808] text-[#080808] px-6 py-3 text-[14px] font-semibold hover:bg-[#080808]/5 transition-colors"
            >
              About Us
            </Link>
          </div>
        </section>
      </main>

      <CustomFooter />
    </div>
  );
}
