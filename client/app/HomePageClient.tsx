'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import localFont from 'next/font/local';
import { motion, useReducedMotion } from 'motion/react';
import {
  Search,
  MapPin,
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
  CheckCircle2,
  Clock,
  ChevronDown,
  Briefcase,
  MessageSquare,
  Layers,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsFaq, CmsPageConfig, CmsPageLookup } from '@/lib/cms';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { CategoryCombobox } from '@/components/ui/CategoryCombobox';
import { SplitText } from '@/components/reactbits/SplitText';
import { SpecularButton } from '@/components/reactbits/SpecularButton';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { ScrollReveal } from '@/components/reactbits/ScrollReveal';
import { CountUp } from '@/components/reactbits/CountUp';
import { FAQ_ITEMS } from './faq-data';

const MagicBento = dynamic(() => import('@/components/reactbits/MagicBento').then((m) => m.MagicBento));
const ScrollStack = dynamic(() => import('@/components/reactbits/ScrollStack').then((m) => m.ScrollStack));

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
  subcategories?: Array<{ _id: string }>;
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
  estimatedDeliveryText?: string;
  estimatedDeliveryDays?: number;
  categoryId?: { name: string; slug: string };
  companyId?: { name: string; slug: string; verificationStatus?: string };
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Building2,
  FileSignature,
  Lightbulb,
  Receipt,
  Users,
  ShieldCheck,
  Gavel,
  Landmark,
  Lock,
  Rocket,
  Scale,
  Briefcase,
};

function formatPrice(service: ServiceItem): string {
  if (service.pricingModel === 'QUOTATION' || service.price === undefined) {
    return 'Custom Quote';
  }
  const formatted = `${service.currency} ${service.price.toLocaleString()}`;
  return service.pricingModel === 'STARTING_FROM' ? `From ${formatted}` : formatted;
}

