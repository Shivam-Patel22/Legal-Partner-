'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Globe,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiClient, API_BASE_URL } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

type SubSection =
  | 'overview'
  | 'traffic'
  | 'registrations'
  | 'conversions'
  | 'seo'
  | 'monitoring'
  | 'daily'
  | 'feedback';

type DatePreset = 'today' | 'yesterday' | '7d' | '30d' | '90d' | 'custom';

interface OverviewResponse {
  range: { preset: string; start: string; end: string; timezone: string };
  overview: {
    totalVisitors: number;
    totalRegistrations: number;
    totalCustomers: number;
    totalServiceProviders: number;
    totalConversions: number;
    totalRevenue: number;
    websiteUptimePercent: number;
    criticalErrorsCount: number;
  };
  traffic: {
    totalVisitors: number;
    uniqueVisitors: number;
    newVisitors: number;
    returningVisitors: number;
    totalSessions: number;
    pageViews: number;
    avgEngagementSeconds: number;
    sources: Record<string, number>;
    devices: Record<string, number>;
    topPages: Array<{ path: string; views: number }>;
    trends: Array<{ date: string; visitors: number; pageViews: number }>;
  };
  registrations: {
    totalCustomers: number;
    totalServiceProviders: number;
    newCustomers: number;
    newServiceProviders: number;
    completedRegistrations: number;
    failedRegistrations: number;
    abandonmentCount: number;
    completionRatePercent: number;
    funnel: Array<{ step: string; count: number }>;
  };
  conversions: {
    pricingViews: number;
    buyNowClicks: number;
    paymentInitiated: number;
    successfulPayments: number;
    failedPayments: number;
    completedPurchases: number;
    contactEnquiries: number;
    totalBookings: number;
    totalConversions: number;
    conversionRatePercent: number;
    paymentSuccessRatePercent: number;
    paymentFailureRatePercent: number;
    registrationToPurchasePercent: number;
    trafficToRegistrationPercent: number;
    revenue: number;
    popularPlans: Array<{ plan: string; selections: number }>;
    revenueTrends: Array<{ date: string; amount: number }>;
  };
  monitoring: {
    apiHealth: string;
    uptimePercent: number;
    avgResponseMs: number;
    frontendErrorsCount: number;
    backendErrorsCount: number;
    criticalErrorsCount: number;
    resolvedErrorsCount?: number;
    recentIncidents: Array<{
      _id: string;
      source: string;
      category?: string;
      severity: string;
      message: string;
      stack?: string;
      path?: string;
      method?: string;
      statusCode?: number;
      responseTimeMs?: number;
      requestId?: string;
      occurrenceCount?: number;
      lastOccurredAt?: string;
      resolutionStatus?: 'UNRESOLVED' | 'RESOLVED';
      resolvedAt?: string;
      resolutionNotes?: string;
      createdAt: string;
    }>;
  };
  integrations: {
    ga4: { status: string; label: string };
    searchConsole: { status: string; label: string; siteUrl: string | null };
    sentry: { status: string; label: string };
    uptime: { status: string; label: string };
    dailyEmail: { status: string; label: string };
    timezone: string;
  };
}

interface SeoReport {
  status: string;
  siteUrl: string | null;
  robotsStatus: string;
  sitemapStatus: string;
  lastSyncedAt?: string;
  metrics: { clicks: number; impressions: number; ctrPercent: number; avgPosition: number } | null;
  queries: Array<{ query: string; clicks: number; impressions: number; ctrPercent: number; position: number }>;
  pages: Array<{ page: string; clicks: number; impressions: number; ctrPercent: number; position: number }>;
  message: string;
}

interface DailyReport {
  _id: string;
  reportDate: string;
  timezone: string;
  totalVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  newCustomerRegistrations: number;
  newProviderRegistrations: number;
  totalConversions: number;
  successfulPayments: number;
  revenue: number;
  paymentFailures: number;
  uptimePercent: number;
  importantErrors: number;
  emailedAt?: string;
}

interface FeedbackResponse {
  summary: { total: number; avgRating: number; pending: number; reviewed: number; resolved: number };
  items: Array<{
    _id: string;
    rating: number;
    category: string;
    comments: string;
    isAnonymous: boolean;
    authorLabel: string;
    status: 'PENDING' | 'REVIEWED' | 'RESOLVED';
    adminNotes?: string;
    createdAt: string;
  }>;
}

