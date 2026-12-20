'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileText,
  Lock,
  MessageSquare,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsPageConfig, CmsPageLookup } from '@/lib/cms';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';
import { ScrollReveal } from '@/components/motion/ScrollReveal';

const fallbackAbout = PUBLIC_PAGES_CONTENT.about;

const DIFFERENTIATORS = [
  {
    icon: Scale,
    title: 'Structured Legal Service Discovery',
    description:
      'Browse clearly categorized legal services—from company incorporation and contracts to IP and compliance—without sifting through vague directories.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Provider Profiles',
    description:
      'Review law firm and legal service provider profiles, practice areas, headquarters, and verification status before initiating an engagement.',
  },
  {
    icon: FileText,
    title: 'Transparent Fixed & Custom Pricing',
    description:
      'Compare fixed-fee packages alongside custom quotation workflows so scope, deliverables, and pricing expectations stay clear upfront.',
  },
  {
    icon: MessageSquare,
    title: 'Unified Workspace & Billing',
    description:
      'Track bookings, exchange project documents, message providers directly, and access structured invoices in one dedicated portal.',
  },
];

const PLATFORM_STEPS = [
  {
    number: '01',
    title: 'Explore Categories & Services',
    description:
      'Search legal services by category, keyword, or location to find offerings aligned with your business or personal requirements.',
    icon: Sparkles,
  },
  {
    number: '02',
    title: 'Compare Providers',
    description:
      'Inspect provider profiles, scope of work, deliverables, and pricing models side by side.',
    icon: Building2,
  },
  {
    number: '03',
    title: 'Book or Request a Quote',
    description:
      'Confirm fixed-price services directly or submit your requirements to receive a tailored quotation.',
    icon: ClipboardCheck,
  },
  {
    number: '04',
    title: 'Collaborate & Track Delivery',
    description:
      'Manage milestones, documents, direct messages, and invoices securely from one workspace.',
    icon: MessageSquare,
  },
];

