'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '@/lib/api';
import {
  Eye,
  ShieldCheck,
  Trash2,
  FileText,
  Clock,
  CheckCircle2,
  RefreshCw,
  Info,
  Building2,
  Briefcase,
} from 'lucide-react';

interface AccessEvent {
  id: string;
  viewerRole: string;
  viewerFirmTier: string;
  practiceAreaViewed: string;
  context: string;
  viewedAt: string;
}

interface AccessHistoryData {
  candidateId: string;
  totalViews: number;
  events: AccessEvent[];
}

interface FitReport {
  candidateRef: string;
  seniorityLevel: string;
  primaryPracticeArea: string;
  marketPosition: string;
  objectiveStrengths: string[];
  lateralMobilityFactors: Array<{
    factor: string;
    status: string;
    observation: string;
  }>;
  governanceDisclaimer: string;
}

export function CandidatePortalExtraView() {
  const [accessHistory, setAccessHistory] = useState<AccessHistoryData | null>(null);
  const [fitReport, setFitReport] = useState<FitReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [showErasureConfirm, setShowErasureConfirm] = useState(false);
  const [erasureSubmitting, setErasureSubmitting] = useState(false);
  const [erasureDone, setErasureDone] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [historyRes, fitRes] = await Promise.all([
        apiClient.get<AccessHistoryData>('/candidate/access-history'),
        apiClient.get<FitReport>('/candidate/private-fit-report'),
      ]);

      if (historyRes.success && historyRes.data) setAccessHistory(historyRes.data);
      if (fitRes.success && fitRes.data) setFitReport(fitRes.data);
    } catch {
      // Continue
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRequestErasure = async () => {
    setErasureSubmitting(true);
    try {
      const res = await apiClient.post<Record<string, unknown>>('/candidate/request-erasure', {});
      if (res.success) {
        setErasureDone(true);
        setShowErasureConfirm(false);
        await fetchData();
      }
    } catch {
      // Continue
    } finally {
      setErasureSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#14213D]">Candidate Confidential Dossier</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              Strict Candidate Sovereignty
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Confidential access audit log, objective market fit summary, and DPDP Right to Erasure control.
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
            onClick={() => setShowErasureConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 bg-rose-50 text-rose-700 text-sm font-medium hover:bg-rose-100 transition shadow-xs"
          >
            <Trash2 className="w-4 h-4" />
            Request Erasure &amp; Withdrawal
          </button>
        </div>
      </div>

      {erasureDone && (
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 flex items-center gap-3 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-semibold">Right to Erasure Fulfilled</p>
            <p className="text-xs text-emerald-700">
              Your personal data has been permanently anonymised. Cryptographic audit proof has been recorded.
            </p>
          </div>
        </div>
      )}

      {/* Grid: Access History & Private Fit Report */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Who Viewed My Profile */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-indigo-500" />
              <h2 className="text-base font-bold text-[#14213D]">Who Viewed My Profile</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {accessHistory?.totalViews || 0} Total Confidential Views
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              In accordance with legal lateral ethics, firm identities remain anonymised to category and tier to protect sensitive lateral conversations.
            </p>

            {accessHistory && accessHistory.events.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {accessHistory.events.map((e) => (
                  <div key={e.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-400" />
                        <span className="font-semibold text-slate-900">{e.viewerFirmTier}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                        <span>Practice: {e.practiceAreaViewed}</span>
                        <span>•</span>
                        <span>Role: {e.viewerRole}</span>
                      </div>
                    </div>

                    <div className="text-right text-[11px] text-slate-400 shrink-0">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(e.viewedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                No recent profile views logged.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Private Objective Fit Report */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#FF6B5B]" />
              <h2 className="text-base font-bold text-[#14213D]">Objective Market Fit Report</h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Non-Automated
            </span>
          </div>

          {fitReport ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4"
            >
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Practice Alignment
                </span>
                <h3 className="text-base font-bold text-[#14213D] mt-0.5">
                  {fitReport.primaryPracticeArea} — {fitReport.seniorityLevel}
                </h3>
              </div>

              {/* Objective Strengths */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Verified Factual Attributes
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {fitReport.objectiveStrengths.map((str, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      {str}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Lateral Mobility Factors */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Lateral Market Mobility Factors
                </h4>
                <div className="space-y-2">
                  {fitReport.lateralMobilityFactors.map((fac, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span>{fac.factor}</span>
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                          {fac.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{fac.observation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Disclaimer */}
              <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-400">
                <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <p>{fitReport.governanceDisclaimer}</p>
              </div>
            </motion.div>
          ) : (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-xl text-slate-400 text-xs">
              Fit report loading...
            </div>
          )}
        </div>
      </div>

      {/* Erasure Confirmation Modal */}
      {showErasureConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <ShieldCheck className="w-6 h-6 text-rose-600" />
              <h3 className="text-lg font-bold text-slate-900">Exercise Right to Erasure</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Under the Digital Personal Data Protection Act, this will irrevocably anonymise all your personal contact information, CV records, and withdraw active representation consents.
            </p>
            <div className="flex items-center justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setShowErasureConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={erasureSubmitting}
                onClick={handleRequestErasure}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition"
              >
                {erasureSubmitting ? 'Processing...' : 'Confirm Permanent Erasure'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
