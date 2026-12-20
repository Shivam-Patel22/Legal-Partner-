'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Quote, RefreshCw, Star } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsTestimonial } from '@/lib/cms';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<CmsTestimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTestimonials = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<CmsTestimonial[]>('/cms/testimonials');
      if (res.success && Array.isArray(res.data)) {
        setTestimonials(res.data);
      } else {
        setError(res.error?.message || 'Unable to load testimonials right now.');
      }
    } catch {
      setError('Unable to reach the testimonials service. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTestimonials();
  }, [loadTestimonials]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 min-w-0 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 space-y-10">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E4F0E8] border border-[#DCD8D1] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#080808]">
            <Quote className="w-3.5 h-3.5 text-[#438E91]" aria-hidden="true" />
            Platform Experiences
          </div>
          <h1 className="font-bold text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[1.08] tracking-[-0.03em] text-[#080808]">
            Testimonials &amp; Success Stories
          </h1>
          <p className="text-[16px] text-[#414141] leading-relaxed">
            Illustrative sample stories and approved client experiences showing how businesses and legal providers use My Legal Team.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl border border-[#DCD8D1] bg-[#EFEBE5]/60 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-8 text-center space-y-3">
            <p className="text-[16px] font-bold text-[#080808]">{error}</p>
            <button
              type="button"
              onClick={() => void loadTestimonials()}
              className="inline-flex items-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium hover:bg-[#242424]"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : testimonials.length === 0 ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-10 text-center space-y-2">
            <p className="text-[17px] font-bold text-[#080808]">No published testimonials yet</p>
            <p className="text-[14px] text-[#414141]">
              Approved testimonials will appear here once published by platform administrators.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t) => {
              const isIllustrativeSample =
                /illustrative sample|sample client|sample provider/i.test(
                  `${t.authorName} ${t.authorRole || ''}`
                );
              return (
                <article
                  key={t._id}
                  className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 flex flex-col justify-between gap-5 shadow-[0_6px_20px_-10px_rgba(8,8,8,0.08)]"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {isIllustrativeSample ? (
                        <span className="rounded-full bg-[#EFEBE5] border border-[#DCD8D1] px-2.5 py-0.5 text-[11px] font-semibold text-[#414141]">
                          Illustrative Sample
                        </span>
                      ) : t.featured ? (
                        <span className="rounded-full bg-[#E4F0E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#438E91]">
                          Featured Story
                        </span>
                      ) : (
                        <span />
                      )}
                      {typeof t.rating === 'number' && !isIllustrativeSample && (
                        <div className="flex items-center gap-0.5 text-[#438E91]">
                          {Array.from({ length: t.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          ))}
                        </div>
                      )}
                    </div>

                    {t.storyTitle && (
                      <h2 className="text-[18px] font-bold text-[#080808] leading-snug">
                        {t.storyTitle}
                      </h2>
                    )}

                    <p className="text-[14px] text-[#414141] leading-relaxed">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#DCD8D1]/70 flex items-center gap-3">
                    {t.imageUrl && (
                      <img
                        src={t.imageUrl}
                        alt={t.authorName}
                        className="w-10 h-10 rounded-full object-cover border border-[#DCD8D1]"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#080808] truncate">
                        {t.authorName}
                      </p>
                      {(t.authorRole || t.companyName) && (
                        <p className="text-[12px] text-[#5c5a55] truncate">
                          {[t.authorRole, t.companyName].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section className="rounded-[28px] bg-[#E4F0E8] border border-[#DCD8D1] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-[#080808]">
              Have you used My Legal Team?
            </h2>
            <p className="text-[14px] sm:text-[15px] text-[#414141]">
              Share your experience through our customer feedback portal or explore available legal services.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/feedback"
              className="inline-flex items-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-3 text-[14px] font-semibold hover:bg-[#242424] transition-colors"
            >
              Share Feedback
              <ArrowRight className="w-4 h-4 lp-cta-arrow" aria-hidden="true" />
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center justify-center rounded-full border border-[#080808] text-[#080808] px-6 py-3 text-[14px] font-semibold hover:bg-[#080808]/5 transition-colors"
            >
              Explore Services
            </Link>
          </div>
        </section>
      </main>

      <CustomFooter />
    </div>
  );
}
