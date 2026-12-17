'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsBlogPost } from '@/lib/cms';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { StatusBadge } from '@/components/ui/Card';

export default function BlogArticlePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [post, setPost] = useState<CmsBlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiClient<CmsBlogPost>(`/cms/blog/${slug}`).then((res) => {
      if (res.success && res.data) {
        setPost(res.data);
      } else {
        setNotFound(true);
      }
      setLoading(false);
    });
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[860px] w-full mx-auto px-4 sm:px-6 py-12 space-y-6">
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lp-inverse)] underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Insights
        </Link>

        {loading ? (
          <p className="text-sm text-[var(--lp-muted)]">Loading article...</p>
        ) : notFound || !post ? (
          <div className="lp-card p-8 space-y-2">
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">Article Not Found</h1>
            <p className="text-sm text-[var(--lp-muted)]">This article may have been unpublished or moved.</p>
          </div>
        ) : (
          <article className="space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="accent">{post.type}</StatusBadge>
                <span className="text-xs font-semibold text-[var(--lp-muted)]">{post.category}</span>
              </div>
              <h1 className="lp-font-serif text-3xl sm:text-5xl text-[var(--lp-inverse)] leading-tight">
                {post.title}
              </h1>
              <div className="flex flex-wrap gap-4 text-xs text-[var(--lp-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  {post.authorName}
                  {post.authorTitle ? ` (${post.authorTitle})` : ''}
                </span>
                {post.publishedAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Published {new Date(post.publishedAt).toLocaleDateString()}
                  </span>
                )}
                {post.updatedAt && (
                  <span>Updated {new Date(post.updatedAt).toLocaleDateString()}</span>
                )}
              </div>
            </div>

            {post.featuredImageUrl && (
              <img
                src={post.featuredImageUrl}
                alt={post.title}
                className="w-full max-h-[420px] object-cover rounded-2xl border border-[var(--lp-border)]"
              />
            )}

            <div className="lp-card p-6 sm:p-8 space-y-4">
              <p className="text-base font-semibold text-[var(--lp-inverse)] leading-relaxed">{post.excerpt}</p>
              <hr className="border-[var(--lp-border)]/40" />
              <div className="text-sm sm:text-base leading-relaxed text-[var(--lp-text)] whitespace-pre-line">
                {post.content}
              </div>
            </div>

            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs border border-[var(--lp-border)] bg-[var(--lp-surface)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </article>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
