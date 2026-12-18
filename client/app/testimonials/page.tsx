'use client';

import { useEffect, useState } from 'react';
import { Star, Quote } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsTestimonial } from '@/lib/cms';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Card, StatusBadge } from '@/components/ui/Card';

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<CmsTestimonial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient<CmsTestimonial[]>('/cms/testimonials').then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setTestimonials(res.data);
      }
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <StatusBadge tone="accent">
            <Quote className="w-3 h-3" aria-hidden="true" />
            Client Experiences
          </StatusBadge>
          <h1 className="lp-font-serif text-4xl sm:text-5xl text-[var(--lp-inverse)]">
            Testimonials & Success Stories
          </h1>
          <p className="text-sm sm:text-base text-[var(--lp-muted)] max-w-2xl">
            Verified customer experiences and success stories shared by organizations using Legal Partner.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--lp-muted)]">Loading testimonials...</p>
        ) : testimonials.length === 0 ? (
          <Card className="p-8 text-center space-y-2 bg-[var(--lp-surface)]">
            <p className="font-bold text-[var(--lp-inverse)]">No published testimonials yet</p>
            <p className="text-xs text-[var(--lp-muted)]">
              Approved customer testimonials and success stories will appear here once published.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <Card key={t._id} className="p-6 bg-[var(--lp-surface)] flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {t.featured && <StatusBadge tone="highlight">Featured Story</StatusBadge>}
                  {t.storyTitle && <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">{t.storyTitle}</h2>}
                  {typeof t.rating === 'number' && (
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                  )}
                  <p className="text-sm text-[var(--lp-text)] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                </div>

                <div className="pt-3 border-t border-[var(--lp-border)]/40 flex items-center gap-3">
                  {t.imageUrl && (
                    <img
                      src={t.imageUrl}
                      alt={t.authorName}
                      className="w-10 h-10 rounded-full object-cover border border-[var(--lp-border)]"
                    />
                  )}
                  <div className="text-xs">
                    <p className="font-bold text-[var(--lp-inverse)]">{t.authorName}</p>
                    <p className="text-[var(--lp-muted)]">
                      {[t.authorRole, t.companyName].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
