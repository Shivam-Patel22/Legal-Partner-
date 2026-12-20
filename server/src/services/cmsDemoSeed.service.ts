import mongoose from 'mongoose';
import { CmsBlogPostModel, CmsPricingPlanModel, CmsTestimonialModel } from '../models/cms.model.js';

export const DEMO_ARTICLES = [
  {
    title: 'Understanding the Changing Landscape of Legal Services',
    slug: 'understanding-changing-landscape-of-legal-services',
    type: 'ARTICLE' as const,
    category: 'Legal Market',
    authorName: 'My Legal Team Editorial',
    authorTitle: 'Legal Operations Desk',
    featuredImageUrl: '/images/hero-consultation.jpg',
    tags: ['demo-content', 'legal-services', 'marketplace', 'business-law'],
    excerpt:
      'How businesses and individuals are moving from opaque referrals toward structured legal service discovery with transparent scope and timelines.',
    content: [
      'For decades, finding the right legal support meant relying on informal personal networks, fragmented directories, and unpredictable fee arrangements. Today, growing businesses and individuals expect clarity before an engagement begins.',
      'Modern legal service marketplaces organize complex legal work—such as company incorporation, contract drafting, trademark filings, and regulatory compliance—into clearly scoped offerings. This helps clients understand deliverables, timelines, and pricing models upfront.',
      'At the same time, independent law firms and specialist legal providers gain a structured channel to present their expertise, verify their credentials, and collaborate with clients through a single digital workspace.',
    ].join('\n\n'),
  },
  {
    title: 'How to Choose the Right Legal Professional for Your Requirements',
    slug: 'how-to-choose-right-legal-professional',
    type: 'ARTICLE' as const,
    category: 'Client Guide',
    authorName: 'My Legal Team Editorial',
    authorTitle: 'Advisory Team',
    featuredImageUrl: '/images/lawtrades-portrait-1.jpg',
    tags: ['demo-content', 'hiring-legal', 'due-diligence', 'verification'],
    excerpt:
      'A practical checklist for evaluating practice specialization, scope clarity, verification status, and communication fit before booking legal support.',
    content: [
      'Selecting legal counsel is one of the highest-leverage decisions a founder or operations lead makes. Start by defining your immediate deliverable—whether it is reviewing a vendor contract, filing a trademark, or setting up a corporate entity.',
      'Compare providers based on relevant practice areas, documented scope of work, and transparent pricing (fixed-fee packages for standardized filings, or custom quotations for nuanced advisory work).',
      'Always confirm how ongoing communication, document sharing, and milestone tracking will be handled so both sides stay aligned from day one.',
    ].join('\n\n'),
  },
  {
    title: 'Digital Transformation and the Future of Legal Services',
    slug: 'digital-transformation-future-of-legal-services',
    type: 'INSIGHT' as const,
    category: 'Legal Tech',
    authorName: 'My Legal Team Research',
    authorTitle: 'Platform Insights',
    featuredImageUrl: '/images/lawtrades-portrait-2.jpg',
    tags: ['demo-content', 'legal-tech', 'digital-workflows', 'efficiency'],
    excerpt:
      'Why structured digital workspaces, document portals, and unified billing are replacing scattered email threads in modern legal delivery.',
    content: [
      'Legal work relies heavily on accurate documentation, version control, and timely approvals. When these steps live across disconnected email threads and spreadsheets, delays and misunderstandings multiply.',
      'Digital legal platforms streamline intake, quotation approval, milestone updates, and invoicing in one place. Clients get visibility into every stage of delivery while legal teams spend less time on administrative follow-ups.',
    ].join('\n\n'),
  },
  {
    title: 'Building Trust Through Transparency in Legal Services',
    slug: 'building-trust-through-transparency-in-legal-services',
    type: 'INSIGHT' as const,
    category: 'Trust & Governance',
    authorName: 'My Legal Team Research',
    authorTitle: 'Platform Insights',
    featuredImageUrl: '/images/hero-consultation.jpg',
    tags: ['demo-content', 'transparency', 'pricing', 'client-trust'],
    excerpt:
      'Clear deliverables, upfront pricing models, and documented milestones create stronger client-provider relationships across legal engagements.',
    content: [
      'Uncertainty around scope and billing is one of the most common sources of friction in legal engagements. Transparency solves this before work even begins.',
      'By publishing clear inclusions, expected timelines, and itemized quotations or invoices, legal providers set realistic expectations and build lasting credibility with their clients.',
    ].join('\n\n'),
  },
  {
    title: 'Important Trends Shaping the Legal Services Industry',
    slug: 'important-trends-shaping-legal-services-industry',
    type: 'NEWS' as const,
    category: 'Industry Trends',
    authorName: 'My Legal Team Newsroom',
    authorTitle: 'Editorial Desk',
    featuredImageUrl: '/images/lawtrades-portrait-1.jpg',
    tags: ['demo-content', 'industry-trends', 'compliance', 'startups'],
    excerpt:
      'Key shifts in startup compliance, intellectual property protection, and fixed-fee legal packages driving demand across business services.',
    content: [
      'Growing startups and mid-market enterprises increasingly prefer modular legal support—engaging specialists for targeted incorporation, IP, employment, and contract needs rather than keeping high-overhead retainers.',
      'Providers who package domain expertise with responsive digital collaboration are well-positioned to serve this evolving demand.',
    ].join('\n\n'),
  },
  {
    title: 'What Businesses Should Consider When Selecting Legal Support',
    slug: 'what-businesses-should-consider-selecting-legal-support',
    type: 'ARTICLE' as const,
    category: 'Business Advisory',
    authorName: 'My Legal Team Editorial',
    authorTitle: 'Business Desk',
    featuredImageUrl: '/images/lawtrades-portrait-2.jpg',
    tags: ['demo-content', 'business-support', 'contracts', 'governance'],
    excerpt:
      'Balancing domain expertise, turnaround speed, and budget predictability when sourcing legal services for growing teams.',
    content: [
      'Before engaging a legal provider, businesses should map out recurring compliance deadlines alongside one-off transactional needs like NDAs, shareholder agreements, or GST registrations.',
      'Looking at provider profiles, verified credentials, and clear scope definitions helps teams compare options objectively and avoid unexpected delays.',
    ].join('\n\n'),
  },
  {
    title: 'Improving Professional Collaboration Through Digital Platforms',
    slug: 'improving-professional-collaboration-digital-platforms',
    type: 'INSIGHT' as const,
    category: 'Operations',
    authorName: 'My Legal Team Research',
    authorTitle: 'Operations Desk',
    featuredImageUrl: '/images/hero-consultation.jpg',
    tags: ['demo-content', 'collaboration', 'workspace', 'documents'],
    excerpt:
      'How centralized messaging, role-based access, and structured document exchanges reduce friction between clients and legal teams.',
    content: [
      'Effective collaboration depends on context. When client messages, uploaded documents, quotations, and status updates are linked directly to a single service booking, nothing falls through the cracks.',
      'Role-based dashboards ensure customers, legal team members, and administrators each see the exact tools and records they need.',
    ].join('\n\n'),
  },
  {
    title: 'A Better Way to Discover Professional Legal Services',
    slug: 'better-way-to-discover-professional-legal-services',
    type: 'ANNOUNCEMENT' as const,
    category: 'Platform',
    authorName: 'My Legal Team',
    authorTitle: 'Product Team',
    featuredImageUrl: '/images/lawtrades-portrait-1.jpg',
    tags: ['demo-content', 'announcement', 'discovery', 'marketplace'],
    excerpt:
      'Introducing organized legal categories, provider directory comparison, and direct booking & quotation workflows on My Legal Team.',
    content: [
      'My Legal Team brings together curated legal service categories and verified service provider profiles in one clean, searchable marketplace.',
      'Customers can browse services, compare providers, request custom quotations, and manage bookings and invoices seamlessly from their workspace.',
    ].join('\n\n'),
  },
  {
    title: 'The Importance of Clear Communication in Legal Engagements',
    slug: 'importance-of-clear-communication-legal-engagements',
    type: 'ARTICLE' as const,
    category: 'Best Practices',
    authorName: 'My Legal Team Editorial',
    authorTitle: 'Client Success',
    featuredImageUrl: '/images/lawtrades-portrait-2.jpg',
    tags: ['demo-content', 'communication', 'milestones', 'client-experience'],
    excerpt:
      'Why timely milestone updates, structured requirement gathering, and clear expectations lead to smoother legal outcomes.',
    content: [
      'Even well-scoped legal work can stall when requirements are unclear. Taking time at intake to share complete context and supporting documents saves days of back-and-forth.',
      'Structured progress updates keep clients informed at every step from initial review through final delivery.',
    ].join('\n\n'),
  },
  {
    title: "Platform Updates and What's New at My Legal Team",
    slug: 'platform-updates-whats-new-at-my-legal-team',
    type: 'ANNOUNCEMENT' as const,
    category: 'Release Notes',
    authorName: 'My Legal Team',
    authorTitle: 'Product & Engineering',
    featuredImageUrl: '/images/hero-consultation.jpg',
    tags: ['demo-content', 'updates', 'pricing', 'workspace'],
    excerpt:
      'Explore our refreshed editorial experience, Service Provider subscription plans, customer feedback portal, and unified invoicing.',
    content: [
      'We are continuously refining My Legal Team to deliver a faster, clearer experience for both clients and legal service providers.',
      'Recent updates include our redesigned brand experience, Service Provider Plans & Pricing overview, enhanced responsiveness across mobile devices, and streamlined feedback collection.',
    ].join('\n\n'),
  },
];

