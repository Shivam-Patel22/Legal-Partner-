'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, ShieldCheck, Trash2, X } from 'lucide-react';
import { useServiceLists } from '@/lib/useServiceLists';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Card';

export function CompareBar() {
  const { compare, removeCompare, clearCompare } = useServiceLists();
  const [open, setOpen] = useState(false);

  if (compare.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] max-w-2xl rounded-xl border border-[var(--lp-border)] bg-[var(--lp-card)] shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--lp-inverse)]">
          <ArrowLeftRight className="w-4 h-4 text-[var(--lp-accent)]" aria-hidden="true" />
          <span>{compare.length} of 3 selected to compare</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={clearCompare} icon={<Trash2 className="w-3.5 h-3.5" />}>
            Clear
          </Button>
          <Button variant="primary" onClick={() => setOpen(true)}>
            Compare Services
          </Button>
        </div>
      </div>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Compare legal services"
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="w-full max-w-4xl rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-card)] shadow-2xl overflow-hidden my-8">
              <div className="px-6 py-4 bg-[var(--lp-surface)] border-b border-[var(--lp-border)] flex items-center justify-between gap-3">
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
                  Compare Services ({compare.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close comparison"
                  className="p-1.5 rounded-lg border border-[var(--lp-border)] text-[var(--lp-muted)] hover:text-[var(--lp-inverse)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[560px]">
                  <thead>
                    <tr className="border-b border-[var(--lp-border)]">
                      <th className="py-2.5 px-3 text-[var(--lp-muted)] w-32">Detail</th>
                      {compare.map((item) => (
                        <th key={item.slug} className="py-2.5 px-3 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-sm text-[var(--lp-inverse)]">{item.title}</span>
                            <button
                              type="button"
                              onClick={() => removeCompare(item.slug)}
                              aria-label={`Remove ${item.title}`}
                              className="p-1 rounded text-[var(--lp-muted)] hover:text-rose-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--lp-border)]/70">
                    <tr>
                      <td className="py-3 px-3 font-semibold text-[var(--lp-muted)]">Category</td>
                      {compare.map((item) => (
                        <td key={item.slug} className="py-3 px-3 text-[var(--lp-text)]">
                          {item.categoryName || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-semibold text-[var(--lp-muted)]">Provider</td>
                      {compare.map((item) => (
                        <td key={item.slug} className="py-3 px-3 text-[var(--lp-inverse)]">
                          <div className="flex flex-col gap-1">
                            <span>{item.providerName || 'Marketplace Catalogue'}</span>
                            {item.verified && (
                              <StatusBadge tone="accent" className="w-fit">
                                <ShieldCheck className="w-3 h-3" /> Verified
                              </StatusBadge>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-semibold text-[var(--lp-muted)]">Pricing</td>
                      {compare.map((item) => (
                        <td key={item.slug} className="py-3 px-3 font-bold text-[var(--lp-accent)]">
                          {item.pricingModel === 'QUOTATION' || item.price === undefined
                            ? 'Custom Quote'
                            : `${item.currency || 'INR'} ${item.price.toLocaleString()}`}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-semibold text-[var(--lp-muted)]">Timeline</td>
                      {compare.map((item) => (
                        <td key={item.slug} className="py-3 px-3 text-[var(--lp-text)]">
                          {item.timeline || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-semibold text-[var(--lp-muted)]">Location</td>
                      {compare.map((item) => (
                        <td key={item.slug} className="py-3 px-3 text-[var(--lp-text)]">
                          {item.location || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-semibold text-[var(--lp-muted)]">Action</td>
                      {compare.map((item) => (
                        <td key={item.slug} className="py-3 px-3">
                          <Link href={`/services/${item.slug}`} onClick={() => setOpen(false)}>
                            <Button variant="primary" className="w-full">
                              View &amp; Book
                            </Button>
                          </Link>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
