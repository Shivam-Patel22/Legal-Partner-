'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Calendar, User, ArrowRight, Clock, RefreshCw } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsBlogPost } from '@/lib/cms';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';

const BLOG_CACHE_KEY = 'lp_blog_posts_cache_v1';

function estimateReadTime(excerpt?: string): string {
  const words = (excerpt || '').split(/\s+/).filter(Boolean).length;
  const mins = Math.max(3, Math.ceil(words / 12));
  return `${mins} min read`;
}

export default function BlogListingPage() {
  const [allPosts, setAllPosts] = useState<CmsBlogPost[]>([]);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback(async (background = false) => {
    if (!background) setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ items: CmsBlogPost[]; total: number }>(
        '/cms/blog?limit=50'
      );
      if (res.success && res.data) {
        const items = res.data.items || [];
        setAllPosts(items);
        try {
          sessionStorage.setItem(BLOG_CACHE_KEY, JSON.stringify(items));
        } catch {
          // ignore storage quota errors
        }
      } else if (!background) {
        setError(res.error?.message || 'Unable to load articles right now.');
      }
    } catch {
      if (!background) {
        setError('Unable to reach the insights service. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let hasCache = false;
    try {
      const cached = sessionStorage.getItem(BLOG_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as CmsBlogPost[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAllPosts(parsed);
          setLoading(false);
          hasCache = true;
        }
      }
    } catch {
      // ignore invalid cache
    }
    void loadPosts(hasCache);
  }, [loadPosts]);

  // Instant 0ms client-side filtering & search across loaded articles
  const filteredPosts = useMemo(() => {
    const query = q.trim().toLowerCase();
    return allPosts.filter((post) => {
      if (typeFilter !== 'ALL' && post.type !== typeFilter) return false;
      if (!query) return true;
      return (
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query) ||
        (post.tags || []).some((t) => t.toLowerCase().includes(query))
      );
    });
  }, [allPosts, q, typeFilter]);

  const total = filteredPosts.length;
  const pagePosts = useMemo(
    () => filteredPosts.slice((page - 1) * 9, page * 9),
    [filteredPosts, page]
  );

  const showFeatured = page === 1 && typeFilter === 'ALL' && !q.trim() && pagePosts.length > 1;
  const featuredPost = showFeatured ? pagePosts[0] : null;
  const gridPosts = showFeatured ? pagePosts.slice(1) : pagePosts;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 min-w-0 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 space-y-10">
        {/* A. HERO */}
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E4F0E8] border border-[#DCD8D1] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#080808]">
            <span className="w-2 h-2 rounded-full bg-[#438E91]" aria-hidden="true" />
            Insights &amp; Announcements
          </div>
          <h1 className="font-bold text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[1.08] tracking-[-0.03em] text-[#080808]">
            Blog, Legal Insights &amp; News
          </h1>
          <p className="text-[16px] text-[#414141] leading-relaxed">
            Industry perspectives, practical legal-operations guides, and platform announcements from My Legal Team.
          </p>
        </div>

        {/* C. SEARCH & FILTERS */}
        <div className="flex flex-col md:flex-row gap-3.5 md:items-center justify-between">
          <div className="relative flex-1 min-w-0 md:max-w-md">
            <Search
              className="w-4 h-4 text-[#5c5a55] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Search articles, categories, or tags..."
              aria-label="Search articles"
              className="w-full rounded-full border border-[#DCD8D1] bg-[#FFFFFF] pl-11 pr-4 py-2.5 text-[14px] text-[#080808] placeholder:text-[#78746d] focus:outline-2 focus:outline-[#438E91]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(['ALL', 'ARTICLE', 'INSIGHT', 'NEWS', 'ANNOUNCEMENT'] as const).map((t) => {
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setTypeFilter(t);
                  }}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold border transition-colors ${
                    active
                      ? 'bg-[#080808] text-[#FFFFFF] border-[#080808]'
                      : 'bg-[#FFFFFF] text-[#414141] border-[#DCD8D1] hover:border-[#080808] hover:text-[#080808]'
                  }`}
                >
                  {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* CONTENT STATES */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl border border-[#DCD8D1] bg-[#EFEBE5]/60 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 text-center space-y-3">
            <p className="text-[16px] font-bold text-[#080808]">{error}</p>
            <button
              type="button"
              onClick={() => void loadPosts(false)}
              className="inline-flex items-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium hover:bg-[#242424]"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : pagePosts.length === 0 ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-10 text-center space-y-2">
            <p className="text-[17px] font-bold text-[#080808]">No matching articles found</p>
            <p className="text-[14px] text-[#414141]">
              Try clearing your search query or switching to another category filter.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* B. FEATURED ARTICLE */}
            {featuredPost && (
              <Link
                href={`/blog/${featuredPost.slug}`}
                className="group grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-5 sm:p-6 hover:border-[#080808]/50 transition-colors"
              >
                <div className="lg:col-span-6 relative h-56 sm:h-72 overflow-hidden rounded-xl bg-[#E4F0E8] border border-[#DCD8D1]">
                  <Image
                    src={featuredPost.featuredImageUrl || '/images/hero-consultation.jpg'}
                    alt={featuredPost.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-[50%_22%] transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="lg:col-span-6 flex flex-col justify-between gap-4 py-1">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="rounded-full bg-[#E4F0E8] px-3 py-1 font-semibold text-[#438E91]">
                        Featured · {featuredPost.type}
                      </span>
                      <span className="font-medium text-[#414141]">{featuredPost.category}</span>
                    </div>
                    <h2 className="text-[24px] sm:text-[30px] font-bold leading-snug tracking-[-0.02em] text-[#080808]">
                      {featuredPost.title}
                    </h2>
                    <p className="text-[15px] text-[#414141] leading-relaxed line-clamp-3">
                      {featuredPost.excerpt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DCD8D1]/70">
                    <div className="flex items-center gap-4 text-[12px] text-[#5c5a55]">
                      {featuredPost.publishedAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          {new Date(featuredPost.publishedAt).toLocaleDateString()}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {estimateReadTime(featuredPost.excerpt)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#080808] group-hover:text-[#438E91] transition-colors">
                      Read Article <ArrowRight className="w-4 h-4 lp-cta-arrow" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {/* D. ARTICLE GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {gridPosts.map((post) => (
                <Link
                  key={post._id}
                  href={`/blog/${post.slug}`}
                  className="group rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-5 flex flex-col justify-between gap-4 hover:border-[#080808]/50 hover:-translate-y-0.5 transition-all"
                >
                  <div className="space-y-3">
                    <div className="relative h-44 w-full overflow-hidden rounded-xl border border-[#DCD8D1] bg-[#EFEBE5]">
                      <Image
                        src={post.featuredImageUrl || '/images/hero-consultation.jpg'}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-[50%_22%] transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="rounded-full bg-[#E4F0E8] px-2.5 py-0.5 font-semibold text-[#438E91]">
                        {post.type}
                      </span>
                      <span className="text-[#5c5a55] font-medium truncate">{post.category}</span>
                    </div>
                    <h2 className="text-[19px] font-bold text-[#080808] leading-snug">
                      {post.title}
                    </h2>
                    <p className="text-[13px] text-[#414141] leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DCD8D1]/70 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-[#5c5a55]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <User className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {post.authorName}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {estimateReadTime(post.excerpt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[12px]">
                      {post.publishedAt && (
                        <span className="inline-flex items-center gap-1 text-[#5c5a55]">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          {new Date(post.publishedAt).toLocaleDateString()}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-semibold text-[#080808] group-hover:text-[#438E91]">
                        Read more <ArrowRight className="w-3.5 h-3.5 lp-cta-arrow" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {total > 9 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-[#080808] px-5 py-2 text-[13px] font-semibold text-[#080808] disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-[13px] font-semibold text-[#414141]">
              Page {page} of {Math.ceil(total / 9)}
            </span>
            <button
              type="button"
              disabled={page * 9 >= total}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-full border border-[#080808] px-5 py-2 text-[13px] font-semibold text-[#080808] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </main>

      <CustomFooter />
    </div>
  );
}
