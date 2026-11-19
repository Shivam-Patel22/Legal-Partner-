'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '@/lib/api';
import {
  Layers,
  AlertTriangle,
  ShieldCheck,
  Clock,
  PlusCircle,
  RefreshCw,
  Info,
  Building2,
  Users,
} from 'lucide-react';

interface BenchMap {
  _id: string;
  firmId: string;
  practiceArea: string;
  seniorPartnersCount: number;
  counselAssociatesCount: number;
  partnerRetirementHorizonYears: number;
  singlePartnerRisk: boolean;
  successionUrgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  successionRuleText: string;
  benchDepthRatio: number;
  notes?: string;
  createdAt: string;
}

export function BenchDepthView() {
  const [maps, setMaps] = useState<BenchMap[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form state
  const [firmId, setFirmId] = useState('');
  const [practiceArea, setPracticeArea] = useState('Banking & Finance');
  const [seniorPartners, setSeniorPartners] = useState(1);
  const [associates, setAssociates] = useState(3);
  const [horizonYears, setHorizonYears] = useState(2);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<BenchMap[]>('/bench-maps');
      if (res.success && res.data) {
        setMaps(res.data);
      }
    } catch {
      // Continue
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firmId || !practiceArea) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post<{ data: BenchMap }>('/bench-maps', {
        firmId,
        practiceArea,
        seniorPartnersCount: Number(seniorPartners),
        counselAssociatesCount: Number(associates),
        partnerRetirementHorizonYears: Number(horizonYears),
        notes,
      });

      if (res.success) {
        setShowAddModal(false);
        setFirmId('');
        setNotes('');
        await fetchData();
      }
    } catch {
      // Continue
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#14213D]">Succession &amp; Bench-Depth Mapping</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Institutional Continuity
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Practice group bench depth ratios, single-partner coverage risk flags, and objective retirement succession horizons.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14213D] text-white text-sm font-medium hover:bg-[#1f3158] transition shadow-sm"
          >
            <PlusCircle className="w-4 h-4 text-[#FF6B5B]" />
            Record Assessment
          </button>
        </div>
      </div>

      {/* Succession Rule Banner */}
      <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/60 text-indigo-950 flex items-start gap-3 text-sm">
        <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-indigo-950">Deterministic Single-Partner Risk Rule</p>
          <p className="mt-0.5 text-xs text-indigo-800 leading-relaxed">
            Single-partner risk is automatically flagged when senior partner count is &le; 1, or when partner retirement horizon is &le; 2 years without dedicated partner-track coverage.
          </p>
        </div>
      </div>

      {/* Bench Maps Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {maps.length === 0 ? (
          <div className="col-span-full p-12 text-center bg-white border border-slate-200 rounded-xl text-slate-400 text-sm">
            No practice group bench depth assessments recorded yet.
          </div>
        ) : (
          maps.map((map) => (
            <motion.div
              key={map._id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-5 rounded-xl border bg-white shadow-sm space-y-4 ${
                map.singlePartnerRisk ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                    Firm #{map.firmId.slice(-6)}
                  </span>
                  <h3 className="font-bold text-base text-[#14213D] mt-0.5">{map.practiceArea}</h3>
                </div>

                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                    map.successionUrgency === 'CRITICAL'
                      ? 'bg-rose-100 text-rose-800'
                      : map.successionUrgency === 'HIGH'
                      ? 'bg-amber-100 text-amber-800'
                      : map.successionUrgency === 'MEDIUM'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {map.successionUrgency} URGENCY
                </span>
              </div>

              {/* Single Partner Risk Alert */}
              {map.singlePartnerRisk && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Single-Partner Coverage Vulnerability</span>
                </div>
              )}

              {/* Roster & Metrics */}
              <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-slate-100">
                <div className="p-2 rounded-lg bg-slate-50">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Partners</span>
                  <div className="text-lg font-black text-[#14213D]">{map.seniorPartnersCount}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Associates</span>
                  <div className="text-lg font-black text-[#14213D]">{map.counselAssociatesCount}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Retirement</span>
                  <div className="text-lg font-black text-[#14213D]">{map.partnerRetirementHorizonYears}y</div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                <span>Bench Ratio:</span>
                <span className="font-semibold text-slate-800">{map.benchDepthRatio} associates/partner</span>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Record Assessment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#14213D]">Record Practice Succession Assessment</h3>
            <form onSubmit={handleSaveAssessment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Law Firm ID / Ref
                </label>
                <input
                  type="text"
                  required
                  value={firmId}
                  onChange={(e) => setFirmId(e.target.value)}
                  placeholder="e.g. 6afe..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Practice Area</label>
                <input
                  type="text"
                  required
                  value={practiceArea}
                  onChange={(e) => setPracticeArea(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Senior Partners
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={seniorPartners}
                    onChange={(e) => setSeniorPartners(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Counsel &amp; Associates
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={associates}
                    onChange={(e) => setAssociates(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Retirement Horizon (Years)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={horizonYears}
                  onChange={(e) => setHorizonYears(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Lead partner planning transition within 24 months."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#14213D] text-white text-xs font-semibold hover:bg-[#1f3158] transition"
                >
                  {submitting ? 'Saving...' : 'Save Assessment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
