'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';

const ENQUIRY_TYPES = [
  'General Enquiry',
  'Technical Support',
  'Account Access',
  'Partnership',
  'Service Provider Enquiry',
  'Other',
] as const;

const MAX_MESSAGE_LENGTH = 4000;

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [enquiryType, setEnquiryType] = useState<string>('General Enquiry');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (phone.trim() && !/^[+\d\s()-]{6,25}$/.test(phone.trim())) {
      setError('Please enter a valid phone number or leave it blank.');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Please enter a subject.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please enter a message of at least 10 characters.');
      return;
    }
    if (!privacyAccepted) {
      setError('Please acknowledge the Privacy Policy before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient('/cms/contact-enquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          subject: `[${enquiryType}] ${subject.trim()}`.slice(0, 200),
          message: message.trim(),
          privacyAccepted,
        }),
      });
      if (res.success) {
        trackEvent('contact_form_submitted');
        setSubmitted(true);
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
        setPrivacyAccepted(false);
      } else {
        setError(res.error?.message || 'Unable to submit enquiry. Please try again.');
      }
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[#438E91]/40 bg-[#FFFFFF] p-8 sm:p-10 space-y-4">
        <div className="inline-flex items-center gap-2 text-[#438E91] font-bold text-[18px]">
          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          Enquiry Submitted
        </div>
        <p className="text-[15px] leading-relaxed text-[#414141]">
          Thank you for contacting My Legal Team. Your enquiry has been recorded and our team will review it shortly.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="rounded-full border border-[#080808] px-5 py-2.5 text-[14px] font-medium text-[#080808] hover:bg-[#080808]/5 transition-colors"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 sm:p-8 lg:p-10 space-y-5"
    >
      <div className="space-y-1">
        <h2 className="text-[22px] font-bold text-[#080808]">Send us a message</h2>
        <p className="text-[13px] text-[#5c5a55]">
          Fields marked with <span className="text-[#080808] font-semibold">*</span> are required.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="block text-[13px] font-semibold text-[#080808]">
            Full Name *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#080808] placeholder:text-[#78746d] focus:outline-2 focus:outline-[#438E91]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="block text-[13px] font-semibold text-[#080808]">
            Work Email *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#080808] placeholder:text-[#78746d] focus:outline-2 focus:outline-[#438E91]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-phone" className="block text-[13px] font-semibold text-[#080808]">
            Phone Number <span className="font-normal text-[#5c5a55]">(Optional)</span>
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#080808] placeholder:text-[#78746d] focus:outline-2 focus:outline-[#438E91]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-type" className="block text-[13px] font-semibold text-[#080808]">
            Enquiry Type *
          </label>
          <select
            id="contact-type"
            required
            value={enquiryType}
            onChange={(e) => setEnquiryType(e.target.value)}
            className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#080808] focus:outline-2 focus:outline-[#438E91]"
          >
            {ENQUIRY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-subject" className="block text-[13px] font-semibold text-[#080808]">
          Subject *
        </label>
        <input
          id="contact-subject"
          type="text"
          required
          minLength={2}
          maxLength={160}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Brief summary of your enquiry"
          className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#080808] placeholder:text-[#78746d] focus:outline-2 focus:outline-[#438E91]"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="contact-message" className="block text-[13px] font-semibold text-[#080808]">
            Message *
          </label>
          <span className="text-[11px] text-[#5c5a55] tabular-nums">
            {message.length} / {MAX_MESSAGE_LENGTH}
          </span>
        </div>
        <textarea
          id="contact-message"
          rows={5}
          required
          minLength={10}
          maxLength={MAX_MESSAGE_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share how our team can assist you..."
          className="w-full rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-3 text-[14px] text-[#080808] placeholder:text-[#78746d] focus:outline-2 focus:outline-[#438E91]"
        />
      </div>

      <label className="flex items-start gap-2.5 text-[13px] text-[#414141] cursor-pointer">
        <input
          type="checkbox"
          required
          checked={privacyAccepted}
          onChange={(e) => setPrivacyAccepted(e.target.checked)}
          className="mt-1 w-4 h-4 accent-[#438E91]"
        />
        <span>
          I acknowledge the{' '}
          <Link href="/privacy" className="underline font-semibold text-[#080808]">
            Privacy Policy
          </Link>{' '}
          regarding handling of my enquiry details. *
        </span>
      </label>

      <div className="pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] text-[#FFFFFF] px-7 py-3 text-[14px] font-semibold hover:bg-[#242424] disabled:opacity-55 transition-colors"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
        </button>
      </div>
    </form>
  );
}