export const SAMPLE_TESTIMONIALS = [
  {
    authorName: 'Sample Client — Startup Founder',
    authorRole: 'Service Discovery (Illustrative Sample)',
    storyTitle: 'Ease of discovering legal services',
    quote:
      'Having legal services organized by clear categories and deliverables made it straightforward to find incorporation and contract support without weeks of guesswork.',
    featured: true,
    order: 1,
    status: 'PUBLISHED' as const,
  },
  {
    authorName: 'Sample Client — Operations Lead',
    authorRole: 'Provider Access (Illustrative Sample)',
    storyTitle: 'Better access to professional service providers',
    quote:
      'Being able to compare multiple legal service providers side by side in one directory helped our team identify specialists suited to our compliance needs.',
    featured: false,
    order: 2,
    status: 'PUBLISHED' as const,
  },
  {
    authorName: 'Sample Client — Business Owner',
    authorRole: 'Enquiries & Messaging (Illustrative Sample)',
    storyTitle: 'Simpler enquiry and communication experience',
    quote:
      'Submitting our requirements once and tracking follow-up messages and documents inside a single workspace kept every stakeholder aligned.',
    featured: false,
    order: 3,
    status: 'PUBLISHED' as const,
  },
  {
    authorName: 'Sample Client — Finance Manager',
    authorRole: 'Pricing Clarity (Illustrative Sample)',
    storyTitle: 'Transparency of service information',
    quote:
      'Seeing fixed-fee packages alongside structured quotation workflows before committing gave us clear budget visibility from the outset.',
    featured: false,
    order: 4,
    status: 'PUBLISHED' as const,
  },
  {
    authorName: 'Sample Provider — Legal Practice Lead',
    authorRole: 'Workspace Experience (Illustrative Sample)',
    storyTitle: 'Convenient platform experience',
    quote:
      'Managing service listings, incoming client requests, documents, and invoices from one structured console saves administrative time every week.',
    featured: false,
    order: 5,
    status: 'PUBLISHED' as const,
  },
  {
    authorName: 'Sample Client — Growing Enterprise',
    authorRole: 'Professional Discovery (Illustrative Sample)',
    storyTitle: 'Improved professional service discovery',
    quote:
      'From trademark filings to employment agreement reviews, discovering specialized providers by practice area made recurring legal support much easier to coordinate.',
    featured: false,
    order: 6,
    status: 'PUBLISHED' as const,
  },
  {
    authorName: 'Sample Draft Entry',
    authorRole: 'Internal Review (Draft)',
    storyTitle: 'Unpublished draft testimonial',
    quote:
      'This draft entry is used to verify that unpublished testimonials remain hidden from public visitors until approved and published by an administrator.',
    featured: false,
    order: 99,
    status: 'DRAFT' as const,
  },
];

