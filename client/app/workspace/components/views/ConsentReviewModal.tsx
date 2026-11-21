'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api';

interface ConsentItem {
  id: string;
  referenceCode: string;
  candidateRef: string;
  targetFirm: string;
  stage: string;
  status: string;
  signatureMethod?: string;
  recordHash: string;
}

interface ConsentReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  consent: ConsentItem | null;
  onSuccess: () => void;
}

export function ConsentReviewModal({ isOpen, onClose, consent, onSuccess }: ConsentReviewModalProps) {
  const [action, setAction] = useState<'APPROVE' | 'SEAL' | 'ESCALATE' | 'REJECT'>('APPROVE');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !consent) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);

      const res = await apiClient.patch(`/consents/${consent.id}/review`, {
        action,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error?.message || 'Review action failed.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit review action.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000A24]/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#14213D]">Adjudicate Candidate Consent</h3>
            <p className="text-xs text-[#64748B]">SRA Standards &amp; DPDP 2023 Statutory Governance</p>
          </div>
          <button
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#14213D] text-lg font-bold p-1 cursor-pointer"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="bg-[#F8FAFC] p-3.5 rounded border border-[#E2E8F0] space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-[#64748B]">Consent Reference:</span>
              <span className="font-mono font-bold text-[#14213D]">{consent.referenceCode}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#64748B]">Candidate Ref:</span>
              <span className="font-mono font-bold text-[#14213D]">{consent.candidateRef}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#64748B]">Target Law Firm:</span>
              <span className="font-semibold text-[#14213D]">{consent.targetFirm}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#64748B]">Current State:</span>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                {consent.status}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[10px] text-[#64748B] font-mono">
              <span>SHA-256 Chain Root:</span>
              <span className="truncate max-w-[200px]" title={consent.recordHash}>
                {consent.recordHash ? `${consent.recordHash.slice(0, 12)}...` : 'genesis'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14213D] mb-1.5">Adjudication Action</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAction('APPROVE')}
                className={`py-2 px-3 rounded text-xs font-semibold text-center border transition cursor-pointer ${
                  action === 'APPROVE'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]'
                }`}
              >
                Approve Disclosure
              </button>
              <button
                type="button"
                onClick={() => setAction('SEAL')}
                className={`py-2 px-3 rounded text-xs font-semibold text-center border transition cursor-pointer ${
                  action === 'SEAL'
                    ? 'bg-[#14213D] border-[#14213D] text-white'
                    : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]'
                }`}
              >
                Execute &amp; Seal
              </button>
              <button
                type="button"
                onClick={() => setAction('ESCALATE')}
                className={`py-2 px-3 rounded text-xs font-semibold text-center border transition cursor-pointer ${
                  action === 'ESCALATE'
                    ? 'bg-amber-50 border-amber-500 text-amber-800'
                    : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]'
                }`}
              >
                Escalate Committee
              </button>
              <button
                type="button"
                onClick={() => setAction('REJECT')}
                className={`py-2 px-3 rounded text-xs font-semibold text-center border transition cursor-pointer ${
                  action === 'REJECT'
                    ? 'bg-red-50 border-red-500 text-red-800'
                    : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]'
                }`}
              >
                Reject Authorization
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14213D] mb-1.5">Compliance Officer Notes / SRA Rationale</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. SRA Chapter 3 conflict screening verified. Bilateral institutional NDA signed. Authorized for Tier 1 committee review."
              className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] placeholder-[#94A3B8] focus:outline-none focus:border-[#14213D]"
            />
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition shadow-2xs cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Recording Audit...' : 'Confirm Adjudication'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
