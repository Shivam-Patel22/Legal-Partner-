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
      <div className="rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-6 sm:p-8 space-y-3">
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <h2 className="font-serif text-xl font-semibold text-[#F8FAFC]">
            Message prepared
          </h2>
        </div>
        <p className="text-sm text-[#CBD5E1] leading-relaxed">
          {configuredInbox
            ? 'Your email client has been opened to send your message to the configured Legal Partner inbox.'
            : 'Your enquiry has been recorded. If a contact inbox is not yet configured in this environment, please follow up with your platform administrator.'}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-6 sm:p-8 space-y-5"
    >
      <div>
        <label htmlFor="contact-name" className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
          Full Name
        </label>
        <input
          id="contact-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-md border border-[#334155] bg-[#0B1220] text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B5B]"
        />
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
          Work Email
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-md border border-[#334155] bg-[#0B1220] text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B5B]"
        />
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
          Subject
        </label>
        <input
          id="contact-subject"
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Access request, password reset, or general question"
          className="w-full px-3.5 py-2.5 rounded-md border border-[#334155] bg-[#0B1220] text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B5B]"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-md border border-[#334155] bg-[#0B1220] text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B5B]"
        />
      </div>

      <button
        type="submit"
        className="px-6 py-3 rounded-md bg-[#FF6B5B] hover:bg-[#FA5846] text-[#0B1220] text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B]"
      >
        Send Message
      </button>
    </form>
  );
}
