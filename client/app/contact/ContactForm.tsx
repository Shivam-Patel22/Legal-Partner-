'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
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
    setSubmitting(true);
    try {
      const res = await apiClient('/cms/contact-enquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          subject: subject.trim(),
          message: message.trim(),
          privacyAccepted,
        }),
      });
      if (res.success) {
        trackEvent('contact_form_submitted');
        setSubmitted(true);
      } else {
        setError(res.error?.message || 'Unable to submit enquiry. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="lp-card rounded-[22px] p-[24px] flex flex-col gap-[12px]">
        <div className="flex items-center gap-[8px] text-[var(--lp-accent)]">
          <CheckCircle2 className="w-[20px] h-[20px]" aria-hidden="true" />
          <h2 className="lp-font-serif font-normal text-[32px] leading-[1.1] tracking-[-0.02em] text-[var(--lp-inverse)]">
            Enquiry Submitted
          </h2>
        </div>
        <p className="text-[15px] leading-[1.65] text-[var(--lp-text)] lp-font-sans">
          Thank you for contacting Legal Partner. Your enquiry has been recorded and our team will review it shortly.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="lp-card rounded-[22px] p-[24px] flex flex-col gap-[16px]">
      {error && (
        <div
          role="alert"
          className="p-[12px] rounded-[3px] border border-[var(--lp-primary-highlight)] bg-[var(--lp-background)] text-[var(--lp-primary-highlight)] text-[14px] font-bold"
        >
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-[16px]">
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="contact-name" className="lp-label">
            Full Name *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="lp-input"
          />
        </div>

        <div className="flex flex-col gap-[6px]">
          <label htmlFor="contact-email" className="lp-label">
            Work Email *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="lp-input"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-[16px]">
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="contact-phone" className="lp-label">
            Phone Number (Optional)
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="lp-input"
          />
        </div>

        <div className="flex flex-col gap-[6px]">
          <label htmlFor="contact-subject" className="lp-label">
            Subject *
          </label>
          <input
            id="contact-subject"
            type="text"
            required
            minLength={2}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="General enquiry, partnership, or support"
            className="lp-input"
          />
        </div>
      </div>

      <div className="flex flex-col gap-[6px]">
        <label htmlFor="contact-message" className="lp-label">
          Message *
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          minLength={10}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="lp-input"
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs text-[var(--lp-text)] cursor-pointer">
        <input
          type="checkbox"
          required
          checked={privacyAccepted}
          onChange={(e) => setPrivacyAccepted(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          I acknowledge the{' '}
          <Link href="/privacy" className="underline font-bold">
            Privacy Policy
          </Link>{' '}
          regarding handling of my enquiry details.
        </span>
      </label>

      <div>
        <button
          type="submit"
          disabled={submitting}
          className="lp-btn lp-btn-primary disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Send Enquiry'}
        </button>
      </div>
    </form>
  );
}
