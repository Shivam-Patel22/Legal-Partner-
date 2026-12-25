'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  ShieldCheck,
  Clock,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  X,
  Building2,
  Lightbulb,
  FileSignature,
  Receipt,
  Users,
  Scale,
  Gavel,
  Rocket,
  Lock,
  Bookmark,
  ArrowLeftRight,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useServiceLists } from '@/lib/useServiceLists';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { ServiceFinder } from '@/components/marketplace/ServiceFinder';
import { CompareBar } from '@/components/marketplace/CompareBar';
import { ConsultantBookingModal, type PublicConsultant } from '@/components/consultant/ConsultantBookingModal';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';

interface CategoryNode {
  _id: string;
  name: string;
  slug: string;
  subcategories?: Array<{ _id: string; name: string; slug: string }>;
}

interface ServiceItem {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  estimatedDeliveryDays?: number;
  estimatedDeliveryText?: string;
  ratingAverage?: number;
  ratingCount?: number;
  categoryId?: { _id: string; name: string; slug: string };
  subcategoryId?: { _id: string; name: string; slug: string };
  companyId?: {
    _id: string;
    name: string;
    slug: string;
    headquarters: string;
    verificationStatus: string;
  };
}

interface CatalogueItem {
  _id: string;
  title: string;
  slug: string;
  categoryName: string;
  shortDescription: string;
  icon?: string;
  pricingModel?: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency?: string;
  providerCount: number;
}

const CAT_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Building2,
  Lightbulb,
  FileSignature,
  Receipt,
  ShieldCheck,
  Users,
  Scale,
  Gavel,
  Rocket,
  Lock,
};

function ServicesDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { recent, toggleSave, isSaved, toggleCompare, isCompared } = useServiceLists();
  const [compareNotice, setCompareNotice] = useState('');

  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [consultants, setConsultants] = useState<PublicConsultant[]>([]);
  const [bookingConsultant, setBookingConsultant] = useState<PublicConsultant | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [subcategory, setSubcategory] = useState(searchParams.get('subcategory') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [pricingModel, setPricingModel] = useState(searchParams.get('pricingModel') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page') || '1'));

  useEffect(() => {
    apiClient<CategoryNode[]>('/categories').then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setCategories(res.data);
      }
    });
    apiClient<CatalogueItem[]>('/catalogue').then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setCatalogue(res.data);
      }
    });
  }, []);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);
    if (subcategory) params.set('subcategory', subcategory);
    if (location.trim()) params.set('location', location.trim());
    if (pricingModel) params.set('pricingModel', pricingModel);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort) params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '12');

    const [svcRes, consRes] = await Promise.all([
      apiClient<{
        items: ServiceItem[];
        total: number;
        totalPages: number;
      }>(`/services?${params.toString()}`),
      apiClient<PublicConsultant[]>(
        `/consultants/public${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`
      ),
    ]);

    if (svcRes.success && svcRes.data) {
      setServices(svcRes.data.items);
      setTotal(svcRes.data.total);
      setTotalPages(svcRes.data.totalPages);
    } else {
      setError(svcRes.error?.message || 'Unable to load legal services.');
    }

    if (consRes.success && Array.isArray(consRes.data)) {
      const minP = minPrice ? Number(minPrice) : null;
      const maxP = maxPrice ? Number(maxPrice) : null;
      const filtered = consRes.data.filter((c) => {
        if (minP !== null && Number.isFinite(minP) && c.hourlyRate < minP) return false;
        if (maxP !== null && Number.isFinite(maxP) && c.hourlyRate > maxP) return false;
        return true;
      });
      setConsultants(filtered);
    }
    setLoading(false);
  }, [search, category, subcategory, location, pricingModel, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const activeCategoryObj = categories.find((c) => c.slug === category || c._id === category);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setSubcategory('');
    setLocation('');
    setPricingModel('');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setPage(1);
    router.replace('/services');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-primary-highlight)]">
          Legal Service Marketplace
        </p>
        <h1 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)]">
          Explore Legal Services
        </h1>
        <p className="text-sm sm:text-base text-[var(--lp-text)] max-w-2xl">
          Compare transparent legal offerings from verified law firms and service providers. Book fixed-price packages or request custom quotations.
        </p>
      </div>

      {/* Interactive Guided Service Finder & Help Me Choose */}
      <ServiceFinder catalogue={catalogue} services={services} />

      {compareNotice && (
        <p role="status" className="text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
          {compareNotice}
        </p>
      )}

      {/* Filter Bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative flex items-center">
            <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search service or company name..."
              className="lp-input !pl-10 !pr-4"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubcategory('');
                setPage(1);
              }}
              aria-label="Filter by category"
              className="lp-input"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={subcategory}
              onChange={(e) => {
                setSubcategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by subcategory"
              disabled={!activeCategoryObj?.subcategories?.length}
              className="lp-input disabled:opacity-50"
            >
              <option value="">All Subcategories</option>
              {activeCategoryObj?.subcategories?.map((s) => (
                <option key={s._id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 relative flex items-center">
            <MapPin className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              placeholder="Location"
              className="lp-input !pl-10 !pr-4"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--lp-border)]/30">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lp-inverse)]">
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Pricing:
            </div>
            <select
              value={pricingModel}
              onChange={(e) => {
                setPricingModel(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by pricing model"
              className="lp-input !w-auto !py-1.5 text-xs"
            >
              <option value="">Any Pricing</option>
              <option value="FIXED">Fixed Price</option>
              <option value="STARTING_FROM">Starting From</option>
              <option value="QUOTATION">Custom Quotation</option>
            </select>

            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min price"
              className="lp-input !w-28 !py-1.5 text-xs"
            />
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max price"
              className="lp-input !w-28 !py-1.5 text-xs"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort services"
              className="lp-input !w-auto !py-1.5 text-xs font-semibold"
            >
              <option value="newest">Newest Services</option>
              <option value="relevant">Most Relevant</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>

            {(search || category || subcategory || location || pricingModel || minPrice || maxPrice) && (
              <Button variant="ghost" onClick={clearFilters} icon={<X className="w-3.5 h-3.5" />}>
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Standard Legal Services Catalogue */}
      {catalogue.length > 0 && !search && !category && !location && !pricingModel && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
              Standard Legal Services ({catalogue.length})
            </h2>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
              Global Catalogue
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {catalogue.map((catSvc) => {
              const Icon = (catSvc.icon && CAT_ICON_MAP[catSvc.icon]) || Scale;
              return (
                <SpotlightCard key={catSvc._id} className="p-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-9 h-9 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] flex items-center justify-center text-[var(--lp-inverse)]">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <StatusBadge tone={catSvc.providerCount > 0 ? 'accent' : 'neutral'}>
                        {catSvc.providerCount > 0
                          ? `${catSvc.providerCount} Provider${catSvc.providerCount === 1 ? '' : 's'}`
                          : 'Enquiry Open'}
                      </StatusBadge>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-primary-highlight)]">
                        {catSvc.categoryName}
                      </p>
                      <h3 className="text-base font-bold text-[var(--lp-inverse)] mt-0.5">{catSvc.title}</h3>
                    </div>
                    <p className="text-xs text-[var(--lp-text)] line-clamp-2">{catSvc.shortDescription}</p>
                    {catSvc.pricingModel && (
                      <p className="text-xs font-bold text-[var(--lp-inverse)]">
                        {catSvc.pricingModel === 'QUOTATION'
                          ? 'Custom Quotation'
                          : catSvc.price !== undefined
                            ? `${catSvc.pricingModel === 'STARTING_FROM' ? 'From ' : ''}${catSvc.currency || 'INR'} ${catSvc.price.toLocaleString()}`
                            : catSvc.pricingModel.replace('_', ' ')}
                      </p>
                    )}
                  </div>
                  <Link href={`/services/${catSvc.slug}`} className="pt-4 block">
                    <Button variant="outline" className="w-full" trailingIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                      Explore Services
                    </Button>
                  </Link>
                </SpotlightCard>
              );
            })}
          </div>
        </section>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
        <span>{loading ? 'Loading provider offerings...' : `${total} Provider Offering${total === 1 ? '' : 's'} Found`}</span>
      </div>

      {/* Results Grid */}
      {error ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--lp-primary-highlight)]">{error}</p>
          <Button variant="outline" onClick={fetchServices}>
            Retry
          </Button>
        </Card>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-60 rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 animate-pulse"
            />
          ))}
        </div>
      ) : services.length === 0 ? (
        <Card className="p-10 text-center space-y-3 bg-[var(--lp-background)]">
          <Briefcase className="w-8 h-8 mx-auto text-[var(--lp-muted)]" aria-hidden="true" />
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">No Matching Services Found</h2>
          <p className="text-sm text-[var(--lp-text)] max-w-md mx-auto">
            Try adjusting your search keywords or clearing filters. Only approved listings from verified providers are displayed.
          </p>
          <div className="pt-2">
            <Button variant="outline" onClick={clearFilters}>
              Clear All Filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((svc) => (
            <SpotlightCard key={svc._id} className="p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  {svc.categoryId?.name && <StatusBadge tone="neutral">{svc.categoryId.name}</StatusBadge>}
                  <span className="text-xs font-bold text-[var(--lp-accent)]">
                    {svc.pricingModel === 'QUOTATION' || svc.price === undefined
                      ? 'Custom Quote'
                      : svc.pricingModel === 'STARTING_FROM'
                        ? `From ${svc.currency} ${svc.price.toLocaleString()}`
                        : `${svc.currency} ${svc.price.toLocaleString()}`}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-bold text-[var(--lp-inverse)]">{svc.title}</h2>
                  {svc.companyId && (
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-[var(--lp-muted)]">
                      <span className="font-semibold text-[var(--lp-inverse)]">{svc.companyId.name}</span>
                      {svc.companyId.verificationStatus === 'VERIFIED' && (
                        <ShieldCheck className="w-3.5 h-3.5 text-[var(--lp-accent)]" aria-label="Verified Provider" />
                      )}
                      <span>· {svc.companyId.headquarters}</span>
                    </div>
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

              <div className="pt-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Link href={`/services/${svc.slug}`} className="flex-1">
                    <Button variant="primary" className="w-full" trailingIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                      View &amp; Book
                    </Button>
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      toggleSave({
                        id: svc._id,
                        slug: svc.slug,
                        title: svc.title,
                        categoryName: svc.categoryId?.name,
                        providerName: svc.companyId?.name,
                        verified: svc.companyId?.verificationStatus === 'VERIFIED',
                        pricingModel: svc.pricingModel,
                        price: svc.price,
                        currency: svc.currency,
                        timeline: svc.estimatedDeliveryText || (svc.estimatedDeliveryDays ? `${svc.estimatedDeliveryDays} days` : undefined),
                        location: svc.companyId?.headquarters,
                        shortDescription: svc.shortDescription,
                      })
                    }
                    aria-label={isSaved(svc.slug) ? `Remove ${svc.title} from saved` : `Save ${svc.title}`}
                    title={isSaved(svc.slug) ? 'Saved' : 'Save for later'}
                    className={`h-[42px] w-[42px] shrink-0 rounded-lg border flex items-center justify-center transition-colors ${isSaved(svc.slug)
                      ? 'bg-[var(--lp-accent)] text-white border-[var(--lp-accent)]'
                      : 'bg-[var(--lp-background)] text-[var(--lp-muted)] border-[var(--lp-border-neutral)] hover:border-[var(--lp-accent)] hover:text-[var(--lp-accent)]'
                      }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved(svc.slug) ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = toggleCompare({
                        id: svc._id,
                        slug: svc.slug,
                        title: svc.title,
                        categoryName: svc.categoryId?.name,
                        providerName: svc.companyId?.name,
                        verified: svc.companyId?.verificationStatus === 'VERIFIED',
                        pricingModel: svc.pricingModel,
                        price: svc.price,
                        currency: svc.currency,
                        timeline: svc.estimatedDeliveryText || (svc.estimatedDeliveryDays ? `${svc.estimatedDeliveryDays} days` : undefined),
                        location: svc.companyId?.headquarters,
                        shortDescription: svc.shortDescription,
                      });
                      if (res.limitReached) {
                        setCompareNotice('You can compare up to 3 services at a time.');
                        window.setTimeout(() => setCompareNotice(''), 3000);
                      }
                    }}
                    aria-label={isCompared(svc.slug) ? `Remove ${svc.title} from compare` : `Compare ${svc.title}`}
                    title={isCompared(svc.slug) ? 'Added to compare' : 'Add to compare'}
                    className={`h-[42px] w-[42px] shrink-0 rounded-lg border flex items-center justify-center transition-colors ${isCompared(svc.slug)
                      ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)] border-[var(--lp-inverse)]'
                      : 'bg-[var(--lp-background)] text-[var(--lp-muted)] border-[var(--lp-border-neutral)] hover:border-[var(--lp-accent)] hover:text-[var(--lp-accent)]'
                      }`}
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            icon={<ChevronLeft className="w-4 h-4" />}
          >
            Previous
          </Button>
          <span className="text-xs font-bold text-[var(--lp-inverse)]">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            trailingIcon={<ChevronRight className="w-4 h-4" />}
          >
            Next
          </Button>
        </div>
      )}
      {/* Approved Legal Consultants */}
      {consultants.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
                Approved Legal Consultants
              </h2>
              <p className="text-xs text-[var(--lp-muted)]">
                Book 1-on-1 consultations with verified independent legal specialists (30-min increments).
              </p>
            </div>
            <span className="text-xs font-semibold text-[var(--lp-accent)]">
              {consultants.length} available
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {consultants.map((cons) => (
              <SpotlightCard
                key={cons._id}
                className="p-5 flex flex-col justify-between gap-4 bg-[var(--lp-background)] border border-[var(--lp-border)]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[var(--lp-inverse)]">{cons.name}</h3>
                      <p className="text-xs text-[var(--lp-muted)]">
                        {cons.yearsOfExperience} yrs experience
                      </p>
                    </div>
                    <StatusBadge tone="accent">Consultant</StatusBadge>
                  </div>
                  <p className="text-xs text-[var(--lp-text)] line-clamp-2">{cons.bio}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cons.expertise.slice(0, 3).map((area) => (
                      <span
                        key={area}
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-inverse)]"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="pt-3 border-t border-[var(--lp-border)]/40 flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[var(--lp-inverse)]">
                    {cons.currency} {cons.hourlyRate.toLocaleString()}/hr
                  </span>
                  <Button variant="primary" onClick={() => setBookingConsultant(cons)}>
                    Book Consultation
                  </Button>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Services */}
      {recent.length > 0 && (
        <section className="pt-6 border-t border-[var(--lp-border)] space-y-3">
          <h2 className="text-sm font-bold text-[var(--lp-inverse)]">Recently Viewed</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {recent.map((item) => (
              <Link
                key={item.slug}
                href={`/services/${item.slug}`}
                className="shrink-0 w-60 p-3.5 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-card)] hover:border-[var(--lp-accent)] transition-colors space-y-1"
              >
                <p className="text-xs font-semibold text-[var(--lp-muted)] truncate">{item.categoryName || 'Legal Service'}</p>
                <p className="text-sm font-bold text-[var(--lp-inverse)] truncate">{item.title}</p>
                <p className="text-xs font-bold text-[var(--lp-accent)]">
                  {item.pricingModel === 'QUOTATION' || item.price === undefined
                    ? 'Custom Quote'
                    : `${item.currency || 'INR'} ${item.price.toLocaleString()}`}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <CompareBar />
      {bookingConsultant && (
        <ConsultantBookingModal
          consultant={bookingConsultant}
          onClose={() => setBookingConsultant(null)}
        />
      )}
    </div>
  );
}

export default function ServicesPage() {
  return (
    <div className="lp-editorial min-h-screen flex flex-col">
      <MarketplaceNavbar />
      <main className="flex-1">
        <Suspense fallback={<div className="max-w-[1200px] mx-auto px-4 py-12 text-sm">Loading marketplace...</div>}>
          <ServicesDirectoryContent />
        </Suspense>
      </main>
      <MarketplaceFooter />
    </div>
  );
}
