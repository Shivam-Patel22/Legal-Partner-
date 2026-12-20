import { connectDB } from '../config/db.js';
import { CmsTestimonialModel } from '../models/cms.model.js';
import { logger } from '../utils/logger.js';

const SAMPLE_TESTIMONIALS = [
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

async function seedDemoTestimonials() {
  await connectDB();
  let created = 0;
  let skipped = 0;

  for (let i = 0; i < SAMPLE_TESTIMONIALS.length; i++) {
    const item = SAMPLE_TESTIMONIALS[i];
    const existing = await CmsTestimonialModel.findOne({ storyTitle: item.storyTitle }).lean();
    if (existing) {
      skipped++;
      continue;
    }
    await CmsTestimonialModel.create({
      ...item,
      publishedAt: item.status === 'PUBLISHED' ? new Date(Date.now() - i * 86400000) : undefined,
    });
    created++;
  }

  logger.info('Demo testimonials seed completed', {
    context: { created, skipped, total: SAMPLE_TESTIMONIALS.length },
  });
  process.exit(0);
}

seedDemoTestimonials().catch((err) => {
  logger.error('Failed to seed demo testimonials', { err });
  process.exit(1);
});
