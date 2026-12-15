'use client';

import { useEffect, useState, useCallback } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { CountUp } from '@/components/reactbits/CountUp';
import { AnimatedList } from '@/components/reactbits/AnimatedList';
import {
  InvoiceDetailModal,
  getInvoiceStatusTone,
  type InvoiceRecord,
} from '@/components/marketplace/InvoiceDetailModal';

interface OverviewStats {
  totalCustomers: number;
  totalCompanies: number;
  verifiedProviders: number;
  pendingVerifications: number;
  publishedServices: number;
  pendingServiceApprovals: number;
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  openReports: number;
}

interface ProviderCompany {
  _id: string;
  name: string;
  slug: string;
  headquarters: string;
  legalEntityType: string;
  registrationNumber?: string;
  verificationStatus: string;
  ownerId?: { fullName: string; email: string };
}

interface ServiceListing {
  _id: string;
  title: string;
  status: string;
  isFeatured: boolean;
  pricingModel: string;
  price?: number;
  currency: string;
  companyId?: { name: string };
  categoryId?: { name: string };
}

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  isActive: boolean;
  serviceCount?: number;
}

export function MarketplaceAdminSection() {
  const [subTab, setSubTab] = useState<'overview' | 'providers' | 'services' | 'catalogue' | 'categories' | 'bookings' | 'invoices' | 'reports'>('overview');
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [providers, setProviders] = useState<ProviderCompany[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [catalogueItems, setCatalogueItems] = useState<Array<{ _id: string; title: string; slug: string; categoryName: string; shortDescription: string; status: string; order: number; subServices: string[] }>>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [bookings, setBookings] = useState<Array<{ _id: string; bookingCode: string; status: string; serviceId?: { title: string }; companyId?: { name: string }; customerId?: { fullName: string } }>>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [invoiceSummary, setInvoiceSummary] = useState<{ totalInvoiced: number; totalCollected: number; outstanding: number }>({
    totalInvoiced: 0,
    totalCollected: 0,
    outstanding: 0,
  });
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [reports, setReports] = useState<Array<{ _id: string; targetType: string; reason: string; status: string }>>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    const [ovRes, provRes, svcRes, catLogRes, catRes, bkRes, invRes, repRes] = await Promise.all([
      apiClient<OverviewStats>('/marketplace-admin/overview'),
      apiClient<ProviderCompany[]>('/marketplace-admin/providers'),
      apiClient<ServiceListing[]>('/marketplace-admin/services'),
      apiClient<typeof catalogueItems>('/catalogue/admin/all'),
      apiClient<CategoryItem[]>('/categories?includeInactive=true'),
      apiClient<Array<{ _id: string; bookingCode: string; status: string; serviceId?: { title: string }; companyId?: { name: string }; customerId?: { fullName: string } }>>('/marketplace-admin/bookings'),
      apiClient<{ items: InvoiceRecord[]; summary: { totalInvoiced: number; totalCollected: number; outstanding: number } }>('/marketplace-admin/invoices'),
      apiClient<Array<{ _id: string; targetType: string; reason: string; status: string }>>('/marketplace-admin/reports'),
    ]);
    if (ovRes.success && ovRes.data) setStats(ovRes.data);
    if (provRes.success && Array.isArray(provRes.data)) setProviders(provRes.data);
    if (svcRes.success && Array.isArray(svcRes.data)) setServices(svcRes.data);
    if (catLogRes.success && Array.isArray(catLogRes.data)) setCatalogueItems(catLogRes.data);
    if (catRes.success && Array.isArray(catRes.data)) setCategories(catRes.data);
    if (bkRes.success && Array.isArray(bkRes.data)) setBookings(bkRes.data);
    if (invRes.success && invRes.data) {
      setInvoices(invRes.data.items || []);
      if (invRes.data.summary) setInvoiceSummary(invRes.data.summary);
    }
    if (repRes.success && Array.isArray(repRes.data)) setReports(repRes.data);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const verifyProvider = async (id: string, status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED') => {
    const res = await apiClient(`/marketplace-admin/providers/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.success) {
      setFeedback(`Provider updated to ${status}.`);
      await loadData();
    }
  };

  const moderateService = async (id: string, body: Record<string, unknown>) => {
    const res = await apiClient(`/marketplace-admin/services/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    if (res.success) {
      setFeedback('Service listing updated.');
      await loadData();
    }
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiClient('/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCatName.trim(), description: newCatDesc.trim() }),
    });
    if (res.success) {
      setNewCatName('');
      setNewCatDesc('');
      setFeedback('Category created.');
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">
            Legal Services Marketplace Governance
          </h2>
          <p className="text-xs text-[var(--lp-muted)]">
            Verify legal service providers, moderate service listings, configure categories, and oversee bookings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['overview', 'providers', 'services', 'catalogue', 'categories', 'bookings', 'invoices', 'reports'] as const).map((t) => (
            <Button
              key={t}
              variant={subTab === t ? 'primary' : 'outline'}
              onClick={() => setSubTab(t)}
              className="capitalize"
            >
              {t}
            </Button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl border border-[var(--lp-accent)] bg-[var(--lp-surface)] text-xs font-bold">
          {feedback}
        </div>
      )}

      {subTab === 'overview' && stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Customers', value: stats.totalCustomers },
            { label: 'Verified Providers', value: stats.verifiedProviders },
            { label: 'Pending Verifications', value: stats.pendingVerifications },
            { label: 'Published Services', value: stats.publishedServices },
            { label: 'Pending Services', value: stats.pendingServiceApprovals },
            { label: 'Total Bookings', value: stats.totalBookings },
            { label: 'Active Bookings', value: stats.activeBookings },
            { label: 'Completed Bookings', value: stats.completedBookings },
            { label: 'Registered Companies', value: stats.totalCompanies },
            { label: 'Open Reports', value: stats.openReports },
          ].map((k) => (
            <Card key={k.label} className="p-4 bg-[var(--lp-surface)]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">{k.label}</p>
              <p className="lp-font-serif text-3xl text-[var(--lp-inverse)] mt-1">
                <CountUp to={k.value} />
              </p>
            </Card>
          ))}
        </div>
      )}

      {subTab === 'providers' && (
        <Card className="p-5 space-y-3 bg-[var(--lp-background)]">
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Provider Verification Queue</h3>
          {providers.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No registered companies yet.</p>
          ) : (
            <AnimatedList
              items={providers}
              keyExtractor={(p) => p._id}
              renderItem={(p) => (
                <div className="p-4 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-sm text-[var(--lp-inverse)]">{p.name}</p>
                    <p className="text-[var(--lp-muted)]">
                      {p.legalEntityType} · {p.headquarters} · Owner: {p.ownerId?.email || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={p.verificationStatus === 'VERIFIED' ? 'accent' : 'neutral'}>
                      {p.verificationStatus}
                    </StatusBadge>
                    {p.verificationStatus !== 'VERIFIED' && (
                      <Button variant="primary" onClick={() => verifyProvider(p._id, 'VERIFIED')}>
                        Approve
                      </Button>
                    )}
                    {p.verificationStatus !== 'REJECTED' && (
                      <Button variant="destructive" onClick={() => verifyProvider(p._id, 'REJECTED')}>
                        Reject
                      </Button>
                    )}
                  </div>
                </div>
              )}
            />
          )}
        </Card>
      )}

      {subTab === 'services' && (
        <Card className="p-5 space-y-3 bg-[var(--lp-background)]">
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Service Listing Moderation</h3>
          {services.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No service listings yet.</p>
          ) : (
            services.map((s) => (
              <div key={s._id} className="p-4 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-sm text-[var(--lp-inverse)]">{s.title}</p>
                  <p className="text-[var(--lp-muted)]">
                    {s.companyId?.name} · {s.categoryId?.name} ·{' '}
                    {s.pricingModel === 'QUOTATION' ? 'Quote' : `${s.currency} ${s.price}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={s.status === 'ACTIVE' ? 'accent' : 'neutral'}>{s.status}</StatusBadge>
                  {s.status !== 'ACTIVE' && (
                    <Button variant="primary" onClick={() => moderateService(s._id, { status: 'ACTIVE' })}>
                      Approve
                    </Button>
                  )}
                  {s.status !== 'REJECTED' && (
                    <Button variant="destructive" onClick={() => moderateService(s._id, { status: 'REJECTED' })}>
                      Reject
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => moderateService(s._id, { isFeatured: !s.isFeatured })}
                  >
                    {s.isFeatured ? 'Unfeature' : 'Feature'}
                  </Button>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {subTab === 'catalogue' && (
        <Card className="p-5 space-y-3 bg-[var(--lp-background)]">
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
            Global Service Catalogue ({catalogueItems.length})
          </h3>
          {catalogueItems.map((item) => (
            <div key={item._id} className="p-4 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-sm text-[var(--lp-inverse)]">
                  #{item.order} · {item.title}
                </p>
                <p className="text-[var(--lp-muted)]">
                  {item.categoryName} · {item.subServices.length} sub-services
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={item.status === 'ACTIVE' ? 'accent' : 'neutral'}>{item.status}</StatusBadge>
                {item.status !== 'ACTIVE' && (
                  <Button
                    variant="primary"
                    onClick={async () => {
                      await apiClient(`/catalogue/admin/${item._id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: 'ACTIVE' }),
                      });
                      await loadData();
                    }}
                  >
                    Activate / Approve
                  </Button>
                )}
                {item.status === 'ACTIVE' && (
                  <Button
                    variant="outline"
                    onClick={async () => {
                      await apiClient(`/catalogue/admin/${item._id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: 'INACTIVE' }),
                      });
                      await loadData();
                    }}
                  >
                    Deactivate
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {subTab === 'categories' && (
        <div className="space-y-5">
          <Card className="p-5 space-y-3 bg-[var(--lp-background)]">
            <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Create New Category</h3>
            <form onSubmit={createCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                className="lp-input"
              />
              <input
                required
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short description"
                className="lp-input"
              />
              <Button type="submit" variant="primary">
                Add Category
              </Button>
            </form>
          </Card>

          <Card className="p-5 space-y-2 bg-[var(--lp-background)]">
            <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Configured Categories ({categories.length})</h3>
            {categories.map((c) => (
              <div key={c._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex items-center justify-between text-xs">
                <span className="font-bold">{c.name}</span>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={c.isActive ? 'accent' : 'neutral'}>
                    {c.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </StatusBadge>
                  <Button
                    variant="compact"
                    onClick={async () => {
                      await apiClient(`/categories/${c._id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isActive: !c.isActive }),
                      });
                      await loadData();
                    }}
                  >
                    {c.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {subTab === 'bookings' && (
        <Card className="p-5 space-y-3 bg-[var(--lp-background)]">
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Marketplace Bookings</h3>
          {bookings.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No bookings yet.</p>
          ) : (
            bookings.map((b) => (
              <div key={b._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex justify-between text-xs">
                <span>
                  <strong>{b.bookingCode}</strong> · {b.serviceId?.title} ({b.customerId?.fullName} → {b.companyId?.name})
                </span>
                <StatusBadge tone="neutral">{b.status}</StatusBadge>
              </div>
            ))
          )}
        </Card>
      )}

      {subTab === 'invoices' && (
        <Card className="p-5 space-y-4 bg-[var(--lp-background)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Invoices & Transactions</h3>
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="px-3 py-1 rounded-full bg-[var(--lp-surface)] border border-[var(--lp-border)] font-semibold">
                Invoiced: INR {invoiceSummary.totalInvoiced.toLocaleString()}
              </span>
              <span className="px-3 py-1 rounded-full bg-[var(--lp-surface)] border border-[var(--lp-border)] font-semibold text-emerald-700">
                Collected: INR {invoiceSummary.totalCollected.toLocaleString()}
              </span>
              <span className="px-3 py-1 rounded-full bg-[var(--lp-surface)] border border-[var(--lp-border)] font-semibold">
                Outstanding: INR {invoiceSummary.outstanding.toLocaleString()}
              </span>
            </div>
          </div>
          {invoices.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No invoices generated yet.</p>
          ) : (
            <div className="space-y-2">
              {invoices.map((inv) => {
                const bkObj = typeof inv.bookingId === 'object' ? inv.bookingId : undefined;
                const compObj = typeof inv.companyId === 'object' ? inv.companyId : undefined;
                const custObj = typeof inv.customerId === 'object' ? inv.customerId : undefined;
                return (
                  <div
                    key={inv._id}
                    className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[var(--lp-inverse)]">
                        {inv.invoiceNumber} · {inv.currency} {inv.totalAmount.toLocaleString()}
                      </p>
                      <p className="text-[var(--lp-muted)]">
                        {custObj?.fullName || 'Customer'} → {compObj?.name || 'Provider'} ({bkObj?.bookingCode || '—'})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone={getInvoiceStatusTone(inv.status)}>{inv.status}</StatusBadge>
                      <Button variant="compact" onClick={() => setSelectedInvoiceId(inv._id)}>
                        View / PDF
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {subTab === 'reports' && (
        <Card className="p-5 space-y-3 bg-[var(--lp-background)]">
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Listing & Review Reports</h3>
          {reports.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No open reports.</p>
          ) : (
            reports.map((r) => (
              <div key={r._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex justify-between text-xs">
                <span>
                  <strong>{r.targetType}</strong>: {r.reason}
                </span>
                <StatusBadge tone="neutral">{r.status}</StatusBadge>
              </div>
            ))
          )}
        </Card>
      )}
      <InvoiceDetailModal
        invoiceId={selectedInvoiceId}
        role="provider"
        onClose={() => setSelectedInvoiceId(null)}
        onUpdated={loadData}
      />
    </div>
  );
}