export function HomePageClient() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [totals, setTotals] = useState<{
    providers: number;
    services: number;
    categories: number;
    subcategories: number;
  } | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [cmsHome, setCmsHome] = useState<CmsPageConfig | null>(null);
  const [homeFaqs, setHomeFaqs] = useState<Array<{ question: string; answer: string }>>(FAQ_ITEMS);

  useEffect(() => {
    let active = true;
    const p1 = apiClient<CategoryItem[]>('/categories').then((catRes) => {
      if (!active) return;
      const catList = catRes.success && Array.isArray(catRes.data) ? catRes.data : [];
      setCategories(catList);
      const subCount = catList.reduce(
        (acc, c) => acc + (Array.isArray(c.subcategories) ? c.subcategories.length : 0),
        0
      );
      setTotals((prev) => ({
        providers: prev?.providers ?? 0,
        services: prev?.services ?? 0,
        categories: catList.length,
        subcategories: subCount,
      }));
    });

    const p2 = apiClient<{ items: CompanyItem[]; total?: number }>('/companies?limit=6').then((compRes) => {
      if (!active) return;
      const compList = compRes.success && compRes.data?.items ? compRes.data.items : [];
      setCompanies(compList);
      setTotals((prev) => ({
        providers: compRes.data?.total ?? compList.length,
        services: prev?.services ?? 0,
        categories: prev?.categories ?? 0,
        subcategories: prev?.subcategories ?? 0,
      }));
    });

    const p3 = apiClient<{ items: ServiceItem[]; total?: number }>('/services?limit=6&sort=relevant').then(
      (svcRes) => {
        if (!active) return;
        const svcList = svcRes.success && svcRes.data?.items ? svcRes.data.items : [];
        setServices(svcList);
        setTotals((prev) => ({
          providers: prev?.providers ?? 0,
          services: svcRes.data?.total ?? svcList.length,
          categories: prev?.categories ?? 0,
          subcategories: prev?.subcategories ?? 0,
        }));
      }
    );

    const p4 = apiClient<CmsPageLookup>('/cms/pages/home').then((cmsRes) => {
      if (!active || !cmsRes.success || !cmsRes.data) return;
      if (cmsRes.data.configured && !cmsRes.data.intentionallyUnpublished && cmsRes.data.page) {
        setCmsHome(cmsRes.data.page);
      }
    });

    const p5 = apiClient<{ configured: boolean; items: CmsFaq[] }>('/cms/faqs?homeOnly=true').then((faqRes) => {
      if (!active || !faqRes.success || !faqRes.data) return;
      if (faqRes.data.configured) {
        setHomeFaqs(faqRes.data.items.map((f) => ({ question: f.question, answer: f.answer })));
      }
    });

    Promise.allSettled([p1, p2, p3, p4, p5]).finally(() => {
      if (active) setLoadingData(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    if (locationFilter.trim()) params.set('location', locationFilter.trim());
    const qs = params.toString();
    router.push(qs ? `/services?${qs}` : '/services');
  };

  const bentoItems = categories.slice(0, 11).map((cat) => {
    const Icon = (cat.icon && ICON_MAP[cat.icon]) || Scale;
    return {
      id: cat._id,
      title: cat.name,
      description: cat.description,
      href: `/services?category=${cat.slug}`,
      badge:
        typeof cat.serviceCount === 'number' && cat.serviceCount > 0
          ? `${cat.serviceCount} Services`
          : undefined,
      icon: <Icon className="w-5 h-5" aria-hidden="true" />,
    };
  });

  const scrollStackSteps = [
    {
      number: '01',
      title: 'Explore Legal Services',
      description:
        'Search across structured legal categories and subcategories to find the exact service your business needs.',
      icon: <Search className="w-5 h-5" aria-hidden="true" />,
    },
    {
      number: '02',
      title: 'Compare Service Providers',
      description:
        'Review verified firm profiles, practice areas, transparent scope of work, and pricing models.',
      icon: <Building2 className="w-5 h-5" aria-hidden="true" />,
    },
    {
      number: '03',
      title: 'Book or Request a Service',
      description:
        'Book fixed-price packages directly or submit your requirements and documents for a custom quotation.',
      icon: <ClipboardCheck className="w-5 h-5" aria-hidden="true" />,
    },
    {
      number: '04',
      title: 'Track Your Booking',
      description:
        'Follow real-time booking status milestones, exchange secure messages, and manage invoices in one place.',
      icon: <CheckCircle2 className="w-5 h-5" aria-hidden="true" />,
    },
  ];

  return (
    <div className="lp-editorial min-h-screen flex flex-col">
      <MarketplaceNavbar />

      <main
        className={`${libreBaskerville.variable} flex-1`}
        style={{ '--font-lp-serif': 'var(--font-lp-home-serif)' } as React.CSSProperties}
      >
        {/* SECTION 2: HERO */}
        <section className="border-b border-[var(--lp-border)] lg:min-h-[calc(100svh-4rem)] lg:flex lg:items-center py-8 sm:py-10 lg:py-[clamp(1.25rem,3vh,3rem)] px-4 sm:px-6 overflow-x-clip">
          <div className="max-w-[1200px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-[clamp(0.85rem,2vh,1.5rem)]">
              <StatusBadge tone="accent">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                {cmsHome?.heroEyebrow || 'Legal Services Marketplace'}
              </StatusBadge>

              <h1 className="lp-font-serif font-bold text-[clamp(2.05rem,3.8vw,3.25rem)] leading-[1.12] text-[var(--lp-inverse)] tracking-tight">
                <SplitText
                  text={cmsHome?.heroHeading || 'Find the Right Legal Expertise for Your Business.'}
                  highlightWord="Expertise"
                />
              </h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.2 }}
                className="text-[clamp(0.95rem,1.1vw,1.125rem)] text-[var(--lp-text)] max-w-2xl leading-relaxed"
              >
                {cmsHome?.heroDescription ||
                  'Discover trusted legal service providers, explore professional services and get the legal support your business needs, all in one place.'}
              </motion.p>
              {(cmsHome?.companyIntro || cmsHome?.vision) && (
                <div className="space-y-1 text-sm text-[var(--lp-muted)] max-w-2xl">
                  {cmsHome.companyIntro && <p>{cmsHome.companyIntro}</p>}
                  {cmsHome.vision && (
                    <p>
                      <strong className="text-[var(--lp-inverse)]">Our Vision:</strong> {cmsHome.vision}
                    </p>
                  )}
                </div>
              )}

              {/* Prominent Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="p-2 rounded-2xl bg-[var(--lp-surface)] border border-[var(--lp-border)] shadow-[4px_4px_0_var(--lp-inverse)] grid grid-cols-1 sm:grid-cols-12 gap-2"
              >
                <div className="sm:col-span-5 relative flex items-center">
                  <Search
                    className="w-4 h-4 text-[var(--lp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search service or law firm..."
                    aria-label="Search legal services or law firms"
                    className="lp-input h-11 !pl-10 !pr-3 bg-[var(--lp-background)] text-sm"
                  />
                </div>

                <div className="sm:col-span-3">
                  <CategoryCombobox
                    categories={categories}
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                    placeholder="All Categories"
                  />
                </div>

                <div className="sm:col-span-2 relative flex items-center">
                  <MapPin
                    className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    placeholder="City"
                    aria-label="Location filter"
                    className="lp-input h-11 !pl-9 !pr-3 bg-[var(--lp-background)] text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full h-11 !py-0"
                    icon={<Search className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    Search
                  </Button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/services">
                  <SpecularButton trailingIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}>
                    Explore Services
                  </SpecularButton>
                </Link>
                <Link href="/auth/signup?role=PROVIDER">
                  <Button variant="secondary">Register as a Provider</Button>
                </Link>
              </div>
            </div>

            {/* Marketplace Preview Card */}
            <motion.div
              className="lg:col-span-5"
              initial={prefersReduced ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <Card className="p-[clamp(1.1rem,2.2vh,1.5rem)] space-y-[clamp(0.75rem,1.5vh,1.25rem)] bg-[var(--lp-surface)]">
                <div className="flex items-center justify-between border-b border-[var(--lp-border)] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--lp-muted)]">
                      Marketplace Workflow
                    </p>
                    <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
                      Structured Legal Discovery
                    </h2>
                  </div>
                  <StatusBadge tone="accent">Live Catalog</StatusBadge>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      step: '01',
                      title: 'Compare Verified Providers',
                      desc: 'Review practice areas, office locations, and verified firm profiles.',
                    },
                    {
                      step: '02',
                      title: 'Fixed Price or Custom Quote',
                      desc: 'Book standard services directly or request tailored quotations.',
                    },
                    {
                      step: '03',
                      title: 'Track Delivery & Documents',
                      desc: 'Centralized status timeline, messaging, and secure uploads.',
                    },
                  ].map((row) => (
                    <div
                      key={row.step}
                      className="p-3.5 rounded-xl bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-start gap-3 transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <span className="w-8 h-8 shrink-0 rounded-md bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] text-xs font-bold flex items-center justify-center">
                        {row.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--lp-inverse)]">{row.title}</p>
                        <p className="text-xs text-[var(--lp-muted)] mt-0.5 leading-relaxed">{row.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* REAL MARKETPLACE STATISTICS (COUNT UP) */}
        {totals && (totals.categories > 0 || totals.providers > 0 || totals.services > 0) && (
          <section className="border-b border-[var(--lp-border)] py-10 px-4 sm:px-6 bg-[var(--lp-surface)]/45">
            <div className="max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-5">
              {[
                { label: 'Available Categories', value: totals.categories },
                { label: 'Practice Subcategories', value: totals.subcategories },
                { label: 'Verified Providers', value: totals.providers },
                { label: 'Active Service Listings', value: totals.services },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-background)]"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                    {stat.label}
                  </p>
                  <p className="lp-font-serif font-bold text-3xl sm:text-4xl text-[var(--lp-inverse)] mt-1">
                    <CountUp to={stat.value} />
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 3: BROWSE LEGAL SERVICES (MAGIC BENTO) */}
        <section className="border-b border-[var(--lp-border)] py-16 px-4 sm:px-6">
          <div className="max-w-[1200px] mx-auto space-y-8">
            <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-primary-highlight)]">
                  Practice Taxonomy
                </p>
                <h2 className="lp-font-serif font-bold text-3xl sm:text-4xl text-[var(--lp-inverse)] mt-1">
                  Browse Legal Services by Category
                </h2>
              </div>
              <Link href="/services" className="lp-link text-sm font-bold inline-flex items-center gap-1.5">
                View All Services <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </ScrollReveal>

            <MagicBento items={bentoItems} />
          </div>
        </section>

        {/* SECTION 4: FEATURED LEGAL SERVICE PROVIDERS (SPOTLIGHT CARD) */}
        <section className="border-b border-[var(--lp-border)] py-16 px-4 sm:px-6 bg-[var(--lp-surface)]/45">
          <div className="max-w-[1200px] mx-auto space-y-8">
            <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-accent)]">
                  Verified Directory
                </p>
                <h2 className="lp-font-serif font-bold text-3xl sm:text-4xl text-[var(--lp-inverse)] mt-1">
                  Featured Legal Service Providers
                </h2>
              </div>
              <Link href="/companies" className="lp-link text-sm font-bold inline-flex items-center gap-1.5">
                Browse All Law Firms <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </ScrollReveal>

            {loadingData ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-52 rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-background)]/60 animate-pulse"
                  />
                ))}
              </div>
            ) : companies.length === 0 ? (
              <Card className="p-8 text-center space-y-3 bg-[var(--lp-background)]">
                <Building2 className="w-8 h-8 mx-auto text-[var(--lp-muted)]" aria-hidden="true" />
                <h3 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
                  Verified Providers Onboarding
                </h3>
                <p className="text-sm text-[var(--lp-text)] max-w-lg mx-auto">
                  Only administrator-verified law firms and legal service companies appear here. Are you a legal service provider? Register your company to get verified.
                </p>
                <div className="pt-2">
                  <Link href="/auth/signup?role=PROVIDER">
                    <SpecularButton>Register as a Provider</SpecularButton>
                  </Link>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {companies.map((comp) => (
                  <SpotlightCard key={comp._id} className="p-5">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] flex items-center justify-center font-bold text-[var(--lp-inverse)] shrink-0">
                            {comp.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-[var(--lp-inverse)]">{comp.name}</h3>
                            <p className="text-xs text-[var(--lp-muted)] flex items-center gap-1">
                              <MapPin className="w-3 h-3" aria-hidden="true" /> {comp.headquarters}
                            </p>
                          </div>
                        </div>
                        <StatusBadge tone="accent">
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" /> Verified
                        </StatusBadge>
                      </div>

                      {comp.introduction && (
                        <p className="text-sm text-[var(--lp-text)] line-clamp-2">{comp.introduction}</p>
                      )}

                      {comp.practiceAreas && comp.practiceAreas.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {comp.practiceAreas.slice(0, 3).map((area) => (
                            <span
                              key={area}
                              className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-inverse)]"
                            >
                              {area}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <Link href={`/companies/${comp.slug}`} className="pt-4 block">
                      <Button variant="outline" className="w-full">
                        View Profile
                      </Button>
                    </Link>
                  </SpotlightCard>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 5: POPULAR LEGAL SERVICES (SPOTLIGHT CARD) */}
        <section className="border-b border-[var(--lp-border)] py-16 px-4 sm:px-6">
          <div className="max-w-[1200px] mx-auto space-y-8">
            <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-primary-highlight)]">
                  Published Offerings
                </p>
                <h2 className="lp-font-serif font-bold text-3xl sm:text-4xl text-[var(--lp-inverse)] mt-1">
                  Popular Legal Services
                </h2>
              </div>
              <Link href="/services" className="lp-link text-sm font-bold inline-flex items-center gap-1.5">
                Explore Marketplace <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </ScrollReveal>

            {loadingData ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-56 rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 animate-pulse"
                  />
                ))}
              </div>
            ) : services.length === 0 ? (
              <Card className="p-8 text-center space-y-3">
                <Briefcase className="w-8 h-8 mx-auto text-[var(--lp-muted)]" aria-hidden="true" />
                <h3 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
                  No Approved Service Listings Yet
                </h3>
                <p className="text-sm text-[var(--lp-text)] max-w-lg mx-auto">
                  Only administrator-approved service listings from verified providers are displayed here.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {services.map((svc) => (
                  <SpotlightCard key={svc._id} className="p-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        {svc.categoryId?.name && <StatusBadge tone="neutral">{svc.categoryId.name}</StatusBadge>}
                        <span className="text-xs font-bold text-[var(--lp-accent)]">
                          {formatPrice(svc)}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-[var(--lp-inverse)]">{svc.title}</h3>
                        {svc.companyId?.name && (
                          <p className="text-xs font-semibold text-[var(--lp-muted)] mt-0.5">
                            by {svc.companyId.name}
                          </p>
                        )}
                      </div>

                      <p className="text-sm text-[var(--lp-text)] line-clamp-2">{svc.shortDescription}</p>

                      {(svc.estimatedDeliveryText || svc.estimatedDeliveryDays) && (
                        <p className="text-xs text-[var(--lp-muted)] inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {svc.estimatedDeliveryText || `${svc.estimatedDeliveryDays} days estimated`}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 flex items-center gap-2">
                      <Link href={`/services/${svc.slug}`} className="flex-1">
                        <Button variant="primary" className="w-full">
                          Book Service
                        </Button>
                      </Link>
                      <Link href={`/services/${svc.slug}`}>
                        <Button variant="outline">View Details</Button>
                      </Link>
                    </div>
                  </SpotlightCard>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 6: HOW LEGAL PARTNER WORKS (SCROLL STACK) */}
        <section id="how-it-works" className="border-b border-[var(--lp-border)] py-16 px-4 sm:px-6 bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)]">
          <div className="max-w-[1040px] mx-auto space-y-10">
            <ScrollReveal className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-on-inverse)]/70">
                Simple, Structured Process
              </p>
              <h2 className="lp-font-serif font-bold text-3xl sm:text-4xl">
                How Legal Partner Works
              </h2>
            </ScrollReveal>

            <ScrollStack steps={scrollStackSteps} />
          </div>
        </section>

        {/* SECTION 7: WHY LEGAL PARTNER */}
        <section className="border-b border-[var(--lp-border)] py-16 px-4 sm:px-6">
          <div className="max-w-[1200px] mx-auto space-y-8">
            <ScrollReveal className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-primary-highlight)]">
                Platform Advantages
              </p>
              <h2 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)] mt-1">
                Why Legal Partner
              </h2>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { icon: Building2, title: 'Multiple Service Providers', desc: 'Explore offerings from independent law firms and legal service companies in one directory.' },
                { icon: Search, title: 'Convenient Service Discovery', desc: 'Filter by category, subcategory, location, and pricing model without cold outreach.' },
                { icon: Layers, title: 'Transparent Service Information', desc: 'Review scope of work, deliverables, and configured pricing before initiating a booking.' },
                { icon: ClipboardCheck, title: 'Structured Booking Requests', desc: 'Submit clear requirements and supporting documents for fixed-price or quotation workflows.' },
                { icon: CheckCircle2, title: 'Centralized Service Management', desc: 'Track booking status transitions, quotations, and invoices from one dashboard.' },
                { icon: MessageSquare, title: 'Organized Customer Communication', desc: 'Keep booking-linked conversations and files neatly scoped to each engagement.' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="p-5 space-y-2.5 bg-[var(--lp-background)]">
                    <Icon className="w-5 h-5 text-[var(--lp-accent)]" aria-hidden="true" />
                    <h3 className="text-base font-bold text-[var(--lp-inverse)]">{item.title}</h3>
                    <p className="text-sm text-[var(--lp-text)]">{item.desc}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 8: FOR LEGAL SERVICE PROVIDERS */}
        <section className="border-b border-[var(--lp-border)] py-16 px-4 sm:px-6 bg-[var(--lp-surface)]/55">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <ScrollReveal className="lg:col-span-6 space-y-4">
              <StatusBadge tone="highlight">For Law Firms & Legal Companies</StatusBadge>
              <h2 className="lp-font-serif font-bold text-3xl sm:text-4xl text-[var(--lp-inverse)]">
                Publish Your Legal Services and Manage Client Bookings
              </h2>
              <p className="text-base text-[var(--lp-text)] leading-relaxed">
                Register your firm, complete verification, and publish independent service listings with fixed pricing or custom quotation workflows.
              </p>
              <div className="pt-2">
                <Link href="/auth/signup?role=PROVIDER">
                  <SpecularButton trailingIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}>
                    Become a Service Provider
                  </SpecularButton>
                </Link>
              </div>
            </ScrollReveal>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: 'Create Company Profile', desc: 'Showcase practice areas, office locations, and team expertise.' },
                { title: 'Publish Legal Services', desc: 'List multiple independent services with clear deliverables.' },
                { title: 'Receive Customer Bookings', desc: 'Review incoming client briefs and supporting documents.' },
                { title: 'Manage Service Requests', desc: 'Send quotations, update progress, and complete engagements.' },
              ].map((step) => (
                <Card key={step.title} className="p-5 bg-[var(--lp-background)] space-y-1.5">
                  <h3 className="text-sm font-bold text-[var(--lp-inverse)]">{step.title}</h3>
                  <p className="text-xs text-[var(--lp-text)] leading-relaxed">{step.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 10: FAQ */}
        <section id="faq" className="border-b border-[var(--lp-border)] py-16 px-4 sm:px-6">
          <div className="max-w-[860px] mx-auto space-y-8">
            <ScrollReveal className="text-center space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-primary-highlight)]">
                Platform Policies & Answers
              </p>
              <h2 className="lp-font-serif font-bold text-3xl sm:text-4xl text-[var(--lp-inverse)]">
                Frequently Asked Questions
              </h2>
              <div>
                <Link href="/faqs" className="text-xs font-bold underline text-[var(--lp-inverse)]">
                  View all FAQs &rarr;
                </Link>
              </div>
            </ScrollReveal>

            <div className="space-y-3">
              {homeFaqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.question}
                    className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-[var(--lp-inverse)]"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[var(--lp-text)] leading-relaxed border-t border-[var(--lp-border)]/30 pt-3 bg-[var(--lp-background)]">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 11: FINAL CTA */}
        <section className="py-16 px-4 sm:px-6">
          <div className="max-w-[1000px] mx-auto">
            <Card className="p-8 sm:p-12 text-center space-y-5 bg-[var(--lp-surface)]">
              <h2 className="lp-font-serif font-bold text-3xl sm:text-5xl text-[var(--lp-inverse)]">
                Your Legal Support Starts Here.
              </h2>
              <p className="text-base text-[var(--lp-text)] max-w-xl mx-auto">
                Explore verified legal service listings or register your law firm to connect with businesses seeking legal expertise.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link href="/services">
                  <SpecularButton trailingIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}>
                    Explore Legal Services
                  </SpecularButton>
                </Link>
                <Link href="/auth/signup?role=PROVIDER">
                  <Button variant="secondary">Become a Service Provider</Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <MarketplaceFooter />
    </div>
  );
}
