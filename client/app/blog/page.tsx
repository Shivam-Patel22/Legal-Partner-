'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, Calendar, User, ArrowRight, Newspaper } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsBlogPost } from '@/lib/cms';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function BlogListingPage() {
  const [posts, setPosts] = useState<CmsBlogPost[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '9' });
    if (q.trim()) params.set('q', q.trim());
    if (typeFilter !== 'ALL') params.set('type', typeFilter);
    const res = await apiClient<{ items: CmsBlogPost[]; total: number }>(`/cms/blog?${params.toString()}`);
    if (res.success && res.data) {
      setPosts(res.data.items || []);
      setTotal(res.data.total || 0);
    }
    setLoading(false);
  }, [page, q, typeFilter]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <StatusBadge tone="accent">
            <Newspaper className="w-3 h-3" aria-hidden="true" />
            Insights & Announcements
          </StatusBadge>
          <h1 className="lp-font-serif text-4xl sm:text-5xl text-[var(--lp-inverse)]">
            Blog, Legal Insights & News
          </h1>
          <p className="text-sm sm:text-base text-[var(--lp-muted)] max-w-2xl">
            Industry updates, knowledge-sharing articles, and official announcements from Legal Partner.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Search articles, topics, or tags..."
              className="lp-input !pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'ARTICLE', 'INSIGHT', 'NEWS', 'ANNOUNCEMENT'] as const).map((t) => (
              <Button
                key={t}
                variant={typeFilter === t ? 'primary' : 'outline'}
                onClick={() => {
                  setPage(1);
                  setTypeFilter(t);
                }}
              >
                {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--lp-muted)]">Loading articles...</p>
        ) : posts.length === 0 ? (
          <Card className="p-8 text-center space-y-2 bg-[var(--lp-surface)]">
            <p className="font-bold text-[var(--lp-inverse)]">No published articles yet</p>
            <p className="text-xs text-[var(--lp-muted)]">
              Published legal insights, news, and company announcements will appear here.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Card key={post._id} className="p-5 bg-[var(--lp-surface)] flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {post.featuredImageUrl && (
                    <img
                      src={post.featuredImageUrl}
                      alt={post.title}
                      className="w-full h-44 object-cover rounded-xl border border-[var(--lp-border)]"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <StatusBadge tone="neutral">{post.type}</StatusBadge>
                    <span className="text-[var(--lp-muted)] font-semibold">{post.category}</span>
                  </div>
                  <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)] leading-snug">{post.title}</h2>
                  <p className="text-xs text-[var(--lp-text)] leading-relaxed line-clamp-3">{post.excerpt}</p>
                </div>

                <div className="pt-3 border-t border-[var(--lp-border)]/40 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-[var(--lp-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3 h-3" /> {post.authorName}
                    </span>
                    {post.publishedAt && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {new Date(post.publishedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <Link href={`/blog/${post.slug}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lp-inverse)] underline">
                    Read Article <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}

        {total > 9 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <span className="text-xs font-bold text-[var(--lp-muted)]">
              Page {page} of {Math.ceil(total / 9)}
            </span>
            <Button variant="outline" disabled={page * 9 >= total} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
