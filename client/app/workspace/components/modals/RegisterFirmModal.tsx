'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Building2, AlertCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';

export interface FirmData {
  id: string;
  name: string;
  tier: string;
  headquarters: string;
  locations: string[];
  practiceStrengths: string[];
  partnerCompensationModel: string;
  partnerCount: number;
  activeMandatesCount: number;
  contactEmail?: string;
  website?: string;
  cultureNotes?: string;
}

interface RegisterFirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newFirm: FirmData) => void;
}

export function RegisterFirmModal({ isOpen, onClose, onSuccess }: RegisterFirmModalProps) {
  const [name, setName] = useState('');
  const [tier, setTier] = useState('Magic Circle');
  const [headquarters, setHeadquarters] = useState('');
  const [locationsInput, setLocationsInput] = useState('');
  const [practicesInput, setPracticesInput] = useState('');
  const [partnerCompensationModel, setPartnerCompensationModel] = useState('MODIFIED_LOCKSTEP');
  const [partnerCount, setPartnerCount] = useState<number | ''>('');
  const [contactEmail, setContactEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [cultureNotes, setCultureNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const practiceStrengths = practicesInput
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    if (practiceStrengths.length === 0) {
      setError('Please provide at least one key practice strength (comma-separated).');
      return;
    }

    const locations = locationsInput
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        tier,
        headquarters: headquarters.trim(),
        locations: locations.length > 0 ? locations : [headquarters.trim()],
        practiceStrengths,
        partnerCompensationModel,
        partnerCount: partnerCount === '' ? 0 : Number(partnerCount),
        contactEmail: contactEmail.trim() || undefined,
        website: website.trim() || undefined,
        cultureNotes: cultureNotes.trim() || undefined,
      };

      const res = await apiClient.post<FirmData>('/firms', payload);
      if (res.data) {
        onSuccess(res.data);
        onClose();
      } else {
        setError('Server returned empty firm response.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to register law firm.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl w-full max-w-2xl overflow-hidden my-8"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] bg-[#14213D] text-white">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-[#FF6B5B]" />
              <div>
                <h3 className="font-serif text-lg font-bold tracking-tight">Register Law Firm</h3>
                <p className="text-[11px] text-slate-300">Retaining institution onboarding and partnership profiling</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-300 hover:text-white transition p-1 rounded hover:bg-white/10"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Firm Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Clifford Chance LLP"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Institutional Tier *
                </label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] bg-white"
                >
                  <option value="Magic Circle">Magic Circle</option>
                  <option value="Silver Circle">Silver Circle</option>
                  <option value="US Elite">US Elite</option>
                  <option value="AMLAW 50">AMLAW 50</option>
                  <option value="AMLAW 100">AMLAW 100</option>
                  <option value="Boutique">Boutique</option>
                  <option value="National">National</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Primary Headquarters *
                </label>
                <input
                  type="text"
                  required
                  value={headquarters}
                  onChange={(e) => setHeadquarters(e.target.value)}
                  placeholder="e.g. London, UK"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Other Locations
                </label>
                <input
                  type="text"
                  value={locationsInput}
                  onChange={(e) => setLocationsInput(e.target.value)}
                  placeholder="Comma-separated: Singapore, New York, Frankfurt"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Key Practice Strengths *
              </label>
              <input
                type="text"
                required
                value={practicesInput}
                onChange={(e) => setPracticesInput(e.target.value)}
                placeholder="Comma-separated: Private Equity, Cross-Border M&A, Financial Regulation"
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
              <span className="text-[10px] text-[#64748B] mt-0.5 block">Separate distinct practices with commas</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Partnership Size (Partner Count)
                </label>
                <input
                  type="number"
                  min="0"
                  value={partnerCount}
                  onChange={(e) => setPartnerCount(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                  placeholder="e.g. 180"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Partner Compensation Model
                </label>
                <select
                  value={partnerCompensationModel}
                  onChange={(e) => setPartnerCompensationModel(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D] bg-white"
                >
                  <option value="MODIFIED_LOCKSTEP">Modified Lockstep</option>
                  <option value="LOCKSTEP">Pure Lockstep</option>
                  <option value="EAT_WHAT_YOU_KILL">Eat What You Kill</option>
                  <option value="MERIT_BASED">Merit Based / Performance</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Institutional Contact Email
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="hiring.committee@firm.com"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                  Firm Website
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://www.firm.com"
                  className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loading ? 'Registering Firm...' : 'Register Firm'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
