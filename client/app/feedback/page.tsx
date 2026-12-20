'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Star, CheckCircle2, ArrowLeft } from 'lucide-react';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';
import { apiClient } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';

const CATEGORIES = [
  { value: 'PLATFORM', label: 'Overall Platform Experience' },
  { value: 'SERVICE_DISCOVERY', label: 'Legal Service Discovery' },
  { value: 'PROVIDER_EXPERIENCE', label: 'Provider Profiles & Matching' },
  { value: 'BOOKING_BILLING', label: 'Bookings, Quotations & Billing' },
  { value: 'SUPPORT', label: 'Customer Support' },
  { value: 'OTHER', label: 'Other' },
] as const;

export default function FeedbackPage() {
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState<string>('PLATFORM');
  const [comments, setComments] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (comments.trim().length < 3) {
      setError('Please enter at least a few words of feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient('/platform-analytics/feedback', {
        method: 'POST',
        body: JSON.stringify({
          rating,
          category,
          comments: comments.trim(),
          isAnonymous,
        }),
      });
      if (!res.success) {
        throw new Error(res.error?.message || 'Could not submit feedback.');
      }
      trackEvent('feedback_submitted');
      setSubmitted(true);
      setComments('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 max-w-[720px] w-full mx-auto px-5 sm:px-8 py-14 sm:py-20">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#414141] hover:text-[#080808] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-7 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
              Customer Feedback
            </p>
            <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] text-[#080808]">
              Help us improve My Legal Team.
            </h1>
            <p className="text-[15px] text-[#414141] leading-relaxed">
              Share your experience with service discovery, provider matching, or workspace workflows.
            </p>
          </div>

          {submitted ? (
            <div className="rounded-xl border border-[#438E91]/40 bg-[#E4F0E8] p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#080808] font-bold">
                <CheckCircle2 className="w-5 h-5 text-[#438E91]" aria-hidden="true" />
                Thank you for your feedback!
              </div>
              <p className="text-[14px] text-[#414141]">
                Your response has been recorded for our product and operations team.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="rounded-full border border-[#080808] px-4 py-2 text-[13px] font-medium text-[#080808] hover:bg-[#080808]/5"
              >
                Submit another response
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-[14px] font-semibold text-[#080808]">
                  Overall Rating
                </label>
                <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                      aria-checked={rating === value}
                      role="radio"
                      className="p-1.5 rounded-lg hover:bg-[#F7F4EF] transition-colors"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          value <= rating
                            ? 'fill-[#438E91] text-[#438E91]'
                            : 'text-[#DCD8D1]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-[13px] font-medium text-[#414141]">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="fb-category" className="block text-[14px] font-semibold text-[#080808]">
                  Feedback Category
                </label>
                <select
                  id="fb-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#080808] focus:outline-2 focus:outline-[#438E91]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="fb-comments" className="block text-[14px] font-semibold text-[#080808]">
                  Your Comments
                </label>
                <textarea
                  id="fb-comments"
                  rows={4}
                  required
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Tell us what worked well or what we should improve..."
                  className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-3 text-[14px] text-[#080808] focus:outline-2 focus:outline-[#438E91]"
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer text-[14px] text-[#414141]">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="w-4 h-4 accent-[#438E91]"
                />
                Submit anonymously (do not link my account)
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto rounded-full bg-[#080808] text-[#FFFFFF] px-7 py-3 text-[14px] font-semibold hover:bg-[#242424] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </form>
          )}
        </div>
      </main>

      <CustomFooter />
    </div>
  );
}
