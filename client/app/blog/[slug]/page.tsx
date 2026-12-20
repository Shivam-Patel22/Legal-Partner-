'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsBlogPost } from '@/lib/cms';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';

function estimateReadTime(content?: string): string {
  const words = (content || '').split(/\s+/).filter(Boolean).length;
  const mins = Math.max(2, Math.ceil(words / 180));
  return `${mins} min read`;
}

export default function BlogArticlePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [post, setPost] = useState<CmsBlogPost | null>(null);
  const [related, setRelated] = useState<CmsBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);

    Promise.all([
      apiClient<CmsBlogPost>(`/cms/blog/${slug}`),
      apiClient<{ items: CmsBlogPost[] }>('/cms/blog?limit=4'),
    ])
      .then(([detailRes, listRes]) => {
        if (detailRes.success && detailRes.data) {
          setPost(detailRes.data);
        } else {
          setNotFound(true);
        }
        if (listRes.success && listRes.data?.items) {
          setRelated(listRes.data.items.filter((item) => item.slug !== slug).slice(0, 3));
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 min-w-0 max-w-[920px] w-full mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#080808] hover:text-[#438E91] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Insights
        </Link>

        {loading ? (
          <div className="space-y-4">
            <div className="h-10 w-2/3 rounded-xl bg-[#EFEBE5] animate-pulse" />
            <div className="h-72 rounded-2xl bg-[#EFEBE5] animate-pulse" />
          </div>
        ) : notFound || !post ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 space-y-2">
            <h1 className="text-3xl font-bold text-[#080808]">Article Not Found</h1>
            <p className="text-sm text-[#414141]">
              This article may have been unpublished or moved.
            </p>
          </div>
        ) : (
          <>
            <article className="space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
                  <span className="rounded-full bg-[#E4F0E8] px-3 py-1 font-semibold text-[#438E91]">
                    {post.type}
                  </span>
                  <span className="font-semibold text-[#414141]">{post.category}</span>
                </div>

                <h1 className="font-bold text-[clamp(1.9rem,4vw,3rem)] leading-[1.1] tracking-[-0.02em] text-[#080808]">
                  {post.title}
                </h1>

                <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#5c5a55]">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" aria-hidden="true" />
                    {post.authorName}
                    {post.authorTitle ? ` · ${post.authorTitle}` : ''}
                  </span>
                  {post.publishedAt && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      {new Date(post.publishedAt).toLocaleDateString()}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {estimateReadTime(post.content)}
                  </span>
                </div>
              </div>

              {post.featuredImageUrl && (
                <div className="relative w-full h-64 sm:h-[380px] rounded-2xl border border-[#DCD8D1] overflow-hidden bg-[#EFEBE5]">
                  <Image
                    src={post.featuredImageUrl}
                    alt={post.title}
                    fill
                    priority
                    sizes="(max-width: 920px) 100vw, 920px"
                    className="object-cover object-[50%_22%]"
                  />
                </div>
              )}

              <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 sm:p-10 space-y-5">
                <p className="text-[17px] font-semibold text-[#080808] leading-relaxed">
                  {post.excerpt}
                </p>
                <hr className="border-[#DCD8D1]" />
                <div className="text-[15px] sm:text-[16px] leading-[1.75] text-[#414141] whitespace-pre-line">
                  {post.content}
                </div>
              </div>

              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full text-[12px] border border-[#DCD8D1] bg-[#FFFFFF] text-[#414141]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </article>

            {related.length > 0 && (
              <section className="pt-8 border-t border-[#DCD8D1] space-y-5">
                <h2 className="text-[22px] font-bold text-[#080808]">Related Articles</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {related.map((item) => (
                    <Link
                      key={item._id}
                      href={`/blog/${item.slug}`}
                      className="group rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-5 flex flex-col justify-between gap-3 hover:border-[#080808]/50 transition-colors"
                    >
                      <div className="space-y-2">
                        <span className="inline-block rounded-full bg-[#E4F0E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#438E91]">
                          {item.type}
                        </span>
                        <h3 className="text-[16px] font-bold text-[#080808] leading-snug">
                          {item.title}
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#438E91]">
                        Read Article <ArrowRight className="w-3.5 h-3.5 lp-cta-arrow" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <CustomFooter />
    </div>
  );
}
