'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import localFont from 'next/font/local';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  ShieldCheck,
  FileSignature,
  Lightbulb,
  Receipt,
  Users,
  Gavel,
  Landmark,
  Lock,
  Rocket,
  Scale,
  MapPin,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsFaq } from '@/lib/cms';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';
import { DottedConnectionPaths } from '@/components/home/lawtrades/DottedConnectionPaths';
import { FloatingProfileCard } from '@/components/home/lawtrades/FloatingProfileCard';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ConsultantBookingModal, type PublicConsultant } from '@/components/consultant/ConsultantBookingModal';
import { FAQ_ITEMS } from './faq-data';

const libreBaskerville = localFont({
  src: [
    { path: './fonts/libre-baskerville-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/libre-baskerville-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './fonts/libre-baskerville-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-lp-home-serif',
  display: 'swap',
});

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  serviceCount?: number;
}

interface CompanyItem {
  _id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  introduction?: string;
  headquarters: string;
  practiceAreas?: string[];
  verificationStatus: string;
  activeServicesCount?: number;
}

interface ServiceItem {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  categoryId?: { name: string; slug: string };
  companyId?: { name: string; slug: string; verificationStatus?: string };
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Building2,
  ShieldCheck,
  FileSignature,
  Lightbulb,
  Receipt,
  Users,
  Gavel,
  Landmark,
  Lock,
  Rocket,
  Scale,
};

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Explore legal services',
    description:
      'Browse structured legal categories and discover transparent service listings tailored to business needs.',
    icon: Briefcase,
  },
  {
    number: '02',
    title: 'Compare professionals',
    description:
      'Review verified provider profiles, practice areas, scope of work, deliverables, and pricing models.',
    icon: Building2,
  },
  {
    number: '03',
    title: 'Connect and book',
    description:
      'Book fixed-price offerings directly or submit your requirements to request a custom quotation.',
    icon: ClipboardCheck,
  },
  {
    number: '04',
    title: 'Manage your legal work',
    description:
      'Track booking milestones, exchange documents securely, message providers, and manage invoices in one workspace.',
    icon: MessageSquare,
  },
];

