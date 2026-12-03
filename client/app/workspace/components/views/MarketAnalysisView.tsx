'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Users,
  Building2,
  RefreshCw,
  AlertCircle,
  Briefcase,
  ShieldCheck,
} from 'lucide-react';
import { apiClient } from '@/lib/api';

export interface MarketAnalyticsData {
  summary: {
    avgTimeToHireDays: number;
    retentionRate365: number;
    totalActiveMandates: number;
    totalCandidates: number;
    totalFirms: number;
    totalPlacements: number;
  };
  demandByPractice: Array<{
    practice: string;
    totalMandates: number;
    activeMandates: number;
  }>;
  talentSupply: Array<{
    practice: string;
    seniority: string;
    count: number | string;
  }>;
  firmLandscape: Array<{
    tier: string;
    firmCount: number;
    avgPartnershipSize: number;
    sharePercentage: number;
  }>;
  pipelineHealth: {
    activeSourcing: number;
    candidateReview: number;
    formalInterviews: number;
    offerStage: number;
    placed: number;
  };
  marketTrends: Array<{
    period: string;
    mandatesOpened: number;
  }>;
}

interface MarketAnalysisViewProps {
  onNavigateView: (view: string) => void;
  userRole?: string;
}

export function MarketAnalysisView({ onNavigateView, userRole }: MarketAnalysisViewProps) {
  const [data, setData] = useState<MarketAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    'DEMAND' | 'SUPPLY' | 'FIRMS' | 'PIPELINE' | 'TRENDS'
  >('DEMAND');
  const [exporting, setExporting] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get<MarketAnalyticsData>('/analytics/market');
      if (res.data) {
        setData(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load market intelligence data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('lp_token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/v1/analytics/market/export', {
        headers,
      });

      if (!res.ok) throw new Error('Failed to generate CSV export');

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `market-intelligence-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#14213D]">
            Lateral Placement Market Intelligence
          </h2>
          <p className="text-xs text-[#64748B]">
            Real-time aggregate analytics across UK and US partner recruitment benchmarks.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={fetchAnalytics}
            className="h-9 w-9 inline-flex items-center justify-center rounded border border-[#E2E8F0] text-[#64748B] hover:text-[#14213D] transition hover:bg-[#F8FAFC] shrink-0 cursor-pointer"
            title="Refresh analytics"
            aria-label="Refresh analytics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="h-9 px-4 bg-[#14213D] text-white rounded text-xs font-semibold hover:bg-[#000A24] transition inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{exporting ? 'Exporting...' : 'Export Report (CSV)'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={fetchAnalytics} className="font-semibold underline hover:text-red-900 shrink-0 whitespace-nowrap cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider font-mono">
              Average Time to Hire
            </span>
            <div className="font-mono text-3xl font-bold text-[#14213D]">
              {data.summary.avgTimeToHireDays} Days
            </div>
            <div className="text-[11px] text-[#64748B]">Mandate opening to executed bilateral offer</div>
          </div>

          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider font-mono">
              365-Day Retention Rate
            </span>
            <div className="font-mono text-3xl font-bold text-emerald-700">
              {data.summary.retentionRate365}%
            </div>
            <div className="text-[11px] text-[#64748B]">Partner integrations reaching year one milestone</div>
          </div>

          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider font-mono">
              Active Retained Mandates
            </span>
            <div className="font-mono text-3xl font-bold text-[#FF6B5B]">
              {data.summary.totalActiveMandates}
            </div>
            <div className="text-[11px] text-[#64748B]">Across enrolled AmLaw &amp; Magic Circle firms</div>
          </div>

          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider font-mono">
              Verified Candidate Pool
            </span>
            <div className="font-mono text-3xl font-bold text-[#14213D]">
              {data.summary.totalCandidates}
            </div>
            <div className="text-[11px] text-[#64748B]">Anonymised partner profiles under active consent</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center border-b border-[#E2E8F0] gap-4 text-xs font-semibold overflow-x-auto">
        {(
          [
            ['DEMAND', 'Demand by Practice Area'],
            ['SUPPLY', 'Talent Supply (Confidential)'],
            ['FIRMS', 'Firm Tier Landscape'],
            ['PIPELINE', 'Pipeline Health'],
            ['TRENDS', 'Market Trends'],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            type="button"
            key={tabKey}
            onClick={() => setActiveTab(tabKey)}
            className={`pb-2.5 pt-1 inline-flex items-center shrink-0 transition border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === tabKey
                ? 'border-[#14213D] text-[#14213D]'
                : 'border-transparent text-[#64748B] hover:text-[#14213D]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-8 space-y-4 animate-pulse">
          <div className="h-5 bg-slate-200 rounded w-1/3"></div>
          <div className="h-24 bg-slate-100 rounded"></div>
          <div className="h-24 bg-slate-100 rounded"></div>
        </div>
      )}

      {/* Tab Panels */}
      {data && (
        <div className="space-y-6">
          {/* TAB 1: DEMAND OVERVIEW */}
          {activeTab === 'DEMAND' && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#14213D]">
                    Mandate Demand Distribution by Practice Area
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Active vs total search mandates retained by institutional law firms
                  </p>
                </div>
              </div>

              {data.demandByPractice.length === 0 ? (
                <p className="text-xs text-[#64748B] py-8 text-center">No mandate data available.</p>
              ) : (
                <div className="space-y-3.5 pt-2">
                  {data.demandByPractice.map((item, idx) => {
                    const maxVal = Math.max(...data.demandByPractice.map((p) => p.totalMandates), 1);
                    const pct = Math.round((item.totalMandates / maxVal) * 100);

                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-[#14213D]">{item.practice}</span>
                          <span className="font-mono text-[#64748B]">
                            <span className="text-[#14213D] font-bold">{item.activeMandates} active</span> / {item.totalMandates} total
                          </span>
                        </div>
                        <div className="w-full h-3 bg-[#F1F5F9] rounded-full overflow-hidden flex">
                          <div
                            style={{ width: `${pct}%` }}
                            className="bg-[#14213D] rounded-full h-full transition-all duration-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: TALENT SUPPLY */}
          {activeTab === 'SUPPLY' && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#14213D]">
                    Lateral Candidate Supply Pool
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Macro distribution of verified partner profiles (Blind anonymisation protocol)
                  </p>
                </div>
                <span className="text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Privacy Suppression &lt;3 Enforced</span>
                </span>
              </div>

              {data.talentSupply.length === 0 ? (
                <p className="text-xs text-[#64748B] py-8 text-center">No talent supply records found.</p>
              ) : (
                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                        <th className="pb-2.5 font-semibold">Practice Area</th>
                        <th className="pb-2.5 font-semibold">Seniority Tier</th>
                        <th className="pb-2.5 font-semibold text-right">Candidate Density</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {data.talentSupply.map((row, idx) => (
                        <tr key={idx} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 font-semibold text-[#14213D]">{row.practice}</td>
                          <td className="py-2.5 text-[#64748B] font-mono text-[11px]">
                            {row.seniority.replace(/_/g, ' ')}
                          </td>
                          <td className="py-2.5 text-right font-mono font-bold text-[#14213D]">
                            {row.count === '<3' ? (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                                &lt;3 (Suppressed)
                              </span>
                            ) : (
                              `${row.count} candidates`
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FIRM LANDSCAPE */}
          {activeTab === 'FIRMS' && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#14213D]">
                  Retaining Law Firm Tier Distribution
                </h3>
                <p className="text-xs text-[#64748B]">
                  Breakdown of participating institutions and partnership sizing
                </p>
              </div>

              {data.firmLandscape.length === 0 ? (
                <p className="text-xs text-[#64748B] py-8 text-center">No firm data available.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  {data.firmLandscape.map((f, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-2 flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-sm text-[#14213D]">{f.tier}</span>
                        <span className="font-mono text-xs font-bold text-[#FF6B5B]">
                          {f.sharePercentage}% Share
                        </span>
                      </div>
                      <div className="space-y-1 text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
                        <div className="flex justify-between">
                          <span>Enrolled Firms:</span>
                          <span className="font-semibold text-[#14213D]">{f.firmCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Avg Partnership Size:</span>
                          <span className="font-semibold text-[#14213D]">
                            {f.avgPartnershipSize ? `${f.avgPartnershipSize} Partners` : 'Confidential'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PIPELINE HEALTH */}
          {activeTab === 'PIPELINE' && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#14213D]">
                  Platform Lateral Pipeline Funnel
                </h3>
                <p className="text-xs text-[#64748B]">
                  Conversion stages across active mandates from initial target outreach to bilateral placement
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
                {[
                  { label: 'Active Sourcing', count: data.pipelineHealth.activeSourcing, color: '#14213D' },
                  { label: 'Candidate Review', count: data.pipelineHealth.candidateReview, color: '#334155' },
                  { label: 'Formal Interviews', count: data.pipelineHealth.formalInterviews, color: '#475569' },
                  { label: 'Offer Stage', count: data.pipelineHealth.offerStage, color: '#FF6B5B' },
                  { label: 'Placed Partners', count: data.pipelineHealth.placed, color: '#059669' },
                ].map((stage, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg border border-[#E2E8F0] bg-white text-center space-y-1 shadow-sm"
                  >
                    <div className="text-[11px] font-mono uppercase font-semibold text-[#64748B]">
                      {stage.label}
                    </div>
                    <div
                      className="font-mono text-2xl font-bold"
                      style={{ color: stage.color }}
                    >
                      {stage.count}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: TRENDS */}
          {activeTab === 'TRENDS' && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#14213D]">
                  Lateral Mandate Volume Trajectory
                </h3>
                <p className="text-xs text-[#64748B]">
                  New search engagements initiated over historical calendar periods
                </p>
              </div>

              {data.marketTrends.length === 0 ? (
                <p className="text-xs text-[#64748B] py-8 text-center">No historical trend data yet.</p>
              ) : (
                <div className="space-y-3 pt-2">
                  {data.marketTrends.map((t, idx) => {
                    const maxCount = Math.max(...data.marketTrends.map((x) => x.mandatesOpened), 1);
                    const widthPct = Math.round((t.mandatesOpened / maxCount) * 100);

                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-[#14213D]">{t.period}</span>
                          <span className="font-mono font-bold text-[#14213D]">
                            {t.mandatesOpened} Mandates
                          </span>
                        </div>
                        <div className="w-full h-3 bg-[#F1F5F9] rounded-full overflow-hidden flex">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="bg-[#FF6B5B] rounded-full h-full transition-all duration-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
