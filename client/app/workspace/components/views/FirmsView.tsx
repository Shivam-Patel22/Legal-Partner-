'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Building2, Search, Plus, Filter, AlertCircle, RefreshCw } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { RegisterFirmModal, FirmData } from '../modals/RegisterFirmModal';

interface FirmsViewProps {
  onNavigateView: (view: string) => void;
  userRole?: string;
}

export function FirmsView({ onNavigateView, userRole }: FirmsViewProps) {
  const [firms, setFirms] = useState<FirmData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const canRegister = [
    'PLATFORM_ADMIN',
    'SUPER_ADMIN',
    'RECRUITER',
    'SENIOR_CONSULTANT',
    'ACCOUNT_MANAGER',
  ].includes(userRole || '');

  const fetchFirms = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get<FirmData[]>('/firms');
      if (res.data) {
        setFirms(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load law firms.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFirms();
  }, [fetchFirms]);

  const handleFirmCreated = (newFirm: FirmData) => {
    setFirms((prev) => [newFirm, ...prev]);
  };

  const filteredFirms = useMemo(() => {
    return firms.filter((firm) => {
      const matchesSearch =
        searchQuery === '' ||
        firm.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        firm.headquarters.toLowerCase().includes(searchQuery.toLowerCase()) ||
        firm.practiceStrengths.some((p) => p.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesTier = selectedTier === 'ALL' || firm.tier === selectedTier;

      return matchesSearch && matchesTier;
    });
  }, [firms, searchQuery, selectedTier]);

  const tiers = useMemo(() => {
    const set = new Set<string>();
    firms.forEach((f) => set.add(f.tier));
    return Array.from(set);
  }, [firms]);

  return (
    <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#14213D]">Enrolled Law Firms</h2>
          <p className="text-xs text-[#64748B]">
            AmLaw 50, Magic Circle, and elite national retaining agreements.
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={fetchFirms}
            className="p-2 rounded border border-[#E2E8F0] text-[#64748B] hover:text-[#14213D] transition hover:bg-[#F8FAFC]"
            title="Refresh list"
            aria-label="Refresh law firms"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {canRegister && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-[#14213D] text-white rounded text-xs font-semibold hover:bg-[#000A24] transition flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Law Firm</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-3.5 rounded-lg border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by firm name, location, or practice..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs text-[#14213D] placeholder-[#94A3B8] bg-[#F8FAFC] border border-[#E2E8F0] rounded focus:outline-none focus:border-[#14213D]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-3.5 h-3.5 text-[#64748B]" />
          <span className="text-xs text-[#64748B] font-mono">Tier:</span>
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="text-xs text-[#14213D] bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2.5 py-1.5 focus:outline-none focus:border-[#14213D]"
          >
            <option value="ALL">All Tiers ({firms.length})</option>
            {tiers.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchFirms}
            className="font-semibold underline hover:text-red-900 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && firms.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4 animate-pulse"
            >
              <div className="h-4 bg-slate-200 rounded w-1/4"></div>
              <div className="h-6 bg-slate-200 rounded w-3/4"></div>
              <div className="h-4 bg-slate-200 rounded w-1/2"></div>
              <div className="h-16 bg-slate-100 rounded"></div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredFirms.length === 0 && (
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-12 text-center shadow-sm space-y-3">
          <Building2 className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h3 className="font-serif text-lg font-bold text-[#14213D]">No Law Firms Found</h3>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            {searchQuery || selectedTier !== 'ALL'
              ? 'No enrolled firms match your search criteria. Clear the filters to see all firms.'
              : 'No law firms are currently registered in the platform database.'}
          </p>
          {canRegister && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-2 px-4 py-2 bg-[#14213D] text-white rounded text-xs font-semibold hover:bg-[#000A24] transition inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register First Law Firm</span>
            </button>
          )}
        </div>
      )}

      {/* Firm Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredFirms.map((firm) => (
          <div
            key={firm.id}
            className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm space-y-4 flex flex-col justify-between hover:border-[#14213D]/40 transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#14213D] text-white">
                    {firm.tier}
                  </span>
                  <h3 className="text-base font-bold text-[#14213D] mt-2">{firm.name}</h3>
                  <div className="text-xs text-[#64748B]">{firm.headquarters}</div>
                </div>
                <span className="text-xs font-mono font-bold text-[#FF6B5B]">
                  {firm.activeMandatesCount} Mandates
                </span>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] space-y-2 text-xs mt-3">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Partnership Size:</span>
                  <span className="font-semibold text-[#14213D]">
                    {firm.partnerCount ? `${firm.partnerCount} Equity & Salaried` : 'Confidential'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Comp Model:</span>
                  <span className="font-semibold text-[#14213D] text-right">
                    {firm.partnerCompensationModel.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <div className="text-[10px] uppercase font-bold text-[#94A3B8] mb-1.5">
                  Key Practice Strengths
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {firm.practiceStrengths.map((prac, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] bg-[#F1F5F9] border border-[#E2E8F0] text-[#14213D] font-medium"
                    >
                      {prac}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0]">
              <button
                onClick={() => onNavigateView('mandates')}
                className="w-full py-2 rounded border border-[#E2E8F0] hover:border-[#14213D] text-xs font-semibold text-[#14213D] hover:bg-[#F8FAFC] transition text-center"
              >
                View Active Firm Mandates
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      <RegisterFirmModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleFirmCreated}
      />
    </div>
  );
}
