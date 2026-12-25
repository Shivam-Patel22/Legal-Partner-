'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, CheckCircle2, Clock, Loader2, ShieldCheck, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { loadRazorpayScript } from '@/lib/loadRazorpay';
import { Button } from '@/components/ui/Button';

export interface PublicConsultant {
  _id: string;
  name: string;
  expertise: string[];
  yearsOfExperience: number;
  bio: string;
  hourlyRate: number;
  currency: string;
}

interface SlotOption {
  startTime: string;
  available: boolean;
}

const DURATIONS = [30, 60, 90, 120, 150, 180];

export function ConsultantBookingModal({
  consultant,
  onClose,
}: {
  consultant: PublicConsultant;
  onClose: () => void;
}) {
  const router = useRouter();
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [workDetails, setWorkDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setStartTime('');
    apiClient<{ slots: SlotOption[] }>(
      `/consultants/public/${consultant._id}/slots?date=${encodeURIComponent(date)}`
    )
      .then((res) => {
        if (!active) return;
        const list = res.success && Array.isArray(res.data?.slots) ? res.data.slots : [];
        setSlots(list);
        const firstAvail = list.find((s) => s.available);
        if (firstAvail) setStartTime(firstAvail.startTime);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [consultant._id, date]);

  const estimatedTotal = Math.round(((consultant.hourlyRate * durationMinutes) / 60) * 100) / 100;

  const handleBookAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const token = typeof window !== 'undefined' ? localStorage.getItem('lp_token') : null;
    const storedUser = typeof window !== 'undefined' ? localStorage.getItem('lp_user') : null;
    if (!token && !storedUser) {
      router.push('/auth/login?redirect=/');
      return;
    }

    if (!startTime) {
      setError('Please select an available time slot.');
      return;
    }
    if (workDetails.trim().length < 10) {
      setError('Please describe your legal matter (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const holdRes = await apiClient<{
        booking: { _id: string; bookingCode: string; totalAmount: number; currency: string };
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
        mode: 'test' | 'live';
      }>('/consultants/bookings/hold', {
        method: 'POST',
        body: JSON.stringify({
          consultantId: consultant._id,
          date,
          startTime,
          durationMinutes,
          workDetails: workDetails.trim(),
        }),
      });

      if (!holdRes.success || !holdRes.data) {
        setError(holdRes.error?.message || 'Unable to hold slot. Please try another time.');
        setSubmitting(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError('Unable to load Razorpay Checkout. Please check your connection.');
        setSubmitting(false);
        return;
      }

      const { booking, orderId, amount, currency, keyId } = holdRes.data;

      const rzp = new window.Razorpay({
        key: keyId,
        amount,
        currency,
        name: 'My Legal Team',
        description: `Consultation with ${consultant.name} (${durationMinutes} min)`,
        order_id: orderId,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await apiClient<{ refunded?: boolean; booking?: { bookingCode: string } }>(
            `/consultants/bookings/${booking._id}/verify`,
            {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            }
          );

          setSubmitting(false);
          if (!verifyRes.success) {
            setError(verifyRes.error?.message || 'Payment verification failed.');
            return;
          }
          if (verifyRes.data?.refunded) {
            setError(
              'Your 10-minute slot hold expired and the slot was taken. A full automatic refund has been initiated.'
            );
            return;
          }
          setConfirmedMsg(
            `Consultation confirmed! Booking Code: ${booking.bookingCode}. View details in your Dashboard.`
          );
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        theme: { color: '#438E91' },
      });

      rzp.open();
    } catch {
      setError('Unable to complete booking request.');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] border border-[#DCD8D1] rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 space-y-5 text-[#080808]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#438E91]">
              Book Legal Consultation
            </p>
            <h2 className="text-2xl font-bold text-[#080808] mt-0.5">{consultant.name}</h2>
            <p className="text-xs text-[#414141] mt-0.5">
              {consultant.yearsOfExperience} yrs exp &middot; {consultant.currency}{' '}
              {consultant.hourlyRate.toLocaleString()}/hr
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full hover:bg-[#EFEBE5] text-[#414141]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {confirmedMsg ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#438E91] bg-[#E4F0E8]/60 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#438E91] shrink-0 mt-0.5" />
              <div className="text-sm space-y-1">
                <p className="font-bold text-[#080808]">Booking Confirmed</p>
                <p className="text-[#414141]">{confirmedMsg}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              <Button variant="primary" onClick={() => router.push('/workspace')}>
                Go to Dashboard
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleBookAndPay} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1 text-[#080808]">
                  <Calendar className="w-3.5 h-3.5 inline mr-1 text-[#438E91]" />
                  Consultation Date *
                </label>
                <input
                  type="date"
                  min={todayStr}
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="lp-input w-full"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[#080808]">
                  <Clock className="w-3.5 h-3.5 inline mr-1 text-[#438E91]" />
                  Duration *
                </label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="lp-input w-full"
                >
                  {DURATIONS.map((m) => (
                    <option key={m} value={m}>
                      {m} minutes ({m / 60} hr)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1.5 text-[#080808]">Start Time (30-min steps) *</label>
              {loadingSlots ? (
                <p className="text-[#414141]">Loading available slots...</p>
              ) : slots.filter((s) => s.available).length === 0 ? (
                <p className="text-[#414141] bg-[#F7F4EF] border border-[#DCD8D1] rounded-xl p-3">
                  No available slots on this date. Please select another date.
                </p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {slots
                    .filter((s) => s.available)
                    .map((s) => (
                      <button
                        key={s.startTime}
                        type="button"
                        onClick={() => setStartTime(s.startTime)}
                        className={`py-1.5 px-2 rounded-lg border text-xs font-semibold transition-colors ${
                          startTime === s.startTime
                            ? 'bg-[#080808] text-white border-[#080808]'
                            : 'bg-[#F7F4EF] text-[#080808] border-[#DCD8D1] hover:border-[#080808]'
                        }`}
                      >
                        {s.startTime}
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold mb-1 text-[#080808]">Work Details / Legal Matter *</label>
              <textarea
                rows={3}
                required
                value={workDetails}
                onChange={(e) => setWorkDetails(e.target.value)}
                placeholder="Describe the legal question, documents to review, or advisory scope..."
                className="lp-input w-full"
              />
            </div>

            <div className="rounded-xl bg-[#F7F4EF] border border-[#DCD8D1] p-3.5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#080808]">Estimated Consultation Fee</p>
                <p className="text-[11px] text-[#414141] inline-flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#438E91]" /> Slot held for 10 min on checkout
                </p>
              </div>
              <p className="text-lg font-bold text-[#080808]">
                {consultant.currency} {estimatedTotal.toLocaleString()}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting || !startTime}>
                {submitting && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                {submitting ? 'Processing...' : `Hold Slot & Pay ${consultant.currency} ${estimatedTotal.toLocaleString()}`}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
