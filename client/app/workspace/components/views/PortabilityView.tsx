'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api';

interface Dimension {
  dimension: string;
  score: number;
  evidence: 'VERIFIED' | 'FIRM_REPORTED' | 'CANDIDATE_REPORTED' | 'ESTIMATED' | 'UNVERIFIED';
  notes: string;
}

interface PortabilityAssessment {
  id?: string;
  candidateRef: string;
  practiceArea: string;
  seniority: string;
  baseBookLow: number;
  baseBookHigh: number;
  projectedBook: number;
  evidenceConfidenceIndex: number;
  verifiedDimensionCount: number;
  dimensions: Dimension[];
  integrityFlags: string[];
  status: 'DRAFT' | 'UNDER_VALIDATION' | 'AUDITED_AND_VERIFIED' | 'DISCREPANCY_FLAGGED';
  reviewNotes?: string;
  auditedBy?: string;
  lastAuditedAt?: string;
  assessmentHash?: string;
}

interface PortabilityViewProps {
  userRole?: string;
}

export function PortabilityView({ userRole }: PortabilityViewProps) {
  const [candidateRef, setCandidateRef] = useState('REF-7718');
  const [assessment, setAssessment] = useState<PortabilityAssessment | null>(null);
  const [scenario, setScenario] = useState<'conservative' | 'expected' | 'optimistic'>('expected');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<'AUDITED_AND_VERIFIED' | 'DISCREPANCY_FLAGGED' | 'UNDER_VALIDATION'>('AUDITED_AND_VERIFIED');
  const [reviewNotes, setReviewNotes] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const isComplianceOrAdmin = ['COMPLIANCE_OFFICER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'].includes(userRole || '');

  const fetchAssessment = useCallback(async (ref: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient<PortabilityAssessment>(`/portability/${ref}`);
      if (res.success && res.data) {
        setAssessment(res.data);
      } else {
        setError(res.error?.message || 'Failed to load portability assessment.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Network error loading assessment.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssessment(candidateRef);
  }, [candidateRef, fetchAssessment]);

  const getScenarioMultiplier = () => {
    switch (scenario) {
      case 'conservative':
        return 0.75;
      case 'optimistic':
        return 1.15;
      default:
        return 1.0;
    }
  };

  const getEvidenceBadge = (evidence: string) => {
    switch (evidence) {
      case 'VERIFIED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'FIRM_REPORTED':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'CANDIDATE_REPORTED':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'ESTIMATED':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment) return;

    try {
      setSubmittingReview(true);
      const res = await apiClient.post(`/portability/${assessment.candidateRef}/review`, {
        status: reviewStatus,
        reviewNotes: reviewNotes.trim(),
      });

      if (res.success) {
        setReviewModalOpen(false);
        setReviewNotes('');
        fetchAssessment(assessment.candidateRef);
      } else {
        alert(res.error?.message || 'Failed to submit review.');
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Review error.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const mult = getScenarioMultiplier();
  const projectedRealization = assessment ? (assessment.projectedBook * mult).toFixed(2) : '0.00';

  return (
    <div className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 md:px-8 py-6 space-y-6">
      {/* HEADER & SCENARIO TOGGLES */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h2 className="font-serif text-2xl font-bold text-[#14213D]">10-Dimension Partner Portability Model</h2>
            {assessment && (
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                  assessment.status === 'AUDITED_AND_VERIFIED'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : assessment.status === 'DISCREPANCY_FLAGGED'
                    ? 'bg-red-50 text-red-800 border-red-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {assessment.status.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">
            Rigorous evidence-labeled methodology evaluating portable client revenue, team lift-out integrity, and restrictive covenants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Candidate Ref Selector */}
          <select
            value={candidateRef}
            onChange={(e) => setCandidateRef(e.target.value)}
            aria-label="Select candidate reference"
            className="h-9 px-3 bg-white border border-[#E2E8F0] rounded text-xs font-semibold text-[#14213D] focus:outline-none cursor-pointer shrink-0"
          >
            <option value="REF-7718">Candidate REF-7718</option>
            <option value="REF-9021">Candidate REF-9021</option>
            <option value="REF-8492">Candidate REF-8492</option>
          </select>

          {/* Scenario Buttons */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded border border-[#E2E8F0] min-h-9 shrink-0">
            <button
              type="button"
              onClick={() => setScenario('conservative')}
              className={`h-7 px-3 rounded text-xs font-semibold transition cursor-pointer inline-flex items-center justify-center whitespace-nowrap ${
                scenario === 'conservative' ? 'bg-[#14213D] text-white' : 'text-[#64748B] hover:text-[#14213D]'
              }`}
            >
              Conservative (75%)
            </button>
            <button
              type="button"
              onClick={() => setScenario('expected')}
              className={`h-7 px-3 rounded text-xs font-semibold transition cursor-pointer inline-flex items-center justify-center whitespace-nowrap ${
                scenario === 'expected' ? 'bg-[#14213D] text-white' : 'text-[#64748B] hover:text-[#14213D]'
              }`}
            >
              Expected (100%)
            </button>
            <button
              type="button"
              onClick={() => setScenario('optimistic')}
              className={`h-7 px-3 rounded text-xs font-semibold transition cursor-pointer inline-flex items-center justify-center whitespace-nowrap ${
                scenario === 'optimistic' ? 'bg-[#14213D] text-white' : 'text-[#64748B] hover:text-[#14213D]'
              }`}
            >
              Optimistic (115%)
            </button>
          </div>

          {/* Compliance Officer Adjudication Button */}
          {isComplianceOrAdmin && (
            <button
              type="button"
              onClick={() => setReviewModalOpen(true)}
              className="h-9 px-3.5 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition shadow-2xs cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span className="text-[#FF6B5B]">&check;</span>
              <span>Adjudicate Assessment</span>
            </button>
          )}
        </div>
      </div>

      {/* INTEGRITY FLAGS ALERT BANNER */}
      {assessment && assessment.integrityFlags && assessment.integrityFlags.length > 0 && (
        <div className="p-3.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <span className="text-amber-700">&#9888;</span>
            <span>Portability Integrity Alerts Identified ({assessment.integrityFlags.length}):</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-800 ml-1">
            {assessment.integrityFlags.map((flag, idx) => (
              <li key={idx}>{flag}</li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div className="p-4 rounded bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
          {error}
        </div>
      )}

      {/* TOP SUMMARY CARDS */}
      {loading ? (
        <div className="p-12 text-center text-xs text-[#64748B]">Loading audited portability model...</div>
      ) : assessment ? (
        <>
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <div className="text-xs text-[#64748B] uppercase font-semibold">Evaluated Candidate</div>
                <div className="font-serif text-lg font-bold text-[#14213D] mt-1">
                  {assessment.candidateRef} ({assessment.seniority})
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">{assessment.practiceArea}</div>
                {assessment.auditedBy && (
                  <div className="text-[10px] text-[#94A3B8] font-mono mt-2">
                    Audited: {assessment.auditedBy}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs text-[#64748B] uppercase font-semibold">Scenario Realization Target</div>
                <div className="font-mono text-2xl font-bold text-[#14213D] mt-1">
                  £{projectedRealization}M Projected
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  Base audited range: £{assessment.baseBookLow.toFixed(1)}M – £{assessment.baseBookHigh.toFixed(1)}M
                </div>
                <div className="text-[10px] text-[#94A3B8] font-mono mt-2">
                  Scenario: {scenario.toUpperCase()} ({Math.round(mult * 100)}%)
                </div>
              </div>

              <div>
                <div className="text-xs text-[#64748B] uppercase font-semibold">Evidence Confidence Index</div>
                <div
                  className={`font-mono text-2xl font-bold mt-1 whitespace-nowrap ${
                    assessment.evidenceConfidenceIndex >= 80
                      ? 'text-emerald-700'
                      : assessment.evidenceConfidenceIndex >= 60
                      ? 'text-blue-700'
                      : 'text-amber-700'
                  }`}
                >
                  {assessment.evidenceConfidenceIndex} / 100
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  {assessment.verifiedDimensionCount} of {assessment.dimensions.length} Dimensions certified by audit
                </div>
                {assessment.assessmentHash && (
                  <div className="text-[10px] text-[#94A3B8] font-mono mt-2 truncate" title={assessment.assessmentHash}>
                    Merkle Root: {assessment.assessmentHash.slice(0, 12)}...
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 10 DIMENSIONS AUDIT TABLE */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden shadow-sm">
            <div className="p-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
              <span className="font-bold text-[#14213D]">10 Comprehensive Portability Dimensions</span>
              <span className="text-[#64748B] font-mono text-[11px]">
                Evidence Tiers: Verified (1.0) &bull; Firm (0.75) &bull; Candidate (0.5) &bull; Estimated (0.25) &bull; Unverified (0.0)
              </span>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {assessment.dimensions.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition"
                >
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[#94A3B8]">
                        {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                      </span>
                      <span className="text-xs font-bold text-[#14213D]">{item.dimension}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border ${getEvidenceBadge(item.evidence)}`}>
                        {item.evidence.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] leading-relaxed">{item.notes}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-32 bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          item.score >= 85
                            ? 'bg-emerald-600'
                            : item.score >= 70
                            ? 'bg-[#14213D]'
                            : 'bg-amber-600'
                        }`}
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                    <span className="font-mono font-bold text-xs text-[#14213D] w-20 text-right whitespace-nowrap shrink-0">
                      {item.score} / 100
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {/* MANDATORY SRA & DPDP DISCLAIMER */}
      <div className="p-3.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#64748B] leading-relaxed">
        <strong className="text-[#14213D]">Regulatory Notice:</strong> Lateral partner portability assessments are subject to Solicitors Regulation Authority (SRA) Standards &amp; Regulations 2019 (Principles 2, 4, and 5) and the Digital Personal Data Protection Act 2023. Client instructions remain strictly confidential and client choice is unfettered.
      </div>

      {/* ADJUDICATION MODAL */}
      {reviewModalOpen && assessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000A24]/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#14213D]">Adjudicate Partner Portability</h3>
                <p className="text-xs text-[#64748B]">SRA Principles 2, 4 &amp; 5 Independent Compliance Assessment</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-[#14213D] text-lg font-bold p-1 cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="p-6 space-y-4">
              <div className="bg-[#F8FAFC] p-3 rounded border border-[#E2E8F0] text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Candidate Ref:</span>
                  <span className="font-mono font-bold text-[#14213D]">{assessment.candidateRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Confidence Index:</span>
                  <span className="font-mono font-bold text-emerald-700">{assessment.evidenceConfidenceIndex} / 100</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Verified Dimensions:</span>
                  <span className="font-semibold text-[#14213D]">{assessment.verifiedDimensionCount} of {assessment.dimensions.length}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1.5">Compliance Adjudication Status</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewStatus('AUDITED_AND_VERIFIED')}
                    className={`py-2 px-2 rounded text-xs font-semibold text-center border transition cursor-pointer ${
                      reviewStatus === 'AUDITED_AND_VERIFIED'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                        : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    Audited &amp; Verified
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStatus('UNDER_VALIDATION')}
                    className={`py-2 px-2 rounded text-xs font-semibold text-center border transition cursor-pointer ${
                      reviewStatus === 'UNDER_VALIDATION'
                        ? 'bg-amber-50 border-amber-500 text-amber-800'
                        : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    Under Validation
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStatus('DISCREPANCY_FLAGGED')}
                    className={`py-2 px-2 rounded text-xs font-semibold text-center border transition cursor-pointer ${
                      reviewStatus === 'DISCREPANCY_FLAGGED'
                        ? 'bg-red-50 border-red-500 text-red-800'
                        : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    Flag Discrepancy
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1.5">Audit Findings &amp; Rationale</label>
                <textarea
                  rows={3}
                  required
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="e.g. Verified 3-year collection figures against audited partner billing summaries. Non-solicitation restrictive covenants analyzed under English common law reasonableness test."
                  className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] placeholder-[#94A3B8] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  disabled={submittingReview}
                  className="px-4 py-2 text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  {submittingReview ? 'Recording Audit...' : 'Save Adjudication'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
