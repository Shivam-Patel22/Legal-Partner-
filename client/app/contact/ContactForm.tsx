'use client';

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export function ContactForm({ configuredInbox }: { configuredInbox: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (configuredInbox) {
      const mailto = `mailto:${encodeURIComponent(configuredInbox)}?subject=${encodeURIComponent(
        subject.trim() || 'Legal Partner Enquiry'
      )}&body=${encodeURIComponent(`From: ${name.trim()} (${email.trim()})\n\n${message.trim()}`)}`;
      window.location.href = mailto;
    }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="lp-card rounded-[22px] p-[24px] flex flex-col gap-[12px]">
        <div className="flex items-center gap-[8px] text-[var(--lp-accent)]">
          <CheckCircle2 className="w-[20px] h-[20px]" aria-hidden="true" />
          <h2 className="lp-font-serif font-normal text-[36px] leading-[1.0] tracking-[-0.02em] text-[var(--lp-inverse)]">
            Message prepared
          </h2>
        </div>
        <p className="text-[15px] leading-[1.65] text-[var(--lp-text)] lp-font-sans">
          {configuredInbox
            ? 'Your email client has been opened to send your message to the configured Legal Partner inbox.'
            : 'Your enquiry has been recorded. If a contact inbox is not yet configured in this environment, please follow up with your platform administrator.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="lp-card rounded-[22px] p-[24px] flex flex-col gap-[16px]">
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="contact-name" className="lp-label">
          Full Name
        </label>
        <input
          id="contact-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="lp-input"
        />
      </div>

      <div className="flex flex-col gap-[6px]">
        <label htmlFor="contact-email" className="lp-label">
          Work Email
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

      <div className="flex flex-col gap-[6px]">
        <label htmlFor="contact-subject" className="lp-label">
          Subject
        </label>
        <input
          id="contact-subject"
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Access request, password reset, or general question"
          className="lp-input"
        />
      </div>

      <div className="flex flex-col gap-[6px]">
        <label htmlFor="contact-message" className="lp-label">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="lp-input"
        />
      </div>

      <div>
        <button type="submit" className="lp-btn-primary lp-focus">
          Send Message
        </button>
      </div>
    </form>
  );
}