let insightsSeedPromise: Promise<{ created: number; skipped: number }> | null = null;
let testimonialsSeedPromise: Promise<{ created: number; skipped: number }> | null = null;

export async function ensureDemoInsightsSeeded(): Promise<{ created: number; skipped: number }> {
  if (mongoose.connection.readyState !== 1) return { created: 0, skipped: 0 };
  const existingCount = await CmsBlogPostModel.countDocuments();
  if (existingCount > 0) return { created: 0, skipped: existingCount };

  if (!insightsSeedPromise) {
    insightsSeedPromise = (async () => {
      let created = 0;
      let skipped = 0;
      for (let i = 0; i < DEMO_ARTICLES.length; i++) {
        const item = DEMO_ARTICLES[i];
        const res = await CmsBlogPostModel.updateOne(
          { slug: item.slug },
          {
            $setOnInsert: {
              ...item,
              status: 'PUBLISHED',
              publishedAt: new Date(Date.now() - i * 3 * 24 * 60 * 60 * 1000),
            },
          },
          { upsert: true }
        );
        if (res.upsertedCount > 0) created++;
        else skipped++;
      }
      return { created, skipped };
    })().finally(() => {
      insightsSeedPromise = null;
    });
  }
  return insightsSeedPromise;
}

export async function ensureDemoTestimonialsSeeded(): Promise<{ created: number; skipped: number }> {
  if (mongoose.connection.readyState !== 1) return { created: 0, skipped: 0 };
  const existingCount = await CmsTestimonialModel.countDocuments();
  if (existingCount > 0) return { created: 0, skipped: existingCount };

  if (!testimonialsSeedPromise) {
    testimonialsSeedPromise = (async () => {
      let created = 0;
      let skipped = 0;
      for (let i = 0; i < SAMPLE_TESTIMONIALS.length; i++) {
        const item = SAMPLE_TESTIMONIALS[i];
        const res = await CmsTestimonialModel.updateOne(
          { storyTitle: item.storyTitle },
          {
            $setOnInsert: {
              ...item,
              publishedAt:
                item.status === 'PUBLISHED'
                  ? new Date(Date.now() - i * 24 * 60 * 60 * 1000)
                  : undefined,
            },
          },
          { upsert: true }
        );
        if (res.upsertedCount > 0) created++;
        else skipped++;
      }
      return { created, skipped };
    })().finally(() => {
      testimonialsSeedPromise = null;
    });
  }
  return testimonialsSeedPromise;
}

