'use client';

import { Suspense, useEffect, useMemo, useRef, useState, useCallback } from 'react';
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
import { ShadcnButton } from '@/components/ui/ShadcnButton';
import { useServiceLists } from '@/lib/useServiceLists';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { ServiceFinder } from '@/components/marketplace/ServiceFinder';
import { CompareBar } from '@/components/marketplace/CompareBar';
import { ConsultantBookingModal, type PublicConsultant } from '@/components/consultant/ConsultantBookingModal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Card';

interface CategoryNode {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  serviceCount?: number;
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

interface SearchSuggestion {
  id: string;
  kind: 'service' | 'category' | 'consultant';
  label: string;
  sublabel: string;
  href?: string;
  categorySlug?: string;
  consultant?: PublicConsultant;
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

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    Promise.allSettled([
      apiClient<CategoryNode[]>('/categories').then((res) => {
        if (res.success && Array.isArray(res.data)) setCategories(res.data);
      }),
      apiClient<CatalogueItem[]>('/catalogue').then((res) => {
        if (res.success && Array.isArray(res.data)) setCatalogue(res.data);
      }),
    ]);
  }, []);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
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
    void fetchServices();
  }, [fetchServices]);

  const activeCategoryObj = categories.find((c) => c.slug === category || c._id === category);

  const totalCategoryServices = useMemo(
    () => categories.reduce((sum, c) => sum + (c.serviceCount || 0), 0),
    [categories]
  );

  // Build up to 3 real service previews per category from actual backend data
  const categoryPreviewsMap = useMemo(() => {
    const map = new Map<string, Array<{ title: string; slug: string }>>();
    for (const cat of categories) {
      const previews: Array<{ title: string; slug: string }> = [];
      const seen = new Set<string>();
      for (const svc of services) {
        if (svc.categoryId?._id === cat._id || svc.categoryId?.slug === cat.slug) {
          if (!seen.has(svc.slug)) {
            seen.add(svc.slug);
            previews.push({ title: svc.title, slug: svc.slug });
          }
        }
        if (previews.length >= 3) break;
      }
      if (previews.length < 3) {
        for (const catSvc of catalogue) {
          if (catSvc.categoryName.toLowerCase() === cat.name.toLowerCase() && !seen.has(catSvc.slug)) {
            seen.add(catSvc.slug);
            previews.push({ title: catSvc.title, slug: catSvc.slug });
          }
          if (previews.length >= 3) break;
        }
      }
      map.set(cat._id, previews);
    }
    return map;
  }, [categories, services, catalogue]);

  // Autocomplete suggestions derived strictly from real backend data
  const suggestions = useMemo<SearchSuggestion[]>(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const list: SearchSuggestion[] = [];
    const seen = new Set<string>();

    for (const c of categories) {
      if (c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) {
        list.push({
          id: `cat-${c._id}`,
          kind: 'category',
          label: c.name,
          sublabel: `${c.serviceCount ?? 0} service${c.serviceCount === 1 ? '' : 's'}`,
          categorySlug: c.slug,
        });
      }
      if (list.length >= 3) break;
    }

    for (const s of services) {
      if (
        !seen.has(s.slug) &&
        (s.title.toLowerCase().includes(q) ||
          s.shortDescription.toLowerCase().includes(q) ||
          (s.categoryId?.name || '').toLowerCase().includes(q))
      ) {
        seen.add(s.slug);
        list.push({
          id: `svc-${s._id}`,
          kind: 'service',
          label: s.title,
          sublabel: s.companyId?.name || s.categoryId?.name || 'Legal Service',
          href: `/services/${s.slug}`,
        });
      }
      if (list.length >= 7) break;
    }

    for (const cs of catalogue) {
      if (
        !seen.has(cs.slug) &&
        (cs.title.toLowerCase().includes(q) || cs.categoryName.toLowerCase().includes(q))
      ) {
        seen.add(cs.slug);
        list.push({
          id: `catlog-${cs._id}`,
          kind: 'service',
          label: cs.title,
          sublabel: cs.categoryName,
          href: `/services/${cs.slug}`,
        });
      }
      if (list.length >= 9) break;
    }

    for (const cons of consultants) {
      if (
        cons.name.toLowerCase().includes(q) ||
        cons.expertise.some((e) => e.toLowerCase().includes(q))
      ) {
        list.push({
          id: `cons-${cons._id}`,
          kind: 'consultant',
          label: cons.name,
          sublabel: `${cons.expertise.slice(0, 2).join(', ')} · ${cons.currency} ${cons.hourlyRate.toLocaleString()}/hr`,
          consultant: cons,
        });
      }
      if (list.length >= 11) break;
    }

    return list;
  }, [search, categories, services, catalogue, consultants]);

  const selectSuggestion = (item: SearchSuggestion) => {
    setShowSuggestions(false);
    setActiveSuggestionIdx(-1);
    if (item.kind === 'category' && item.categorySlug) {
      setCategory(item.categorySlug);
      setSubcategory('');
      setSearch('');
      setPage(1);
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (item.kind === 'consultant' && item.consultant) {
      setBookingConsultant(item.consultant);
    } else if (item.href) {
      router.push(item.href);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === 'Escape') setShowSuggestions(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeSuggestionIdx >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeSuggestionIdx]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveSuggestionIdx(-1);
    }
  };

  const selectCategory = (slug: string) => {
    setCategory(slug);
    setSubcategory('');
    setPage(1);
    if (slug) {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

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
    setShowSuggestions(false);
    router.replace('/services');
  };

  const hasActiveFilters = Boolean(
    search.trim() || category || subcategory || location.trim() || pricingModel || minPrice || maxPrice
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 min-w-0">
      {/* Priority 1: Search-First Header & Autocomplete Bar */}
      <section className="space-y-5">
        <div className="space-y-2 max-w-2xl">
          <h1 className="lp-font-serif text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-[#151515]">
            Find the right legal support.
          </h1>
          <p className="text-sm sm:text-base text-[#414141] leading-relaxed">
            Search verified legal offerings, explore structured practice categories, or book an approved independent consultant.
          </p>
        </div>

        <div ref={searchWrapRef} className="relative">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-[#4F9692] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                role="combobox"
                aria-controls="services-autocomplete-list"
                aria-expanded={showSuggestions && suggestions.length > 0}
                aria-autocomplete="list"
                aria-label="Search legal services, categories, or consultants"
                value={search}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShowSuggestions(true);
                  setActiveSuggestionIdx(-1);
                  setPage(1);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search by service name, practice area, or keyword..."
                className="w-full h-12 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] pl-11 pr-10 text-sm text-[#151515] placeholder:text-[#6B6B6B] focus:outline-none focus:border-[#4F9692] transition-colors shadow-[0_4px_14px_-8px_rgba(21,21,21,0.12)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setShowSuggestions(false);
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#6B6B6B] hover:text-[#151515] hover:bg-[#F4EFE7]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              aria-expanded={showAdvancedFilters}
              className="h-12 px-4 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] text-xs sm:text-sm font-semibold text-[#151515] hover:border-[#4F9692] inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#4F9692]" aria-hidden="true" />
              Filters
            </button>
          </div>

          {/* Autocomplete Dropdown */}
          {showSuggestions && search.trim().length > 0 && (
            <div
              id="services-autocomplete-list"
              role="listbox"
              className="absolute left-0 right-0 top-full mt-2 z-30 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] shadow-[0_18px_36px_-14px_rgba(21,21,21,0.2)] overflow-hidden"
            >
              {suggestions.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#6B6B6B]">
                  No direct matches for &ldquo;{search.trim()}&rdquo;. Press Enter or browse categories below.
                </div>
              ) : (
                <ul className="divide-y divide-[#DCD8D1]/50 max-h-80 overflow-y-auto">
                  {suggestions.map((item, idx) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={idx === activeSuggestionIdx}
                        onClick={() => selectSuggestion(item)}
                        className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                          idx === activeSuggestionIdx ? 'bg-[#F4EFE7]' : 'hover:bg-[#F4EFE7]/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#151515] truncate">{item.label}</p>
                          <p className="text-xs text-[#6B6B6B] truncate">{item.sublabel}</p>
                        </div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4F9692] shrink-0">
                          {item.kind}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Secondary Filters */}
        {showAdvancedFilters && (
          <div className="rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={subcategory}
              onChange={(e) => {
                setSubcategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by subcategory"
              disabled={!activeCategoryObj?.subcategories?.length}
              className="lp-input !h-10 text-xs disabled:opacity-50"
            >
              <option value="">All Subcategories</option>
              {activeCategoryObj?.subcategories?.map((s) => (
                <option key={s._id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="relative flex items-center">
              <MapPin className="w-3.5 h-3.5 text-[#4F9692] absolute left-3 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setPage(1);
                }}
                placeholder="City / Location"
                className="lp-input !h-10 !pl-9 text-xs w-full"
              />
            </div>

            <select
              value={pricingModel}
              onChange={(e) => {
                setPricingModel(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by pricing model"
              className="lp-input !h-10 text-xs"
            >
              <option value="">Any Pricing</option>
              <option value="FIXED">Fixed Price</option>
              <option value="STARTING_FROM">Starting From</option>
              <option value="QUOTATION">Custom Quotation</option>
            </select>

            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Min INR"
                className="lp-input !h-10 text-xs w-full"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Max INR"
                className="lp-input !h-10 text-xs w-full"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort services"
              className="lp-input !h-10 text-xs font-semibold"
            >
              <option value="newest">Newest Services</option>
              <option value="relevant">Most Relevant</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        )}

        {/* Priority 2: Horizontally Scrollable Category Navigation */}
        <nav aria-label="Service categories" className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => selectCategory('')}
            className={`shrink-0 h-9 px-4 rounded-full border text-xs font-semibold transition-colors ${
              category === ''
                ? 'bg-[#151515] text-[#FFFFFF] border-[#151515]'
                : 'bg-[#FFFFFF] text-[#151515] border-[#DCD8D1] hover:border-[#4F9692] hover:text-[#4F9692]'
            }`}
          >
            All Services ({totalCategoryServices})
          </button>
          {categories.map((cat) => {
            const active = category === cat.slug;
            return (
              <button
                key={cat._id}
                type="button"
                onClick={() => selectCategory(active ? '' : cat.slug)}
                className={`shrink-0 h-9 px-4 rounded-full border text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#151515] text-[#FFFFFF] border-[#151515]'
                    : 'bg-[#FFFFFF] text-[#151515] border-[#DCD8D1] hover:border-[#4F9692] hover:text-[#4F9692]'
                }`}
              >
                {cat.name} ({cat.serviceCount ?? 0})
              </button>
            );
          })}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 h-9 px-3 rounded-full text-xs font-semibold text-[#4F9692] hover:underline"
            >
              Reset
            </button>
          )}
        </nav>
      </section>

      {/* Priority 3: Refined Category Cards with Service Previews (default overview) */}
      {categories.length > 0 && !category && !search.trim() && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="lp-font-serif text-2xl text-[#151515]">Practice Categories</h2>
            <span className="text-xs font-medium text-[#6B6B6B]">{categories.length} categories</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => {
              const Icon = (cat.icon && CAT_ICON_MAP[cat.icon]) || Scale;
              const previews = categoryPreviewsMap.get(cat._id) || [];
              const count = cat.serviceCount ?? 0;
              return (
                <div
                  key={cat._id}
                  className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 flex flex-col justify-between gap-4 hover:border-[#4F9692] motion-safe:transition-colors shadow-[0_6px_20px_-14px_rgba(21,21,21,0.12)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <Icon className="w-5 h-5 text-[#4F9692] shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-[#6B6B6B]">
                        {count > 0 ? `${count} ${count === 1 ? 'service' : 'services'}` : 'Enquiry open'}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#151515]">{cat.name}</h3>
                      <p className="text-xs text-[#414141] line-clamp-2 mt-1 leading-relaxed">
                        {cat.description}
                      </p>
                    </div>
                    {previews.length > 0 && (
                      <ul className="space-y-1.5 pt-2 border-t border-[#DCD8D1]/60">
                        {previews.map((p) => (
                          <li key={p.slug}>
                            <Link
                              href={`/services/${p.slug}`}
                              className="text-xs font-medium text-[#151515] hover:text-[#4F9692] inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span className="w-1 h-1 rounded-full bg-[#4F9692] shrink-0" />
                              <span className="truncate">{p.title}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <ShadcnButton
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => selectCategory(cat.slug)}
                    className="w-fit group/btn mt-1"
                  >
                    Explore Services
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </ShadcnButton>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Guided Discovery (preserved) */}
      <ServiceFinder catalogue={catalogue} services={services} />

      {compareNotice && (
        <p role="status" className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {compareNotice}
        </p>
      )}

      {/* Priority 4: Service Listings */}
      <section ref={resultsRef} className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="lp-font-serif text-2xl text-[#151515]">
            {activeCategoryObj ? activeCategoryObj.name : 'Available Legal Services'}
          </h2>
          <span className="text-xs font-semibold text-[#6B6B6B]">
            {loading ? 'Loading offerings...' : `${total} offering${total === 1 ? '' : 's'} found`}
          </span>
        </div>

        {error ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#151515]">{error}</p>
            <Button variant="outline" onClick={fetchServices}>
              Retry
            </Button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-56 rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF]/70 animate-pulse" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-10 text-center space-y-3">
            <Briefcase className="w-8 h-8 mx-auto text-[#6B6B6B]" aria-hidden="true" />
            <h3 className="lp-font-serif text-2xl text-[#151515]">No Matching Services Found</h3>
            <p className="text-sm text-[#414141] max-w-md mx-auto">
              Try adjusting your search keywords or clearing active filters.
            </p>
            <div className="pt-2">
              <Button variant="outline" onClick={clearFilters}>
                Clear All Filters
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((svc) => (
              <div
                key={svc._id}
                className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-5 flex flex-col justify-between gap-4 hover:border-[#4F9692] motion-safe:transition-colors shadow-[0_6px_20px_-14px_rgba(21,21,21,0.1)]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    {svc.categoryId?.name && <StatusBadge tone="neutral">{svc.categoryId.name}</StatusBadge>}
                    <span className="text-xs font-bold text-[#4F9692]">
                      {svc.pricingModel === 'QUOTATION' || svc.price === undefined
                        ? 'Custom Quote'
                        : svc.pricingModel === 'STARTING_FROM'
                          ? `From ${svc.currency} ${svc.price.toLocaleString()}`
                          : `${svc.currency} ${svc.price.toLocaleString()}`}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[#151515]">{svc.title}</h3>
                    {svc.companyId && (
                      <div className="flex items-center gap-1.5 mt-1 text-xs text-[#6B6B6B]">
                        <span className="font-semibold text-[#151515]">{svc.companyId.name}</span>
                        {svc.companyId.verificationStatus === 'VERIFIED' && (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#4F9692]" aria-label="Verified Provider" />
                        )}
                        <span>&middot; {svc.companyId.headquarters}</span>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-[#414141] line-clamp-2">{svc.shortDescription}</p>

                  {(svc.estimatedDeliveryText || svc.estimatedDeliveryDays) && (
                    <p className="text-xs text-[#6B6B6B] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {svc.estimatedDeliveryText || `${svc.estimatedDeliveryDays} days estimated`}
                    </p>
                  )}
                </div>

                <div className="pt-2 flex items-center gap-2">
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
                        timeline:
                          svc.estimatedDeliveryText ||
                          (svc.estimatedDeliveryDays ? `${svc.estimatedDeliveryDays} days` : undefined),
                        location: svc.companyId?.headquarters,
                        shortDescription: svc.shortDescription,
                      })
                    }
                    aria-label={isSaved(svc.slug) ? `Remove ${svc.title} from saved` : `Save ${svc.title}`}
                    className={`h-[42px] w-[42px] shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                      isSaved(svc.slug)
                        ? 'bg-[#4F9692] text-white border-[#4F9692]'
                        : 'bg-[#FFFFFF] text-[#6B6B6B] border-[#DCD8D1] hover:border-[#4F9692] hover:text-[#4F9692]'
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
                        timeline:
                          svc.estimatedDeliveryText ||
                          (svc.estimatedDeliveryDays ? `${svc.estimatedDeliveryDays} days` : undefined),
                        location: svc.companyId?.headquarters,
                        shortDescription: svc.shortDescription,
                      });
                      if (res.limitReached) {
                        setCompareNotice('You can compare up to 3 services at a time.');
                        window.setTimeout(() => setCompareNotice(''), 3000);
                      }
                    }}
                    aria-label={isCompared(svc.slug) ? `Remove ${svc.title} from compare` : `Compare ${svc.title}`}
                    className={`h-[42px] w-[42px] shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                      isCompared(svc.slug)
                        ? 'bg-[#151515] text-white border-[#151515]'
                        : 'bg-[#FFFFFF] text-[#6B6B6B] border-[#DCD8D1] hover:border-[#4F9692] hover:text-[#4F9692]'
                    }`}
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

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
            <span className="text-xs font-bold text-[#151515]">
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
      </section>

      {/* Approved Legal Consultants */}
      {consultants.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-[#DCD8D1]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="lp-font-serif text-2xl text-[#151515]">Approved Legal Consultants</h2>
              <p className="text-xs text-[#414141]">
                Book 1-on-1 consultations with verified independent legal specialists (30-min increments).
              </p>
            </div>
            <span className="text-xs font-semibold text-[#4F9692]">{consultants.length} available</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {consultants.map((cons) => (
              <div
                key={cons._id}
                className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-5 flex flex-col justify-between gap-4 hover:border-[#4F9692] motion-safe:transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#151515]">{cons.name}</h3>
                      <p className="text-xs text-[#6B6B6B]">{cons.yearsOfExperience} yrs experience</p>
                    </div>
                    <StatusBadge tone="accent">Consultant</StatusBadge>
                  </div>
                  <p className="text-xs text-[#414141] line-clamp-2">{cons.bio}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cons.expertise.slice(0, 3).map((area) => (
                      <span
                        key={area}
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F4EFE7] border border-[#DCD8D1] text-[#151515]"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="pt-3 border-t border-[#DCD8D1]/60 flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[#151515]">
                    {cons.currency} {cons.hourlyRate.toLocaleString()}/hr
                  </span>
                  <Button variant="primary" onClick={() => setBookingConsultant(cons)}>
                    Book Consultation
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Services */}
      {recent.length > 0 && (
        <section className="pt-6 border-t border-[#DCD8D1] space-y-3">
          <h2 className="text-sm font-bold text-[#151515]">Recently Viewed</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {recent.map((item) => (
              <Link
                key={item.slug}
                href={`/services/${item.slug}`}
                className="shrink-0 w-60 p-3.5 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] hover:border-[#4F9692] transition-colors space-y-1"
              >
                <p className="text-xs font-semibold text-[#6B6B6B] truncate">{item.categoryName || 'Legal Service'}</p>
                <p className="text-sm font-bold text-[#151515] truncate">{item.title}</p>
                <p className="text-xs font-bold text-[#4F9692]">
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
    <div className="min-h-screen flex flex-col bg-[#F4EFE7] text-[#151515] overflow-x-hidden">
      <MarketplaceNavbar />
      <main className="flex-1 min-w-0">
        <Suspense fallback={<div className="max-w-[1200px] mx-auto px-4 py-12 text-sm">Loading marketplace...</div>}>
          <ServicesDirectoryContent />
        </Suspense>
      </main>
      <MarketplaceFooter />
    </div>
  );
}
