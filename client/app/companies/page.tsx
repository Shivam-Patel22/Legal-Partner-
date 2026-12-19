'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Search,
  MapPin,
  ShieldCheck,
  Building2,
  ArrowRight,
  Star,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';

interface CategoryItem {
  _id: string;
  name: string;
}

interface CompanyItem {
  _id: string;
  name: string;
  slug: string;
  introduction?: string;
  headquarters: string;
  practiceAreas: string[];
  verificationStatus: string;
  ratingAverage: number;
  ratingCount: number;
  activeServicesCount: number;
}

export default function CompaniesDirectoryPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [sort, setSort] = useState('rating');

  useEffect(() => {
    apiClient<CategoryItem[]>('/categories').then((res) => {
      if (res.success && Array.isArray(res.data)) setCategories(res.data);
    });
  }, []);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);
    if (location.trim()) params.set('location', location.trim());
    if (sort) params.set('sort', sort);

    const res = await apiClient<{ items: CompanyItem[] }>(`/companies?${params.toString()}`);
    if (res.success && res.data?.items) {
      setCompanies(res.data.items);
    }
    setLoading(false);
  }, [search, category, location, sort]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  return (
    <div className="lp-editorial min-h-screen flex flex-col">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--lp-accent)]">
            Verified Legal Providers
          </p>
          <h1 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)]">
            Browse Law Firms & Legal Companies
          </h1>
          <p className="text-sm sm:text-base text-[var(--lp-text)] max-w-2xl">
            Every provider listed here has completed administrator verification. Explore practice areas, office locations, and published services.
          </p>
        </div>

        <Card className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative flex items-center">
            <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search firm name or practice..."
              className="lp-input !pl-10 !pr-4"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="lp-input"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 relative flex items-center">
            <MapPin className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City / Location"
              className="lp-input !pl-10 !pr-4"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort companies"
              className="lp-input"
            >
              <option value="rating">Top Rated</option>
              <option value="newest">Newest</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </Card>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 animate-pulse" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <Card className="p-10 text-center space-y-3 bg-[var(--lp-background)]">
            <Building2 className="w-8 h-8 mx-auto text-[var(--lp-muted)]" aria-hidden="true" />
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">No Verified Providers Found</h2>
            <p className="text-sm text-[var(--lp-text)] max-w-md mx-auto">
              Only administrator-verified legal companies are listed in the public directory.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {companies.map((comp) => (
              <SpotlightCard key={comp._id} className="p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-[var(--lp-inverse)]">{comp.name}</h2>
                      <p className="text-xs text-[var(--lp-muted)] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5" /> {comp.headquarters}
                      </p>
                    </div>
                    <StatusBadge tone="accent">
                      <ShieldCheck className="w-3 h-3" /> Verified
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

                  <div className="flex items-center justify-between text-xs text-[var(--lp-muted)] pt-1">
                    <span>{comp.activeServicesCount} Active Service{comp.activeServicesCount === 1 ? '' : 's'}</span>
                    {comp.ratingCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--lp-inverse)]">
                        <Star className="w-3.5 h-3.5 fill-current text-[var(--lp-primary-highlight)]" />
                        {comp.ratingAverage.toFixed(1)} ({comp.ratingCount})
                      </span>
                    )}
                  </div>
                </div>

                <Link href={`/companies/${comp.slug}`} className="pt-4 block">
                  <Button variant="primary" className="w-full" trailingIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                    View Profile & Services
                  </Button>
                </Link>
              </SpotlightCard>
            ))}
          </div>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