export function HomePageClient() {
  const prefersReduced = useReducedMotion();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [consultants, setConsultants] = useState<PublicConsultant[]>([]);
  const [bookingConsultant, setBookingConsultant] = useState<PublicConsultant | null>(null);
  const [homeFaqs, setHomeFaqs] = useState<Array<{ question: string; answer: string }>>(FAQ_ITEMS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const p1 = apiClient<CategoryItem[]>('/categories').then((res) => {
      if (active && res.success && Array.isArray(res.data)) setCategories(res.data);
    });
    const p2 = apiClient<{ items: CompanyItem[] }>('/companies?limit=6').then((res) => {
      if (active && res.success && res.data?.items) setCompanies(res.data.items);
    });
    const p3 = apiClient<{ items: ServiceItem[] }>('/services?limit=6&sort=relevant').then((res) => {
      if (active && res.success && res.data?.items) setServices(res.data.items);
    });
    const p4 = apiClient<{ configured: boolean; items: CmsFaq[] }>('/cms/faqs?homeOnly=true').then((res) => {
      if (active && res.success && res.data?.configured && res.data.items.length > 0) {
        setHomeFaqs(res.data.items.map((f) => ({ question: f.question, answer: f.answer })));
      }
    });
    const p5 = apiClient<PublicConsultant[]>('/consultants/public').then((res) => {
      if (active && res.success && Array.isArray(res.data)) setConsultants(res.data);
    });
    Promise.allSettled([p1, p2, p3, p4, p5]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const primaryCompany = companies[0];
  const secondaryCompany = companies[1];
  const featuredService = services[0];

  return (
    <div
      className={`${libreBaskerville.variable} min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased`}
      style={{ '--font-lp-serif': 'var(--font-lp-home-serif)' } as React.CSSProperties}
    >
      <CustomNavbar />

      <main className="flex-1 min-w-0">
        {/* HERO SECTION — ASYMMETRIC LAWTRADES-INSPIRED EDITORIAL COMPOSITION */}
        <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 pt-10 sm:pt-14 lg:pt-16 pb-16 sm:pb-20 lg:pb-24 overflow-x-clip">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* LEFT SIDE: Oversized Editorial Headline, Copy & Pill CTAs */}
            <div className="lg:col-span-6 min-w-0 space-y-7">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full bg-[#E4F0E8] border border-[#DCD8D1] px-3.5 py-1.5 text-[12px] font-medium text-[#080808]"
              >
                <span className="w-2 h-2 rounded-full bg-[#438E91]" aria-hidden="true" />
                Legal Services Marketplace
              </motion.div>

              <h1 className="font-bold text-[clamp(2.15rem,5.4vw,4.75rem)] leading-[1.03] tracking-[-0.03em] text-[#080808]">
                {['Legal', 'expertise,'].map((word, idx) => (
                  <motion.span
                    key={word}
                    initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.04 + idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                    className="inline-block mr-[0.26em]"
                  >
                    {word}
                  </motion.span>
                ))}
                <br />
                {['on', 'your', 'terms.'].map((word, idx) => (
                  <motion.span
                    key={word}
                    initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.18 + idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                    className="inline-block mr-[0.26em] text-[#438E91]"
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14 }}
                className="text-[16px] sm:text-[18px] leading-[1.6] text-[#414141] max-w-[510px]"
              >
                Find trusted legal professionals and discover the right legal services for your business. Connect with experienced experts and manage your legal requirements through one platform.
              </motion.p>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22 }}
                className="flex flex-wrap items-center gap-3.5 pt-1"
              >
                <Link
                  href="/services"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] border border-[#080808] text-[#FFFFFF] px-7 py-3.5 text-[15px] font-medium hover:bg-[#242424] active:translate-y-[1px] transition-all"
                >
                  Find Legal Services
                  <ArrowRight className="w-4 h-4 lp-cta-arrow" aria-hidden="true" />
                </Link>
                <Link
                  href="/auth/signup?role=PROVIDER"
                  className="inline-flex items-center justify-center rounded-full border border-[#080808] bg-transparent text-[#080808] px-7 py-3.5 text-[15px] font-medium hover:bg-[#080808]/5 active:translate-y-[1px] transition-all"
                >
                  Join as a Provider
                </Link>
              </motion.div>
            </div>

            {/* RIGHT SIDE: Overlapping B&W Portrait Frames + Floating Cards + SVG Dotted Paths */}
            <div className="lg:col-span-6 min-w-0 relative min-h-[440px] sm:min-h-[540px] lg:min-h-[560px] flex items-center justify-center max-w-full">
              <DottedConnectionPaths />

              {/* Portrait Frame 1 — Pale Green Background (#E4F0E8) */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, x: -22, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="group relative sm:absolute sm:top-6 sm:left-4 lg:left-2 z-10 w-[240px] sm:w-[270px] lg:w-[285px] aspect-[3/4] rounded-[24px] bg-[#E4F0E8] border border-[#080808]/20 overflow-hidden shadow-[0_20px_50px_-20px_rgba(8,8,8,0.18)]"
              >
                <Image
                  src="/images/lawtrades-portrait-1.jpg"
                  alt="Senior corporate legal advisor portrait"
                  fill
                  priority
                  sizes="(max-width: 640px) 240px, 285px"
                  className="object-cover object-top grayscale contrast-[1.06] mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </motion.div>

              {/* Portrait Frame 2 — Soft Neutral Cream Background (#EFEBE5) */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, x: 22, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="group hidden sm:block absolute bottom-4 right-4 lg:right-2 z-20 w-[245px] lg:w-[265px] aspect-[3/4] rounded-[24px] bg-[#EFEBE5] border border-[#080808]/20 overflow-hidden shadow-[0_20px_50px_-20px_rgba(8,8,8,0.2)]"
              >
                <Image
                  src="/images/lawtrades-portrait-2.jpg"
                  alt="Female corporate legal counsel portrait"
                  fill
                  priority
                  sizes="265px"
                  className="object-cover object-top grayscale contrast-[1.06] mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </motion.div>

              {/* Floating Card 1 — Upper Right */}
              <FloatingProfileCard
                badge={primaryCompany?.verificationStatus === 'VERIFIED' ? 'Verified Firm' : 'Practice Area'}
                title={primaryCompany?.name || 'Corporate & Commercial Law'}
                subtitle={
                  primaryCompany?.headquarters ||
                  'Structured advisory & contract support'
                }
                icon={<ShieldCheck className="w-4 h-4" aria-hidden="true" />}
                delay={0.28}
                className="hidden sm:block absolute top-3 right-2 lg:right-0 z-30"
              />

              {/* Floating Card 2 — Mid Left Overlapping */}
              <FloatingProfileCard
                badge={featuredService?.categoryId?.name || 'Legal Service'}
                title={featuredService?.title || 'Contract Drafting & Review'}
                subtitle={
                  featuredService?.companyId?.name || 'Fixed price or custom quotation'
                }
                meta={
                  featuredService
                    ? featuredService.pricingModel === 'QUOTATION' || featuredService.price === undefined
                      ? 'Custom Quote'
                      : `${featuredService.currency} ${featuredService.price.toLocaleString()}`
                    : undefined
                }
                icon={<FileSignature className="w-4 h-4" aria-hidden="true" />}
                delay={0.38}
                className="absolute bottom-6 left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-0 sm:bottom-14 z-30"
              />

              {/* Floating Card 3 — Lower Right */}
              <FloatingProfileCard
                badge="Specialization"
                title={secondaryCompany?.name || 'Compliance & IP Counsel'}
                subtitle={
                  secondaryCompany?.practiceAreas?.[0] ||
                  secondaryCompany?.headquarters ||
                  'Transparent scope & delivery'
                }
                icon={<Scale className="w-4 h-4" aria-hidden="true" />}
                delay={0.46}
                className="hidden md:block absolute bottom-2 right-12 lg:right-14 z-30"
              />
            </div>
          </div>
        </section>

        {/* TRUST STATEMENT / HORIZONTAL STRIP */}
        <section className="border-y border-[#DCD8D1] bg-[#EFEBE5]/60">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#414141] shrink-0">
              Trusted by businesses and professionals
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-8 gap-y-3 text-[15px] font-semibold text-[#080808]/65">
              {companies.length > 0 ? (
                companies.slice(0, 5).map((c) => (
                  <Link
                    key={c._id}
                    href={`/companies/${c.slug}`}
                    className="hover:text-[#080808] transition-colors whitespace-nowrap"
                  >
                    {c.name}
                  </Link>
                ))
              ) : (
                <>
                  <span>Verified Law Firms</span>
                  <span>Transparent Quoting</span>
                  <span>Secure Document Workflow</span>
                  <span>Unified Billing</span>
                </>
              )}
            </div>
          </div>
        </section>

        {/* EXPLORE LEGAL SERVICES */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-20 lg:py-24 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                Explore Legal Services
              </p>
              <h2 className="text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#080808]">
                Structured categories for every business requirement.
              </h2>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#080808] hover:text-[#438E91] transition-colors shrink-0"
            >
              View all services <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-44 rounded-2xl border border-[#DCD8D1] bg-[#EFEBE5]/50 animate-pulse" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <p className="text-[15px] text-[#414141]">No categories published yet. Browse all services directly.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.slice(0, 9).map((cat, idx) => {
                const Icon = (cat.icon && ICON_MAP[cat.icon]) || Scale;
                return (
                  <ScrollReveal key={cat._id} variant="fade-up" delay={Math.min(idx * 0.04, 0.24)} className="h-full">
                    <Link
                      href={`/services?category=${cat.slug}`}
                      className="group h-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 flex flex-col justify-between gap-5 hover:border-[#080808] hover:-translate-y-0.5 transition-all"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="w-10 h-10 rounded-full bg-[#E4F0E8] text-[#438E91] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </span>
                          {typeof cat.serviceCount === 'number' && cat.serviceCount > 0 && (
                            <span className="text-[12px] font-medium text-[#414141]">
                              {cat.serviceCount} {cat.serviceCount === 1 ? 'service' : 'services'}
                            </span>
                          )}
                        </div>
                        <h3 className="text-[18px] font-bold text-[#080808]">{cat.name}</h3>
                        <p className="text-[14px] text-[#414141] line-clamp-2 leading-relaxed">
                          {cat.description}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#438E91]">
                        Explore <ArrowRight className="w-3.5 h-3.5 lp-cta-arrow" aria-hidden="true" />
                      </span>
                    </Link>
                  </ScrollReveal>
                );
              })}
            </div>
          )}
        </section>

        {/* FEATURED LEGAL PROFESSIONALS */}
        {(companies.length > 0 || consultants.length > 0) && (
          <section id="consultants" className="border-t border-[#DCD8D1] bg-[#EFEBE5]/50 py-20 lg:py-24">
            <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                    Featured Legal Professionals
                  </p>
                  <h2 className="text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#080808]">
                    Work with verified firms and legal specialists.
                  </h2>
                </div>
                <Link
                  href="/companies"
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#080808] hover:text-[#438E91] transition-colors shrink-0"
                >
                  Browse directory <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              {consultants.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {consultants.slice(0, 6).map((cons, idx) => (
                    <ScrollReveal key={cons._id} variant="fade-up" delay={Math.min(idx * 0.05, 0.25)} className="h-full">
                      <div className="h-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 flex flex-col justify-between gap-5 hover:border-[#080808]/50 hover:-translate-y-0.5 transition-all">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-[18px] font-bold text-[#080808]">{cons.name}</h3>
                              <p className="text-[13px] text-[#414141] mt-1">
                                {cons.yearsOfExperience} yrs experience &middot;{' '}
                                <strong className="text-[#080808]">
                                  {cons.currency} {cons.hourlyRate.toLocaleString()}/hr
                                </strong>
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F0E8] px-2.5 py-1 text-[11px] font-semibold text-[#438E91] shrink-0">
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Consultant
                            </span>
                          </div>
                          <p className="text-[14px] text-[#414141] line-clamp-2 leading-relaxed">
                            {cons.bio}
                          </p>
                          {cons.expertise.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {cons.expertise.slice(0, 3).map((area) => (
                                <span
                                  key={area}
                                  className="px-2.5 py-1 rounded-full text-[12px] font-medium bg-[#F7F4EF] border border-[#DCD8D1] text-[#080808]"
                                >
                                  {area}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setBookingConsultant(cons)}
                          className="inline-flex items-center justify-center rounded-full border border-[#080808] bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium hover:bg-[#438E91] hover:border-[#438E91] active:translate-y-[1px] transition-all"
                        >
                          Book Consultation
                        </button>
                      </div>
                    </ScrollReveal>
                  ))}
                </div>
              )}

              {companies.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {companies.slice(0, 6).map((comp, idx) => (
                  <ScrollReveal key={comp._id} variant="fade-up" delay={Math.min(idx * 0.05, 0.25)} className="h-full">
                    <div
                      className="h-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 flex flex-col justify-between gap-5 hover:border-[#080808]/50 hover:-translate-y-0.5 transition-all"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-[18px] font-bold text-[#080808]">{comp.name}</h3>
                            <p className="text-[13px] text-[#414141] inline-flex items-center gap-1 mt-1">
                              <MapPin className="w-3.5 h-3.5 text-[#438E91]" aria-hidden="true" />
                              {comp.headquarters}
                            </p>
                          </div>
                          {comp.verificationStatus === 'VERIFIED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F0E8] px-2.5 py-1 text-[11px] font-semibold text-[#438E91] shrink-0">
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Verified
                            </span>
                          )}
                        </div>
                        {comp.introduction && (
                          <p className="text-[14px] text-[#414141] line-clamp-2 leading-relaxed">
                            {comp.introduction}
                          </p>
                        )}
                        {comp.practiceAreas && comp.practiceAreas.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {comp.practiceAreas.slice(0, 3).map((area) => (
                              <span
                                key={area}
                                className="px-2.5 py-1 rounded-full text-[12px] font-medium bg-[#F7F4EF] border border-[#DCD8D1] text-[#080808]"
                              >
                                {area}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <Link
                        href={`/companies/${comp.slug}`}
                        className="inline-flex items-center justify-center rounded-full border border-[#080808] text-[#080808] px-5 py-2.5 text-[14px] font-medium hover:bg-[#080808] hover:text-[#FFFFFF] active:translate-y-[1px] transition-all"
                      >
                        View Profile
                      </Link>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
              )}
            </div>
          </section>
        )}

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-20 lg:py-24 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
              How It Works
            </p>
            <h2 className="text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#080808]">
              From discovery to delivery in four clear steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {HOW_IT_WORKS_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.number} variant="fade-up" delay={idx * 0.06} className="h-full">
                  <div className="h-full rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 space-y-4 hover:border-[#080808]/40 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold text-[#438E91]">{step.number}</span>
                      <span className="w-9 h-9 rounded-full bg-[#E4F0E8] text-[#438E91] flex items-center justify-center">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="text-[18px] font-bold text-[#080808]">{step.title}</h3>
                    <p className="text-[14px] text-[#414141] leading-relaxed">{step.description}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* WHY LEGAL PARTNER + PROVIDER REGISTRATION CTA */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pb-20 lg:pb-24">
          <ScrollReveal variant="scale">
          <div className="rounded-[28px] bg-[#E4F0E8] border border-[#DCD8D1] p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                For Legal Service Providers
              </p>
              <h2 className="text-[clamp(2rem,3.6vw,3.2rem)] font-bold leading-[1.08] tracking-[-0.02em] text-[#080808]">
                Your expertise deserves the right platform.
              </h2>
              <p className="text-[16px] text-[#414141] leading-relaxed max-w-xl">
                Publish your services, receive structured client requests, send clear quotations, exchange documents, and manage billing from one dedicated workspace.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/auth/signup?role=PROVIDER"
                  className="inline-flex items-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-7 py-3.5 text-[15px] font-medium hover:bg-[#242424] active:translate-y-[1px] transition-all"
                >
                  Register as a Provider
                  <ArrowRight className="w-4 h-4 lp-cta-arrow" aria-hidden="true" />
                </Link>
                <Link
                  href="/providers/pricing"
                  className="inline-flex items-center gap-2 rounded-full border border-[#080808] bg-transparent text-[#080808] px-7 py-3.5 text-[15px] font-medium hover:bg-[#080808]/5 active:translate-y-[1px] transition-all"
                >
                  View Plans &amp; Pricing
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              {[
                'Verified company profile & service catalogue',
                'Direct booking & custom quotation workflows',
                'Secure client messaging & document delivery',
                'Integrated invoicing & payment tracking',
              ].map((benefit) => (
                <div
                  key={benefit}
                  className="flex items-center gap-3 rounded-xl bg-[#FFFFFF] border border-[#DCD8D1] px-4 py-3.5 text-[14px] font-medium text-[#080808]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#438E91] shrink-0" aria-hidden="true" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </div>
          </ScrollReveal>
        </section>

        {/* FAQ SECTION */}
        <section className="border-t border-[#DCD8D1] py-20 lg:py-24">
          <div className="max-w-[820px] mx-auto px-5 sm:px-8 space-y-10">
            <div className="text-center space-y-3">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                Frequently Asked Questions
              </p>
              <h2 className="text-[clamp(1.9rem,3vw,2.6rem)] font-bold tracking-[-0.02em] text-[#080808]">
                Clear answers before you begin.
              </h2>
            </div>

            <div className="space-y-3">
              {homeFaqs.map((faq, idx) => (
                <details
                  key={idx}
                  className="group rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] px-6 py-4"
                >
                  <summary className="list-none cursor-pointer flex items-center justify-between gap-4 text-[15px] font-semibold text-[#080808]">
                    <span>{faq.question}</span>
                    <span className="text-[#438E91] text-xl leading-none group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <p className="text-[14px] text-[#414141] leading-relaxed pt-3 mt-3 border-t border-[#DCD8D1]/70">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <CustomFooter />
      {bookingConsultant && (
        <ConsultantBookingModal
          consultant={bookingConsultant}
          onClose={() => setBookingConsultant(null)}
        />
      )}
    </div>
  );
}
