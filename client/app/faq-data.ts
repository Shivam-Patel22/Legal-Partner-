export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does Legal Partner work?',
    answer:
      'Legal Partner is a legal services marketplace where verified law firms and legal service companies publish structured service listings. Customers can search by category, compare providers, book fixed-price services directly, or request custom quotations and track delivery from a single dashboard.',
  },
  {
    question: 'How do I find the right legal service?',
    answer:
      'Use the search bar on the homepage or visit Explore Services to filter by legal category, subcategory, location, pricing model, and provider verification status. Each listing displays scope of work, deliverables, and configured timelines.',
  },
  {
    question: 'How do law firms and legal companies register as service providers?',
    answer:
      'Select "Register as a Provider", create your provider account, complete your company profile, and submit verification documentation. Once reviewed and verified by platform administrators, your company profile becomes publicly discoverable and you can publish multiple legal services.',
  },
  {
    question: 'How do bookings work?',
    answer:
      'For fixed-price services, you can review the scope and price, submit your requirements and supporting documents, and create a booking request. Both you and the provider can track status updates, exchange messages, and share documents within the booking workspace.',
  },
  {
    question: 'How do custom quotations work?',
    answer:
      'For complex or tailored legal matters, select "Request a Custom Quote" on a service listing. Describe your requirements and upload relevant documents. The provider reviews your brief and sends a formal quotation with scope, timeline, and fee, which you can accept or decline.',
  },
  {
    question: 'How are service payments and invoices handled?',
    answer:
      'When a fixed-price booking or quotation is accepted, Legal Partner generates a structured invoice and payment record. Where an online payment gateway is not yet enabled, payment status is clearly marked as pending integration rather than fabricated.',
  },
  {
    question: 'How does company verification work?',
    answer:
      'Providers submit registration details and supporting verification documents during onboarding. Administrators review these submissions before marking a provider as Verified. Unverified providers and unapproved service listings are never shown in public marketplace search.',
  },
];
