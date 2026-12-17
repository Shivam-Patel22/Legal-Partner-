'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Handshake } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsPartner } from '@/lib/cms';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function PartnersPage() {
  const [partners, setPartners] = useState<CmsPartner[]>([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient<CmsPartner[]>('/cms/partners').then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setPartners(res.data);
      }
      setLoading(false);
    });
  }, []);

  const filtered = partners.filter((p) => typeFilter === 'ALL' || p.type === typeFilter);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <StatusBadge tone="accent">
            <Handshake className="w-3 h-3" aria-hidden="true" />
            Clients & Strategic Alliances
          </StatusBadge>
          <h1 className="lp-font-serif text-4xl sm:text-5xl text-[var(--lp-inverse)]">
            Our Clients & Partners
          </h1>
          <p className="text-sm sm:text-base text-[var(--lp-muted)] max-w-2xl">
            Organizations, business partners, and strategic alliances collaborating with Legal Partner.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', 'All'],
              ['CLIENT', 'Clients'],
              ['PARTNER', 'Business Partners'],
              ['ALLIANCE', 'Strategic Alliances'],
              ['COLLABORATION', 'Collaborations'],
            ] as const
          ).map(([val, label]) => (
            <Button
              key={val}
              variant={typeFilter === val ? 'primary' : 'outline'}
              onClick={() => setTypeFilter(val)}
            >
              {label}
            </Button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-[var(--lp-muted)]">Loading clients and partners...</p>
        ) : filtered.length === 0 ? (
          <Card className="p-8 text-center space-y-2 bg-[var(--lp-surface)]">
            <p className="font-bold text-[var(--lp-inverse)]">No published clients or partners yet</p>
            <p className="text-xs text-[var(--lp-muted)]">
              Authorized client logos, business partners, and strategic alliances will appear here once published.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <Card key={item._id} className="p-6 bg-[var(--lp-surface)] flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge tone="neutral">{item.type}</StatusBadge>
                    {item.category && <span className="text-[11px] text-[var(--lp-muted)]">{item.category}</span>}
                  </div>
                  {item.logoUrl && (
                    <img
                      src={item.logoUrl}
                      alt={`${item.name} logo`}
                      className="h-14 w-auto object-contain rounded bg-white p-1.5 border border-[var(--lp-border)]"
                    />
                  )}
                  <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">{item.name}</h2>
                  <p className="text-xs text-[var(--lp-text)] leading-relaxed">{item.description}</p>
                </div>

                {item.websiteUrl && (
                  <a
                    href={item.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lp-inverse)] underline"
                  >
                    Visit Website <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