const DEFAULT_PRICING_PLANS = [
  {
    planKey: 'basic',
    name: 'Basic',
    monthlyPrice: 'Free',
    yearlyPrice: 'Free',
    billingOptions: 'BOTH' as const,
    description: 'For individuals and newly registered providers.',
    features: [
      '1 account administrator',
      'Basic organisation workspace',
      'Basic account management',
      'Onboarding and verification workflow',
      'Standard notifications',
    ],
    ctaLabel: 'Get Started Free',
    ctaHref: '/auth/signup?role=PROVIDER',
    highlighted: false,
    isEnabled: true,
    displayOrder: 1,
    disconnectedNote: false,
  },
  {
    planKey: 'starter',
    name: 'Starter',
    monthlyPrice: '₹799',
    yearlyPrice: '₹7,990',
    monthlyPeriod: '/month',
    yearlyPeriod: '/year',
    billingOptions: 'BOTH' as const,
    description: 'For small providers and teams.',
    features: [
      'Up to 3 team members',
      '10 GB document storage',
      'Basic workflow and appointment management',
      'Quotation and invoice records',
      'Basic activity history',
      'Email support',
    ],
    ctaLabel: 'Buy Now',
    highlighted: false,
    isEnabled: true,
    displayOrder: 2,
    disconnectedNote: true,
  },
  {
    planKey: 'professional',
    name: 'Professional',
    monthlyPrice: '₹1,499',
    yearlyPrice: '₹14,990',
    monthlyPeriod: '/month',
    yearlyPeriod: '/year',
    billingOptions: 'BOTH' as const,
    description: 'For growing firms.',
    features: [
      'Up to 10 team members',
      '50 GB document storage',
      'Advanced workflow management',
      'Team collaboration tools',
      'Detailed operational reports',
      'Appointment and calendar management',
      'Advanced quotation and invoice records',
      'Priority support',
    ],
    ctaLabel: 'Buy Now',
    highlighted: true,
    isEnabled: true,
    displayOrder: 3,
    disconnectedNote: true,
  },
  {
    planKey: 'business',
    name: 'Business',
    monthlyPrice: '₹2,999',
    yearlyPrice: '₹29,990',
    monthlyPeriod: '/month',
    yearlyPeriod: '/year',
    billingOptions: 'BOTH' as const,
    description: 'For established firms and organisations.',
    features: [
      'Up to 25 team members',
      '100 GB document storage',
      'Multiple office/workspace management',
      'Advanced role and permission management',
      'Audit and activity logs',
      'Advanced reports and data exports',
      'Priority support and onboarding',
    ],
    ctaLabel: 'Buy Now',
    highlighted: false,
    isEnabled: true,
    displayOrder: 4,
    disconnectedNote: true,
  },
  {
    planKey: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: 'Custom',
    yearlyPrice: 'Custom',
    billingOptions: 'CUSTOM' as const,
    description: 'For larger organisations with tailored requirements.',
    features: [
      'Custom team capacity and storage',
      'Custom integrations',
      'Dedicated onboarding',
      'Advanced organisational controls',
      'Dedicated support and service agreement',
    ],
    ctaLabel: 'Contact Sales',
    highlighted: false,
    isEnabled: true,
    displayOrder: 5,
    disconnectedNote: true,
  },
];

let pricingSeedPromise: Promise<void> | null = null;

export async function ensureDefaultPricingPlansSeeded(): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  const existingCount = await CmsPricingPlanModel.countDocuments();
  if (existingCount > 0) return;

  if (!pricingSeedPromise) {
    pricingSeedPromise = (async () => {
      for (const plan of DEFAULT_PRICING_PLANS) {
        await CmsPricingPlanModel.updateOne(
          { planKey: plan.planKey },
          { $setOnInsert: plan },
          { upsert: true }
        );
      }
    })().finally(() => {
      pricingSeedPromise = null;
    });
  }
  await pricingSeedPromise;
}