export function AboutPageClient() {
  const [cmsLookup, setCmsLookup] = useState<CmsPageLookup | null>(null);

  useEffect(() => {
    apiClient<CmsPageLookup>('/cms/pages/about').then((res) => {
      if (res.success && res.data) {
        setCmsLookup(res.data);
      }
    });
  }, []);

  const page: CmsPageConfig | null =
    cmsLookup?.configured && !cmsLookup.intentionallyUnpublished ? cmsLookup.page : null;

  if (cmsLookup?.configured && cmsLookup.intentionallyUnpublished) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
        <CustomNavbar />
        <main className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 text-center space-y-2">
            <h1 className="text-3xl font-bold text-[#080808]">About My Legal Team</h1>
            <p className="text-sm text-[#414141]">This page is currently being updated by our team.</p>
          </div>
        </main>
        <CustomFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 min-w-0">
        {/* A. HERO SECTION */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pt-12 sm:pt-16 lg:pt-20 pb-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 min-w-0 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E4F0E8] border border-[#DCD8D1] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#080808]">
                <span className="w-2 h-2 rounded-full bg-[#438E91]" aria-hidden="true" />
                {page?.eyebrow || 'About Us'}
              </div>

              <h1 className="font-bold text-[clamp(2.15rem,4.6vw,3.85rem)] leading-[1.06] tracking-[-0.03em] text-[#080808]">
                {page?.title || (
                  <>
                    Making trusted legal expertise{' '}
                    <span className="text-[#438E91]">clear and accessible.</span>
                  </>
                )}
              </h1>

              <p className="text-[16px] sm:text-[18px] leading-[1.65] text-[#414141] max-w-xl">
                {page?.intro || fallbackAbout.intro}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href="/services"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] border border-[#080808] text-[#FFFFFF] px-7 py-3.5 text-[15px] font-medium hover:bg-[#242424] transition-colors"
                >
                  Explore Services
                  <ArrowRight className="w-4 h-4 lp-cta-arrow" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center rounded-full border border-[#080808] bg-transparent text-[#080808] px-7 py-3.5 text-[15px] font-medium hover:bg-[#080808]/5 transition-colors"
                >
                  Contact Us
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <div
                className="relative aspect-[4/3] w-full overflow-hidden"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse 96% 94% at 50% 48%, #000 76%, transparent 100%)',
                  maskImage:
                    'radial-gradient(ellipse 96% 94% at 50% 48%, #000 76%, transparent 100%)',
                }}
              >
                <Image
                  src="/images/hero-consultation.jpg"
                  alt="Legal professionals collaborating during a client consultation"
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover object-[50%_35%]"
                />
                {/* Edge-only cream fades into #F7F4EF — central faces & details remain 100% sharp */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-24 bg-gradient-to-r from-[#F7F4EF] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 bg-gradient-to-l from-[#F7F4EF] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-10 sm:h-14 bg-gradient-to-b from-[#F7F4EF] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 sm:h-16 bg-gradient-to-t from-[#F7F4EF] to-transparent"
                />
              </div>
            </div>
          </div>
        </section>

        {/* B. OUR STORY */}
        <section className="border-y border-[#DCD8D1] bg-[#EFEBE5]/60 py-16 lg:py-20">
          <ScrollReveal className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                Our Story
              </p>
              <h2 className="text-[clamp(1.75rem,3vw,2.4rem)] font-bold leading-[1.12] tracking-[-0.02em] text-[#080808]">
                Built to replace guesswork with clarity.
              </h2>
            </div>
            <div className="lg:col-span-8 space-y-4 text-[15px] sm:text-[16px] leading-[1.7] text-[#414141]">
              {page?.history ? (
                <>
                  <p>{page.history}</p>
                  {page.journey && <p>{page.journey}</p>}
                </>
              ) : (
                <>
                  <p>
                    Businesses and individuals seeking legal assistance have historically faced fragmented directories, unclear scope definitions, and opaque pricing—making even routine filings feel unnecessarily complex.
                  </p>
                  <p>
                    My Legal Team was created to bring structure to legal service discovery and delivery. By organizing services into clear categories, surfacing verified provider profiles, and unifying quotations, documents, messaging, and invoicing in one workspace, we help clients move forward with confidence while giving legal service providers a focused digital home for their practice.
                  </p>
                </>
              )}
            </div>
          </ScrollReveal>
        </section>

        {/* C. MISSION & VISION */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ScrollReveal variant="fade-up">
              <div className="h-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 space-y-3">
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                  Our Mission
                </p>
                <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#080808]">
                  Empower transparent legal collaboration.
                </h2>
                <p className="text-[15px] leading-[1.65] text-[#414141]">
                  {page?.mission ||
                    'To connect businesses and individuals with qualified legal service providers through clear service listings, upfront scope expectations, and organized digital collaboration tools.'}
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="fade-up" delay={0.08}>
              <div className="h-full rounded-2xl border border-[#DCD8D1] bg-[#E4F0E8] p-8 space-y-3">
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                  Our Vision
                </p>
                <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#080808]">
                  A dependable standard for modern legal services.
                </h2>
                <p className="text-[15px] leading-[1.65] text-[#414141]">
                  {page?.vision ||
                    'A legal services ecosystem where discovering expertise, agreeing on scope and pricing, exchanging documents, and tracking delivery feels effortless for both clients and legal teams.'}
                </p>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* D. WHAT MAKES US DIFFERENT */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pb-16 lg:pb-20 space-y-10">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
              What Makes Us Different
            </p>
            <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#080808]">
              Designed around how legal work actually happens.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {DIFFERENTIATORS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.title} variant="fade-up" delay={idx * 0.05} className="h-full">
                  <div className="h-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 space-y-3.5 hover:border-[#080808]/40 transition-colors">
                    <span className="w-10 h-10 rounded-full bg-[#E4F0E8] text-[#438E91] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-[17px] font-bold text-[#080808]">{item.title}</h3>
                    <p className="text-[14px] text-[#414141] leading-relaxed">{item.description}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* E. HOW THE PLATFORM WORKS */}
        <section className="border-t border-[#DCD8D1] bg-[#EFEBE5]/50 py-16 lg:py-20">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
            <div className="space-y-2 max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                How the Platform Works
              </p>
              <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#080808]">
                Four clear steps from discovery to delivery.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {PLATFORM_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <ScrollReveal key={step.number} variant="fade-up" delay={idx * 0.06} className="h-full">
                    <div className="h-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[#438E91]">{step.number}</span>
                        <span className="w-9 h-9 rounded-full bg-[#E4F0E8] text-[#438E91] flex items-center justify-center">
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </div>
                      <h3 className="text-[17px] font-bold text-[#080808]">{step.title}</h3>
                      <p className="text-[14px] text-[#414141] leading-relaxed">{step.description}</p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* F. TRUST & CONFIDENTIALITY */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-20">
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                <Lock className="w-4 h-4" aria-hidden="true" />
                Trust &amp; Confidentiality
              </div>
              <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#080808]">
                Responsible handling of accounts, enquiries, and documents.
              </h2>
              <p className="text-[15px] text-[#414141] leading-[1.65]">
                My Legal Team uses role-based access controls, HTTP-only session cookies, and scoped workspace permissions so customers, service providers, and administrators only access records authorized for their accounts. We are a technology marketplace platform and do not directly provide legal representation.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <Link
                href="/privacy"
                className="inline-flex items-center justify-center rounded-full border border-[#080808] px-5 py-2.5 text-[14px] font-medium text-[#080808] hover:bg-[#080808]/5 transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="inline-flex items-center justify-center rounded-full border border-[#DCD8D1] px-5 py-2.5 text-[14px] font-medium text-[#414141] hover:border-[#080808] hover:text-[#080808] transition-colors"
              >
                Terms of Service
              </Link>
            </div>
          </div>
        </section>

        {/* G. CLOSING CTA */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pb-20">
          <div className="rounded-[28px] bg-[#E4F0E8] border border-[#DCD8D1] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-[clamp(1.75rem,3vw,2.4rem)] font-bold tracking-[-0.02em] text-[#080808]">
                Ready to explore legal services or partner with us?
              </h2>
              <p className="text-[15px] text-[#414141]">
                Browse verified legal service listings or reach out to our team with your questions.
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
                href="/contact"
                className="inline-flex items-center justify-center rounded-full border border-[#080808] text-[#080808] px-6 py-3 text-[14px] font-semibold hover:bg-[#080808]/5 transition-colors"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </section>
      </main>

      <CustomFooter />
    </div>
  );
}
