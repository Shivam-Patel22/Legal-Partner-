'use client';

import { useEffect, useState, useMemo } from 'react';
import { ChevronDown, Search, HelpCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsFaq } from '@/lib/cms';
import { FAQ_ITEMS } from '@/app/faq-data';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function FaqsPage() {
  const [faqs, setFaqs] = useState<Array<{ _id?: string; question: string; answer: string; category: string }>>(
    FAQ_ITEMS.map((item) => ({ ...item, category: 'Marketplace' }))
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient<{ configured: boolean; items: CmsFaq[] }>('/cms/faqs').then((res) => {
      if (res.success && res.data?.configured) {
        setFaqs(res.data.items);
      }
      setLoading(false);
    });
  }, []);

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(faqs.map((f) => f.category || 'General')))],
    [faqs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((f) => {
      if (category !== 'ALL' && (f.category || 'General') !== category) return false;
      if (q && !f.question.toLowerCase().includes(q) && !f.answer.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [faqs, category, search]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[920px] w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <StatusBadge tone="accent">
            <HelpCircle className="w-3 h-3" aria-hidden="true" />
            Help & Policies
          </StatusBadge>
          <h1 className="lp-font-serif text-4xl sm:text-5xl text-[var(--lp-inverse)]">
            Frequently Asked Questions
          </h1>
          <p className="text-sm sm:text-base text-[var(--lp-muted)]">
            Clear answers about Legal Partner services, provider verification, bookings, quotations, and billing.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions..."
              className="lp-input !pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Button
                key={cat}
                variant={category === cat ? 'primary' : 'outline'}
                onClick={() => setCategory(cat)}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--lp-muted)]">Loading FAQs...</p>
        ) : filtered.length === 0 ? (
          <div className="lp-card p-8 text-center text-sm text-[var(--lp-muted)]">
            No matching FAQs found.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item._id || item.question}
                  className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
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
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