function StatusPill({ status, label }: { status: string; label: string }) {
  const tone =
    status === 'CONNECTED'
      ? 'accent'
      : status === 'CONFIGURATION_REQUIRED'
      ? 'highlight'
      : 'neutral';
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}

export function AdminAnalyticsSection() {
  const [subTab, setSubTab] = useState<SubSection>('overview');
  const [preset, setPreset] = useState<DatePreset>('7d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [seo, setSeo] = useState<SeoReport | null>(null);
  const [dailyReports, setDailyReports] = useState<DailyReport[]>([]);
  const [feedback, setFeedback] = useState<FeedbackResponse | null>(null);
  const [fbSearch, setFbSearch] = useState('');
  const [fbStatus, setFbStatus] = useState('');
  const [fbCategory, setFbCategory] = useState('');
  const [expandedStackId, setExpandedStackId] = useState<string | null>(null);
  const [incidentFilter, setIncidentFilter] = useState<'ALL' | 'FRONTEND' | 'BACKEND' | 'CRITICAL' | 'UNRESOLVED' | 'RESOLVED'>('ALL');
  const [generatingReport, setGeneratingReport] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ preset });
      if (preset === 'custom' && customFrom && customTo) {
        qs.set('from', customFrom);
        qs.set('to', customTo);
      }
      const res = await apiClient<OverviewResponse>(`/platform-analytics/overview?${qs.toString()}`);
      if (res.success && res.data) setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [preset, customFrom, customTo]);

  const loadSeo = useCallback(async () => {
    const res = await apiClient<SeoReport>('/platform-analytics/seo');
    if (res.success && res.data) setSeo(res.data);
  }, []);

  const loadDailyReports = useCallback(async () => {
    const res = await apiClient<DailyReport[]>('/platform-analytics/reports/daily');
    if (res.success && res.data) setDailyReports(res.data);
  }, []);

  const loadFeedback = useCallback(async () => {
    const qs = new URLSearchParams();
    if (fbSearch.trim()) qs.set('search', fbSearch.trim());
    if (fbStatus) qs.set('status', fbStatus);
    if (fbCategory) qs.set('category', fbCategory);
    const res = await apiClient<FeedbackResponse>(`/platform-analytics/feedback?${qs.toString()}`);
    if (res.success && res.data) setFeedback(res.data);
  }, [fbSearch, fbStatus, fbCategory]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (subTab === 'seo' && !seo) void loadSeo();
    if (subTab === 'daily') void loadDailyReports();
    if (subTab === 'feedback') void loadFeedback();
  }, [subTab, seo, loadSeo, loadDailyReports, loadFeedback]);

  const handleGenerateDailyReport = async () => {
    setGeneratingReport(true);
    try {
      await apiClient('/platform-analytics/reports/daily/generate', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await loadDailyReports();
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleDownloadCsv = (reportDate: string) => {
    window.open(
      `${API_BASE_URL}/platform-analytics/reports/daily/${encodeURIComponent(reportDate)}/export?format=csv`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleUpdateFeedbackStatus = async (
    id: string,
    status: 'PENDING' | 'REVIEWED' | 'RESOLVED'
  ) => {
    const res = await apiClient(`/platform-analytics/feedback/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.success) await loadFeedback();
  };

  const SUB_TABS: Array<{ id: SubSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'traffic', label: 'Traffic', icon: TrendingUp },
    { id: 'registrations', label: 'Registrations', icon: UserCheck },
    { id: 'conversions', label: 'Conversions', icon: Users },
    { id: 'seo', label: 'SEO & Search Console', icon: Globe },
    { id: 'monitoring', label: 'System Monitoring', icon: Activity },
    { id: 'daily', label: 'Daily Reports', icon: Calendar },
    { id: 'feedback', label: 'Customer Feedback', icon: MessageSquare },
  ];

  const maxTrafficViews = Math.max(1, ...(data?.traffic.trends.map((t) => t.pageViews) || [1]));

  return (
    <div className="space-y-5">
      {/* Header + Date Range Filters */}
      <Card className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--lp-inverse)]">
            Analytics, SEO, Monitoring &amp; Acquisition Reports
          </h2>
          <p className="text-xs text-[var(--lp-muted)]">
            Real-time database telemetry, verified payment conversions, and integration health ({data?.range.timezone || 'Asia/Kolkata'}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['today', 'yesterday', '7d', '30d', '90d', 'custom'] as DatePreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                preset === p
                  ? 'bg-[#080808] text-white border-[#080808] dark:bg-[var(--lp-accent)] dark:border-[var(--lp-accent)]'
                  : 'border-[var(--lp-border)] text-[var(--lp-text)] hover:bg-[var(--lp-surface)]'
              }`}
            >
              {p === 'today'
                ? 'Today'
                : p === 'yesterday'
                ? 'Yesterday'
                : p === 'custom'
                ? 'Custom'
                : `Last ${p}`}
            </button>
          ))}
          {preset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2 py-1 text-xs border border-[var(--lp-border)] rounded"
                aria-label="From date"
              />
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2 py-1 text-xs border border-[var(--lp-border)] rounded"
                aria-label="To date"
              />
            </div>
          )}
          <Button
            variant="outline"
            onClick={() => void loadOverview()}
            loading={loading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </Card>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-[var(--lp-accent)] text-white border-[var(--lp-accent)]'
                  : 'bg-[var(--lp-card)] text-[var(--lp-text)] border-[var(--lp-border)] hover:bg-[var(--lp-surface)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* A. OVERVIEW */}
      {subTab === 'overview' && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Visitors', value: data.overview.totalVisitors.toLocaleString() },
              { label: 'Total Registrations', value: data.overview.totalRegistrations.toLocaleString() },
              { label: 'Total Customers', value: data.overview.totalCustomers.toLocaleString() },
              { label: 'Service Providers', value: data.overview.totalServiceProviders.toLocaleString() },
              { label: 'Total Conversions', value: data.overview.totalConversions.toLocaleString() },
              { label: 'Verified Revenue', value: `₹${data.overview.totalRevenue.toLocaleString()}` },
              { label: 'Website Uptime', value: `${data.overview.websiteUptimePercent}%` },
              { label: 'Critical Errors', value: data.overview.criticalErrorsCount.toLocaleString() },
            ].map((kpi) => (
              <Card key={kpi.label} className="p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lp-muted)]">
                  {kpi.label}
                </p>
                <p className="text-2xl font-bold text-[var(--lp-inverse)]">{kpi.value}</p>
              </Card>
            ))}
          </div>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--lp-inverse)]">External Integration Status</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                { name: 'Google Analytics 4', item: data.integrations.ga4 },
                { name: 'Search Console', item: data.integrations.searchConsole },
                { name: 'Sentry Monitoring', item: data.integrations.sentry },
                { name: 'Uptime Health', item: data.integrations.uptime },
                { name: 'Daily Report Email', item: data.integrations.dailyEmail },
              ].map((entry) => (
                <div
                  key={entry.name}
                  className="p-3 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] flex flex-col gap-1.5"
                >
                  <span className="text-xs font-semibold text-[var(--lp-inverse)]">{entry.name}</span>
                  <div>
                    <StatusPill status={entry.item.status} label={entry.item.label} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* B. TRAFFIC REPORTS */}
      {subTab === 'traffic' && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Unique Visitors', value: data.traffic.uniqueVisitors },
              { label: 'New Visitors', value: data.traffic.newVisitors },
              { label: 'Returning Visitors', value: data.traffic.returningVisitors },
              { label: 'Total Sessions', value: data.traffic.totalSessions },
              { label: 'Avg Engagement', value: `${data.traffic.avgEngagementSeconds}s` },
            ].map((stat) => (
              <Card key={stat.label} className="p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase text-[var(--lp-muted)]">{stat.label}</p>
                <p className="text-xl font-bold text-[var(--lp-inverse)]">{stat.value}</p>
              </Card>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <Card className="p-5 lg:col-span-2 space-y-3">
              <h3 className="text-sm font-bold text-[var(--lp-inverse)]">Daily Page Views &amp; Visitor Trend</h3>
              {data.traffic.trends.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)] py-6 text-center">
                  No traffic recorded for this date range yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {data.traffic.trends.map((t) => (
                    <div key={t.date} className="flex items-center gap-3 text-xs">
                      <span className="w-24 font-mono text-[var(--lp-muted)]">{t.date}</span>
                      <div className="flex-1 h-4 rounded-full bg-[var(--lp-surface)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--lp-accent)] rounded-full"
                          style={{ width: `${Math.max(4, Math.round((t.pageViews / maxTrafficViews) * 100))}%` }}
                        />
                      </div>
                      <span className="w-28 text-right font-semibold text-[var(--lp-inverse)]">
                        {t.pageViews} views ({t.visitors} vis)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--lp-inverse)] mb-2">Traffic Sources</h3>
                <div className="space-y-1.5 text-xs">
                  {Object.entries(data.traffic.sources).map(([src, count]) => (
                    <div key={src} className="flex justify-between">
                      <span className="text-[var(--lp-text)]">{src}</span>
                      <span className="font-bold text-[var(--lp-inverse)]">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-3 border-t border-[var(--lp-border)]">
                <h3 className="text-sm font-bold text-[var(--lp-inverse)] mb-2">Device Breakdown</h3>
                <div className="space-y-1.5 text-xs">
                  {Object.entries(data.traffic.devices).map(([dev, count]) => (
                    <div key={dev} className="flex justify-between">
                      <span className="text-[var(--lp-text)]">{dev}</span>
                      <span className="font-bold text-[var(--lp-inverse)]">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--lp-inverse)]">Most Visited Pages</h3>
            {data.traffic.topPages.length === 0 ? (
              <p className="text-xs text-[var(--lp-muted)]">No page views recorded yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {data.traffic.topPages.map((p) => (
                  <div
                    key={p.path}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--lp-border)]"
                  >
                    <span className="font-mono text-[var(--lp-inverse)] truncate">{p.path}</span>
                    <span className="font-bold text-[var(--lp-accent)] ml-2">{p.views}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* C. REGISTRATION REPORTS */}
      {subTab === 'registrations' && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'New Customers', value: data.registrations.newCustomers },
              { label: 'New Providers', value: data.registrations.newServiceProviders },
              { label: 'Completed', value: data.registrations.completedRegistrations },
              { label: 'Failed Attempts', value: data.registrations.failedRegistrations },
              { label: 'Completion Rate', value: `${data.registrations.completionRatePercent}%` },
            ].map((item) => (
              <Card key={item.label} className="p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase text-[var(--lp-muted)]">{item.label}</p>
                <p className="text-xl font-bold text-[var(--lp-inverse)]">{item.value}</p>
              </Card>
            ))}
          </div>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--lp-inverse)]">Registration Funnel</h3>
            <div className="space-y-2.5">
              {data.registrations.funnel.map((step, i) => {
                const base = Math.max(1, data.registrations.funnel[0]?.count || 1);
                const pct = Math.min(100, Math.round((step.count / base) * 100));
                return (
                  <div key={step.step} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[var(--lp-inverse)]">
                        {i + 1}. {step.step}
                      </span>
                      <span className="font-mono text-[var(--lp-muted)]">
                        {step.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--lp-surface)] overflow-hidden">
                      <div className="h-full bg-[var(--lp-accent)] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* D. CONVERSION REPORTS */}
      {subTab === 'conversions' && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Pricing Page Views', value: data.conversions.pricingViews },
              { label: 'Verified Payments', value: data.conversions.successfulPayments },
              { label: 'Payment Failures', value: data.conversions.failedPayments },
              { label: 'Verified Revenue', value: `₹${data.conversions.revenue.toLocaleString()}` },
              { label: 'Conversion Rate', value: `${data.conversions.conversionRatePercent}%` },
              { label: 'Payment Success Rate', value: `${data.conversions.paymentSuccessRatePercent}%` },
              { label: 'Traffic → Reg', value: `${data.conversions.trafficToRegistrationPercent}%` },
              { label: 'Reg → Purchase', value: `${data.conversions.registrationToPurchasePercent}%` },
            ].map((item) => (
              <Card key={item.label} className="p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase text-[var(--lp-muted)]">{item.label}</p>
                <p className="text-xl font-bold text-[var(--lp-inverse)]">{item.value}</p>
              </Card>
            ))}
          </div>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--lp-inverse)]">Popular Pricing Plans</h3>
            {data.conversions.popularPlans.length === 0 ? (
              <p className="text-xs text-[var(--lp-muted)]">No plan selections recorded in this period.</p>
            ) : (
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                {data.conversions.popularPlans.map((p) => (
                  <div key={p.plan} className="p-3 rounded-xl border border-[var(--lp-border)] flex justify-between">
                    <span className="font-semibold uppercase text-[var(--lp-inverse)]">{p.plan}</span>
                    <span className="font-bold text-[var(--lp-accent)]">{p.selections}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* E. SEO / GOOGLE SEARCH CONSOLE */}
      {subTab === 'seo' && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[var(--lp-inverse)]">Google Search Console &amp; Indexing</h3>
              <p className="text-xs text-[var(--lp-muted)]">{seo?.message || 'Checking connection...'}</p>
            </div>
            <div className="flex items-center gap-2">
              {seo && <StatusPill status={seo.status} label={seo.status.replace(/_/g, ' ')} />}
              <Button variant="outline" onClick={() => void loadSeo()} icon={<RefreshCw className="w-3.5 h-3.5" />}>
                Sync
              </Button>
            </div>
          </div>

          {seo && (
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-[var(--lp-border)] flex justify-between">
                <span>robots.txt Status</span>
                <span className="font-bold">{seo.robotsStatus}</span>
              </div>
              <div className="p-3 rounded-xl border border-[var(--lp-border)] flex justify-between">
                <span>sitemap.xml Status</span>
                <span className="font-bold">{seo.sitemapStatus}</span>
              </div>
            </div>
          )}

          {seo?.status === 'CONNECTED' && seo.metrics ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Clicks</p><p className="text-xl font-bold">{seo.metrics.clicks}</p></Card>
                <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Impressions</p><p className="text-xl font-bold">{seo.metrics.impressions}</p></Card>
                <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Avg CTR</p><p className="text-xl font-bold">{seo.metrics.ctrPercent}%</p></Card>
                <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Avg Position</p><p className="text-xl font-bold">{seo.metrics.avgPosition}</p></Card>
              </div>
              {seo.queries.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-[var(--lp-muted)] mb-2">Top Search Queries</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead><tr className="text-left"><th className="p-2">Query</th><th className="p-2">Clicks</th><th className="p-2">Impressions</th><th className="p-2">CTR</th><th className="p-2">Position</th></tr></thead>
                      <tbody>
                        {seo.queries.map((q) => (
                          <tr key={q.query} className="border-t border-[var(--lp-border)]">
                            <td className="p-2 font-medium">{q.query}</td>
                            <td className="p-2">{q.clicks}</td>
                            <td className="p-2">{q.impressions}</td>
                            <td className="p-2">{q.ctrPercent}%</td>
                            <td className="p-2">{q.position}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] text-xs space-y-2">
              <p className="font-bold text-[var(--lp-inverse)]">Configuration Guide</p>
              <ol className="list-decimal pl-5 space-y-1 text-[var(--lp-text)]">
                <li>Verify domain ownership in Google Search Console (`https://www.mylegalteam.cv/`).</li>
                <li>Submit `/sitemap.xml` inside Search Console Sitemaps.</li>
                <li>Enable the Search Console API in Google Cloud Console and configure OAuth2 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and `GOOGLE_SEARCH_CONSOLE_SITE_URL` in server environment variables.</li>
              </ol>
            </div>
          )}
        </Card>
      )}

      {/* F. SYSTEM MONITORING */}
      {subTab === 'monitoring' && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">API Health</p><p className="text-xl font-bold capitalize">{data.monitoring.apiHealth}</p></Card>
            <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Website Uptime</p><p className="text-xl font-bold">{data.monitoring.uptimePercent}%</p></Card>
            <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Avg Response</p><p className="text-xl font-bold">{data.monitoring.avgResponseMs} ms</p></Card>
            <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Frontend Errors</p><p className="text-xl font-bold">{data.monitoring.frontendErrorsCount}</p></Card>
            <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Backend Errors</p><p className="text-xl font-bold">{data.monitoring.backendErrorsCount}</p></Card>
          </div>

          <Card className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--lp-inverse)]">Recent Incidents &amp; Stack Traces</h3>
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'FRONTEND', 'BACKEND', 'CRITICAL', 'UNRESOLVED', 'RESOLVED'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setIncidentFilter(f)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                      incidentFilter === f
                        ? 'bg-[#151515] text-white border-[#151515]'
                        : 'bg-[var(--lp-surface)] text-[var(--lp-inverse)] border-[var(--lp-border)]'
                    }`}
                  >
                    {f === 'ALL' ? 'All Errors' : f.charAt(0) + f.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
            {(() => {
              const filteredIncidents = data.monitoring.recentIncidents.filter((inc) => {
                if (incidentFilter === 'FRONTEND') return inc.source === 'FRONTEND';
                if (incidentFilter === 'BACKEND') return inc.source === 'BACKEND';
                if (incidentFilter === 'CRITICAL') return inc.severity === 'CRITICAL';
                if (incidentFilter === 'UNRESOLVED') return (inc.resolutionStatus ?? 'UNRESOLVED') !== 'RESOLVED';
                if (incidentFilter === 'RESOLVED') return inc.resolutionStatus === 'RESOLVED';
                return true;
              });
              if (filteredIncidents.length === 0) {
                return <p className="text-xs text-[var(--lp-muted)]">No incidents match this filter.</p>;
              }
              return (
                <div className="space-y-2">
                  {filteredIncidents.map((inc) => {
                    const isResolved = inc.resolutionStatus === 'RESOLVED';
                    return (
                      <div key={inc._id} className="p-3 rounded-xl border border-[var(--lp-border)] text-xs space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-[var(--lp-accent)]" />
                            <span className="font-bold">{inc.source}</span>
                            <StatusBadge tone={inc.severity === 'CRITICAL' ? 'highlight' : 'neutral'}>
                              {inc.severity}
                            </StatusBadge>
                            <StatusBadge tone={isResolved ? 'accent' : 'neutral'}>
                              {isResolved ? 'RESOLVED' : 'UNRESOLVED'}
                            </StatusBadge>
                            {(inc.occurrenceCount ?? 1) > 1 && (
                              <span className="px-2 py-0.5 rounded-full bg-[var(--lp-surface)] text-[10px] font-mono">
                                x{inc.occurrenceCount}
                              </span>
                            )}
                            {inc.path && <span className="font-mono text-[var(--lp-muted)]">{inc.path}</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[var(--lp-muted)]">
                              {new Date(inc.lastOccurredAt || inc.createdAt).toLocaleString()}
                            </span>
                            <Button
                              variant="compact"
                              onClick={async () => {
                                await apiClient(`/platform-analytics/admin/incidents/${inc._id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({
                                    resolutionStatus: isResolved ? 'UNRESOLVED' : 'RESOLVED',
                                  }),
                                });
                                await loadOverview();
                              }}
                            >
                              {isResolved ? 'Reopen' : 'Mark Resolved'}
                            </Button>
                          </div>
                        </div>
                        <p className="text-[var(--lp-inverse)] font-medium">{inc.message}</p>
                        {inc.requestId && (
                          <p className="text-[10px] font-mono text-[var(--lp-muted)]">Request ID: {inc.requestId}</p>
                        )}
                        {inc.stack && (
                          <div>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedStackId((prev) => (prev === inc._id ? null : inc._id))
                              }
                              className="text-[11px] font-semibold text-[var(--lp-accent)] hover:underline"
                            >
                              {expandedStackId === inc._id ? 'Hide Stack Trace' : 'View Stack Trace'}
                            </button>
                            {expandedStackId === inc._id && (
                              <pre className="mt-2 p-2.5 rounded bg-[var(--lp-surface)] overflow-x-auto text-[11px] font-mono">
                                {inc.stack}
                              </pre>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </Card>
        </div>
      )}

      {/* G. DAILY ACQUISITION REPORTS */}
      {subTab === 'daily' && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--lp-inverse)]">
                Daily User Acquisition Reports (Asia/Kolkata)
              </h3>
              <p className="text-xs text-[var(--lp-muted)]">
                One immutable snapshot per day. Safe against duplicate generation.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                onClick={handleGenerateDailyReport}
                loading={generatingReport}
                icon={<FileText className="w-3.5 h-3.5" />}
              >
                Generate Yesterday&apos;s Report
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                Print / Save PDF
              </Button>
            </div>
          </div>

          {dailyReports.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)] py-6 text-center">
              No daily reports generated yet. Click &quot;Generate Yesterday&apos;s Report&quot; to create your first snapshot.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left">
                    <th className="p-2.5">Date (IST)</th>
                    <th className="p-2.5">Visitors (New/Ret)</th>
                    <th className="p-2.5">Cust / Prov Reg</th>
                    <th className="p-2.5">Conversions</th>
                    <th className="p-2.5">Revenue</th>
                    <th className="p-2.5">Uptime</th>
                    <th className="p-2.5">Errors</th>
                    <th className="p-2.5">Export</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyReports.map((rep) => (
                    <tr key={rep._id} className="border-t border-[var(--lp-border)]">
                      <td className="p-2.5 font-mono font-bold">{rep.reportDate}</td>
                      <td className="p-2.5">
                        {rep.totalVisitors} ({rep.newVisitors}/{rep.returningVisitors})
                      </td>
                      <td className="p-2.5">
                        {rep.newCustomerRegistrations} / {rep.newProviderRegistrations}
                      </td>
                      <td className="p-2.5">
                        {rep.totalConversions} ({rep.successfulPayments} paid)
                      </td>
                      <td className="p-2.5 font-semibold">₹{rep.revenue.toLocaleString()}</td>
                      <td className="p-2.5">{rep.uptimePercent}%</td>
                      <td className="p-2.5">{rep.importantErrors}</td>
                      <td className="p-2.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadCsv(rep.reportDate)}
                          className="inline-flex items-center gap-1 text-[var(--lp-accent)] font-semibold hover:underline"
                        >
                          <Download className="w-3 h-3" /> CSV
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* H. CUSTOMER FEEDBACK MANAGEMENT */}
      {subTab === 'feedback' && (
        <div className="space-y-4">
          {feedback && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Total Feedback</p><p className="text-xl font-bold">{feedback.summary.total}</p></Card>
              <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Average Rating</p><p className="text-xl font-bold inline-flex items-center gap-1">{feedback.summary.avgRating} <Star className="w-4 h-4 fill-[#438E91] text-[#438E91]" /></p></Card>
              <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Pending</p><p className="text-xl font-bold">{feedback.summary.pending}</p></Card>
              <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Reviewed</p><p className="text-xl font-bold">{feedback.summary.reviewed}</p></Card>
              <Card className="p-4"><p className="text-xs text-[var(--lp-muted)]">Resolved</p><p className="text-xl font-bold">{feedback.summary.resolved}</p></Card>
            </div>
          )}

          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]" />
                <input
                  type="text"
                  value={fbSearch}
                  onChange={(e) => setFbSearch(e.target.value)}
                  placeholder="Search comments..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-[var(--lp-border)] rounded-lg"
                />
              </div>
              <select
                value={fbCategory}
                onChange={(e) => setFbCategory(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[var(--lp-border)] rounded-lg"
              >
                <option value="">All Categories</option>
                <option value="PLATFORM">Platform</option>
                <option value="SERVICE_DISCOVERY">Service Discovery</option>
                <option value="PROVIDER_EXPERIENCE">Provider Experience</option>
                <option value="BOOKING_BILLING">Booking &amp; Billing</option>
                <option value="SUPPORT">Support</option>
                <option value="OTHER">Other</option>
              </select>
              <select
                value={fbStatus}
                onChange={(e) => setFbStatus(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[var(--lp-border)] rounded-lg"
              >
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="REVIEWED">Reviewed</option>
                <option value="RESOLVED">Resolved</option>
              </select>
              <Button variant="outline" onClick={() => void loadFeedback()}>
                Filter
              </Button>
            </div>

            {!feedback || feedback.items.length === 0 ? (
              <p className="text-xs text-[var(--lp-muted)] py-6 text-center">No feedback entries match these filters.</p>
            ) : (
              <div className="space-y-2.5">
                {feedback.items.map((item) => (
                  <div key={item._id} className="p-4 rounded-xl border border-[var(--lp-border)] space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--lp-inverse)]">{item.authorLabel}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[var(--lp-surface)] font-semibold">
                          {item.category}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-bold text-[#438E91]">
                          {item.rating}/5 <Star className="w-3 h-3 fill-[#438E91]" />
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge tone={item.status === 'RESOLVED' ? 'accent' : 'neutral'}>
                          {item.status}
                        </StatusBadge>
                        {item.status !== 'REVIEWED' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateFeedbackStatus(item._id, 'REVIEWED')}
                            className="text-[11px] font-semibold text-[var(--lp-accent)] hover:underline"
                          >
                            Mark Reviewed
                          </button>
                        )}
                        {item.status !== 'RESOLVED' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateFeedbackStatus(item._id, 'RESOLVED')}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Resolve
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[var(--lp-text)] leading-relaxed">{item.comments}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
