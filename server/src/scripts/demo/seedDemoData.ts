import mongoose from 'mongoose';
import { hashPassword } from '../../utils/crypto.js';
import { encryptString } from '../../utils/crypto.js';
import { UserModel } from '../../models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../../models/company.model.js';
import { ServiceCategoryModel, ServiceSubcategoryModel } from '../../models/serviceCategory.model.js';
import { ServiceListingModel } from '../../models/serviceListing.model.js';
import { BookingModel, QuotationModel, BookingStatus } from '../../models/booking.model.js';
import { ConversationModel } from '../../models/conversation.model.js';
import { MessageModel } from '../../models/message.model.js';
import { NotificationModel } from '../../models/notification.model.js';

export const DEMO_EMAIL_REGEX = /@(legalpartner\.example\.com|demo\.legalpartner\.local)$/i;
export const DEMO_SLUG_REGEX = /-demo$/i;
export const DEMO_BOOKING_REGEX = /^LP-DEMO-BK-/;

interface SeedCounts {
  users: number;
  companies: number;
  services: number;
  bookings: number;
  quotations: number;
  conversations: number;
  messages: number;
  notifications: number;
}

export async function seedDemoUsers() {
  const adminPasswordHash = await hashPassword(process.env.DEMO_ADMIN_PASSWORD || 'Admin123!');
  const demoPasswordHash = await hashPassword(process.env.DEMO_USER_PASSWORD || 'Demo123!');

  const specs = [
    {
      email: 'admin@legalpartner.example.com',
      passwordHash: adminPasswordHash,
      role: 'PLATFORM_ADMIN' as const,
      fullName: 'Platform Administrator (DEMO)',
      location: 'Mumbai',
      phone: '+919800000000',
    },
    {
      email: 'customer@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'CUSTOMER' as const,
      fullName: 'Aarav Patel (DEMO Individual)',
      location: 'Ahmedabad',
      phone: '+919800000001',
    },
    {
      email: 'customer2@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'CUSTOMER' as const,
      fullName: 'Neha Sharma (DEMO Startup)',
      companyName: 'KiteScale Labs Pvt Ltd (DEMO)',
      location: 'Bengaluru',
      phone: '+919800000002',
    },
    {
      email: 'customer3@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'CUSTOMER' as const,
      fullName: 'Rajeshwar Iyer (DEMO Enterprise)',
      companyName: 'Indus Manufacturing Corp (DEMO)',
      location: 'Pune',
      phone: '+919800000003',
    },
    {
      email: 'provider1@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'PROVIDER' as const,
      fullName: 'Siddharth Rao (DEMO)',
      companyName: 'Apex Legal Associates (DEMO)',
      location: 'Ahmedabad',
      phone: '+919800000011',
    },
    {
      email: 'provider2@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'PROVIDER' as const,
      fullName: 'Ananya Deshmukh (DEMO)',
      companyName: 'Meridian Law Partners (DEMO)',
      location: 'Mumbai',
      phone: '+919800000012',
    },
    {
      email: 'provider3@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'PROVIDER' as const,
      fullName: 'Vikramaditya Sen (DEMO)',
      companyName: 'Crestline Corporate Legal (DEMO)',
      location: 'Bengaluru',
      phone: '+919800000013',
    },
    {
      email: 'provider4@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'PROVIDER' as const,
      fullName: 'Kavita Krishnan (DEMO)',
      companyName: 'Veritas Business Law (DEMO)',
      location: 'Pune',
      phone: '+919800000014',
    },
    {
      email: 'provider5@legalpartner.example.com',
      passwordHash: demoPasswordHash,
      role: 'PROVIDER' as const,
      fullName: 'Nikhil Malhotra (DEMO)',
      companyName: 'Sterling Legal Consultants (DEMO)',
      location: 'Delhi',
      phone: '+919800000015',
    },
  ];

  const byEmail = new Map<string, mongoose.Types.ObjectId>();
  let count = 0;
  for (const s of specs) {
    const doc = await UserModel.findOneAndUpdate(
      { email: s.email },
      {
        $set: {
          passwordHash: s.passwordHash,
          role: s.role,
          fullName: s.fullName,
          companyName: s.companyName,
          location: s.location,
          phone: s.phone,
          isActive: true,
          isSuspended: false,
        },
      },
      { upsert: true, new: true }
    );
    byEmail.set(s.email, doc._id);
    count++;
  }
  return { byEmail, count };
}

export async function seedDemoCompanies(userByEmail: Map<string, mongoose.Types.ObjectId>) {
  const companySpecs = [
    {
      slug: 'apex-legal-associates-demo',
      name: 'Apex Legal Associates (DEMO)',
      ownerEmail: 'provider1@legalpartner.example.com',
      legalEntityType: 'Law Firm / LLP',
      yearEstablished: 2016,
      city: 'Ahmedabad',
      stateProvince: 'Gujarat',
      locations: ['Ahmedabad', 'Gandhinagar', 'Mumbai'],
      practiceAreas: ['Corporate & Commercial Law', 'Company Registration', 'Contract Drafting', 'Startup Advisory'],
      teamSize: '11–50',
      verificationStatus: 'VERIFIED' as const,
      contactEmail: 'contact.apex@legalpartner.example.com',
      website: 'https://apex-demo.example.com',
      phone: '+917900000101',
    },
    {
      slug: 'meridian-law-partners-demo',
      name: 'Meridian Law Partners (DEMO)',
      ownerEmail: 'provider2@legalpartner.example.com',
      legalEntityType: 'Partnership Firm',
      yearEstablished: 2014,
      city: 'Mumbai',
      stateProvince: 'Maharashtra',
      locations: ['Mumbai', 'Pune'],
      practiceAreas: ['Intellectual Property', 'Trademark Registration', 'Data Protection', 'Contract Drafting'],
      teamSize: '11–50',
      verificationStatus: 'VERIFIED' as const,
      contactEmail: 'contact.meridian@legalpartner.example.com',
      website: 'https://meridian-demo.example.com',
      phone: '+912200000102',
    },
    {
      slug: 'crestline-corporate-legal-demo',
      name: 'Crestline Corporate Legal (DEMO)',
      ownerEmail: 'provider3@legalpartner.example.com',
      legalEntityType: 'Private Limited Company',
      yearEstablished: 2018,
      city: 'Bengaluru',
      stateProvince: 'Karnataka',
      locations: ['Bengaluru', 'Delhi', 'Pune'],
      practiceAreas: ['Taxation & GST', 'Regulatory Compliance', 'Employment & Labour Law'],
      teamSize: '11–50',
      verificationStatus: 'VERIFIED' as const,
      contactEmail: 'contact.crestline@legalpartner.example.com',
      website: 'https://crestline-demo.example.com',
      phone: '+918000000103',
    },
    {
      slug: 'veritas-business-law-demo',
      name: 'Veritas Business Law (DEMO)',
      ownerEmail: 'provider4@legalpartner.example.com',
      legalEntityType: 'Law Firm / LLP',
      yearEstablished: 2020,
      city: 'Pune',
      stateProvince: 'Maharashtra',
      locations: ['Pune', 'Mumbai'],
      practiceAreas: ['Employment & Labour Law', 'Litigation & Dispute Resolution'],
      teamSize: '2–10',
      verificationStatus: 'SUBMITTED' as const,
      contactEmail: 'contact.veritas@legalpartner.example.com',
      website: 'https://veritas-demo.example.com',
      phone: '+912000000104',
    },
    {
      slug: 'sterling-legal-consultants-demo',
      name: 'Sterling Legal Consultants (DEMO)',
      ownerEmail: 'provider5@legalpartner.example.com',
      legalEntityType: 'Legal Consultancy',
      yearEstablished: 2019,
      city: 'Delhi',
      stateProvince: 'Delhi NCR',
      locations: ['Delhi', 'Ahmedabad'],
      practiceAreas: ['Real Estate & Property Law', 'Banking & Finance', 'Insolvency & Bankruptcy'],
      teamSize: '2–10',
      verificationStatus: 'UNDER_REVIEW' as const,
      contactEmail: 'contact.sterling@legalpartner.example.com',
      website: 'https://sterling-demo.example.com',
      phone: '+911100000105',
    },
  ];

  const bySlug = new Map<string, { companyId: mongoose.Types.ObjectId; ownerId: mongoose.Types.ObjectId; verified: boolean }>();
  let count = 0;

  for (const c of companySpecs) {
    const ownerId = userByEmail.get(c.ownerEmail);
    if (!ownerId) continue;

    const company = await CompanyModel.findOneAndUpdate(
      { slug: c.slug },
      {
        $set: {
          name: c.name,
          slug: c.slug,
          legalEntityType: c.legalEntityType,
          registrationNumber: `DEMO-REG-${c.yearEstablished}`,
          yearEstablished: c.yearEstablished,
          registrationCountry: 'India',
          registeredAddress: `100 Commercial Plaza, ${c.city}, ${c.stateProvince}`,
          introduction: `[DEMO DATA] ${c.practiceAreas.slice(0, 2).join(' & ')} specialists based in ${c.city}.`,
          description: `[DEMO DATA] Fictional legal service provider (${c.name}) seeded for marketplace testing.`,
          headquarters: c.city,
          primaryOfficeAddress: `100 Commercial Plaza, ${c.city}, ${c.stateProvince}`,
          city: c.city,
          stateProvince: c.stateProvince,
          country: 'India',
          locations: c.locations,
          contactEmail: c.contactEmail,
          contactPhone: c.phone,
          website: c.website,
          authorizedRepresentative: {
            name: c.name.replace(' (DEMO)', ' Representative'),
            title: 'Managing Partner',
            email: c.ownerEmail,
          },
          practiceAreas: c.practiceAreas,
          teamSize: c.teamSize,
          yearsExperience: 2026 - c.yearEstablished,
          profileCompletion: 100,
          onboardingStep: 4,
          verificationStatus: c.verificationStatus,
          verifiedAt: c.verificationStatus === 'VERIFIED' ? new Date() : undefined,
          ownerId,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );

    await Promise.all([
      UserModel.updateOne({ _id: ownerId }, { companyId: company._id, companyName: c.name }),
      CompanyMembershipModel.findOneAndUpdate(
        { companyId: company._id, userId: ownerId },
        { $setOnInsert: { companyId: company._id, userId: ownerId, role: 'OWNER', title: 'Managing Partner', status: 'ACTIVE' } },
        { upsert: true }
      ),
    ]);

    bySlug.set(c.slug, { companyId: company._id, ownerId, verified: c.verificationStatus === 'VERIFIED' });
    count++;
  }

  return { bySlug, count };
}

export async function seedDemoServices(
  companyBySlug: Map<string, { companyId: mongoose.Types.ObjectId; ownerId: mongoose.Types.ObjectId; verified: boolean }>
) {
  const cats = await ServiceCategoryModel.find().lean();
  const subs = await ServiceSubcategoryModel.find().lean();
  const catMap = new Map(cats.map((c) => [c.slug, c._id]));
  const subMap = new Map(subs.map((s) => [s.slug, s._id]));

  const specs: Array<{
    slug: string;
    title: string;
    companySlug: string;
    catSlug: string;
    subSlug?: string;
    pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
    price?: number;
    days: number;
    status: 'ACTIVE' | 'DRAFT' | 'PENDING_APPROVAL';
  }> = [
    // Company 1: Apex Legal Associates (5 services)
    { slug: 'pvt-ltd-registration-demo', title: 'Private Limited Company Registration', companySlug: 'apex-legal-associates-demo', catSlug: 'corporate-commercial-law', subSlug: 'company-registration', pricingModel: 'FIXED', price: 11999, days: 10, status: 'ACTIVE' },
    { slug: 'llp-registration-demo', title: 'LLP Registration & Agreement', companySlug: 'apex-legal-associates-demo', catSlug: 'corporate-commercial-law', subSlug: 'llp-registration', pricingModel: 'FIXED', price: 8999, days: 8, status: 'ACTIVE' },
    { slug: 'shareholder-agreement-drafting-demo', title: 'Shareholder Agreement Drafting', companySlug: 'apex-legal-associates-demo', catSlug: 'corporate-commercial-law', subSlug: 'shareholder-agreements', pricingModel: 'STARTING_FROM', price: 18000, days: 7, status: 'ACTIVE' },
    { slug: 'startup-legal-advisory-demo', title: 'Startup Legal Advisory & ESOP Setup', companySlug: 'apex-legal-associates-demo', catSlug: 'startup-business-advisory', subSlug: 'founder-agreements', pricingModel: 'QUOTATION', days: 7, status: 'ACTIVE' },
    { slug: 'investment-agreement-drafting-demo', title: 'Investment Agreement Drafting (Draft)', companySlug: 'apex-legal-associates-demo', catSlug: 'startup-business-advisory', subSlug: 'investment-agreements', pricingModel: 'QUOTATION', days: 10, status: 'DRAFT' },

    // Company 2: Meridian Law Partners (5 services)
    { slug: 'trademark-registration-demo', title: 'Trademark Registration & Filing', companySlug: 'meridian-law-partners-demo', catSlug: 'intellectual-property', subSlug: 'trademark-registration', pricingModel: 'FIXED', price: 6499, days: 5, status: 'ACTIVE' },
    { slug: 'trademark-search-demo', title: 'Comprehensive Trademark Search', companySlug: 'meridian-law-partners-demo', catSlug: 'intellectual-property', subSlug: 'trademark-search', pricingModel: 'FIXED', price: 2499, days: 2, status: 'ACTIVE' },
    { slug: 'copyright-registration-demo', title: 'Copyright Registration Assistance', companySlug: 'meridian-law-partners-demo', catSlug: 'intellectual-property', subSlug: 'copyright-registration', pricingModel: 'FIXED', price: 4999, days: 6, status: 'ACTIVE' },
    { slug: 'ip-licensing-agreement-demo', title: 'IP Licensing Agreement Drafting', companySlug: 'meridian-law-partners-demo', catSlug: 'intellectual-property', subSlug: 'ip-licensing', pricingModel: 'QUOTATION', days: 6, status: 'ACTIVE' },
    { slug: 'data-protection-advisory-demo', title: 'Data Protection & DPDP Advisory', companySlug: 'meridian-law-partners-demo', catSlug: 'data-protection-technology-law', subSlug: 'data-privacy-advisory', pricingModel: 'STARTING_FROM', price: 14500, days: 7, status: 'PENDING_APPROVAL' },

    // Company 3: Crestline Corporate Legal (5 services)
    { slug: 'gst-registration-assistance-demo', title: 'GST Registration Assistance', companySlug: 'crestline-corporate-legal-demo', catSlug: 'taxation-financial-legal', subSlug: 'gst-registration', pricingModel: 'FIXED', price: 2999, days: 4, status: 'ACTIVE' },
    { slug: 'gst-compliance-advisory-demo', title: 'GST Compliance Advisory', companySlug: 'crestline-corporate-legal-demo', catSlug: 'taxation-financial-legal', subSlug: 'gst-compliance', pricingModel: 'STARTING_FROM', price: 5999, days: 5, status: 'ACTIVE' },
    { slug: 'income-tax-consultation-demo', title: 'Income Tax Legal Consultation', companySlug: 'crestline-corporate-legal-demo', catSlug: 'taxation-financial-legal', subSlug: 'income-tax-advisory', pricingModel: 'FIXED', price: 3499, days: 2, status: 'ACTIVE' },
    { slug: 'tax-notice-assistance-demo', title: 'Tax Notice & Assessment Assistance', companySlug: 'crestline-corporate-legal-demo', catSlug: 'taxation-financial-legal', subSlug: 'tax-notices', pricingModel: 'QUOTATION', days: 7, status: 'ACTIVE' },
    { slug: 'corporate-compliance-advisory-demo', title: 'Corporate Compliance & ROC Review', companySlug: 'crestline-corporate-legal-demo', catSlug: 'regulatory-compliance', subSlug: 'corporate-compliance', pricingModel: 'STARTING_FROM', price: 9500, days: 7, status: 'ACTIVE' },

    // Company 4: Veritas Business Law (5 services - pending company verification)
    { slug: 'nda-drafting-demo', title: 'NDA Drafting (Mutual & One-Way)', companySlug: 'veritas-business-law-demo', catSlug: 'contract-agreement-services', subSlug: 'nda-preparation', pricingModel: 'FIXED', price: 2499, days: 2, status: 'PENDING_APPROVAL' },
    { slug: 'employment-agreement-demo', title: 'Employment Agreement Drafting', companySlug: 'veritas-business-law-demo', catSlug: 'employment-labour-law', subSlug: 'employment-contract-drafting', pricingModel: 'FIXED', price: 4999, days: 4, status: 'PENDING_APPROVAL' },
    { slug: 'commercial-contract-review-demo', title: 'Commercial Contract Review', companySlug: 'veritas-business-law-demo', catSlug: 'contract-agreement-services', subSlug: 'contract-review', pricingModel: 'QUOTATION', days: 4, status: 'DRAFT' },
    { slug: 'vendor-agreement-drafting-demo', title: 'Vendor Agreement Drafting', companySlug: 'veritas-business-law-demo', catSlug: 'contract-agreement-services', subSlug: 'vendor-agreements', pricingModel: 'FIXED', price: 5999, days: 4, status: 'PENDING_APPROVAL' },
    { slug: 'labour-law-compliance-demo', title: 'Labour Law Compliance Audit', companySlug: 'veritas-business-law-demo', catSlug: 'employment-labour-law', subSlug: 'labour-law-compliance', pricingModel: 'STARTING_FROM', price: 8500, days: 6, status: 'PENDING_APPROVAL' },

    // Company 5: Sterling Legal Consultants (5 services - under review company)
    { slug: 'legal-notice-drafting-demo', title: 'Legal Notice Drafting & Dispatch', companySlug: 'sterling-legal-consultants-demo', catSlug: 'litigation-dispute-resolution', subSlug: 'legal-notices', pricingModel: 'FIXED', price: 3999, days: 3, status: 'PENDING_APPROVAL' },
    { slug: 'property-agreement-review-demo', title: 'Property Agreement & Sale Deed Review', companySlug: 'sterling-legal-consultants-demo', catSlug: 'real-estate-property-law', subSlug: 'property-documentation', pricingModel: 'QUOTATION', days: 5, status: 'PENDING_APPROVAL' },
    { slug: 'commercial-dispute-consultation-demo', title: 'Commercial Dispute Consultation', companySlug: 'sterling-legal-consultants-demo', catSlug: 'litigation-dispute-resolution', subSlug: 'dispute-resolution-advisory', pricingModel: 'FIXED', price: 4500, days: 2, status: 'DRAFT' },
    { slug: 'corporate-legal-consultation-demo', title: 'Corporate Legal Consultation', companySlug: 'sterling-legal-consultants-demo', catSlug: 'corporate-commercial-law', subSlug: 'corporate-governance', pricingModel: 'FIXED', price: 3999, days: 2, status: 'PENDING_APPROVAL' },
    { slug: 'regulatory-compliance-review-demo', title: 'Regulatory Compliance Review', companySlug: 'sterling-legal-consultants-demo', catSlug: 'regulatory-compliance', subSlug: 'compliance-audits', pricingModel: 'QUOTATION', days: 7, status: 'PENDING_APPROVAL' },
  ];

  const bySlug = new Map<string, { serviceId: mongoose.Types.ObjectId; companyId: mongoose.Types.ObjectId; ownerId: mongoose.Types.ObjectId; title: string; pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION'; price?: number }>();
  let count = 0;

  for (const s of specs) {
    const comp = companyBySlug.get(s.companySlug);
    const catId = catMap.get(s.catSlug);
    if (!comp || !catId) continue;

    const doc = await ServiceListingModel.findOneAndUpdate(
      { slug: s.slug },
      {
        $set: {
          companyId: comp.companyId,
          createdBy: comp.ownerId,
          title: s.title,
          slug: s.slug,
          categoryId: catId,
          subcategoryId: s.subSlug ? subMap.get(s.subSlug) : undefined,
          shortDescription: `[DEMO DATA] ${s.title} — illustrative marketplace service listing.`,
          detailedDescription: `[DEMO DATA — Illustrative INR pricing]\n\nComprehensive ${s.title.toLowerCase()} delivered by verified legal specialists with structured milestones.`,
          scopeOfWork: ['Initial consultation & brief review', 'Legal drafting & compliance verification', 'Final delivery'],
          deliverables: ['Drafted legal documentation', 'Summary compliance checklist'],
          customerRequirements: ['Business registration details', 'Authorized signatory ID'],
          requiredDocuments: ['Incorporation / PAN / GST details'],
          pricingModel: s.pricingModel,
          price: s.price,
          currency: 'INR',
          estimatedDeliveryDays: s.days,
          estimatedDeliveryText: `${s.days} business days`,
          status: s.status,
          isFeatured: s.status === 'ACTIVE',
          approvedAt: s.status === 'ACTIVE' ? new Date() : undefined,
        },
      },
      { upsert: true, new: true }
    );

    bySlug.set(s.slug, {
      serviceId: doc._id,
      companyId: comp.companyId,
      ownerId: comp.ownerId,
      title: s.title,
      pricingModel: s.pricingModel,
      price: s.price,
    });
    count++;
  }

  return { bySlug, count };
}

export async function seedDemoBookingsQuotationsAndComms(
  userByEmail: Map<string, mongoose.Types.ObjectId>,
  serviceBySlug: Map<string, { serviceId: mongoose.Types.ObjectId; companyId: mongoose.Types.ObjectId; ownerId: mongoose.Types.ObjectId; title: string; pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION'; price?: number }>
): Promise<Omit<SeedCounts, 'users' | 'companies' | 'services'>> {
  const customerEmails = [
    'customer@legalpartner.example.com',
    'customer2@legalpartner.example.com',
    'customer3@legalpartner.example.com',
  ];

  const bookingSpecs: Array<{
    code: string;
    serviceSlug: string;
    custEmail: string;
    status: BookingStatus;
    summary: string;
    quoteStatus?: 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
    quoteAmount?: number;
    withMessages?: boolean;
  }> = [
    { code: 'LP-DEMO-BK-001', serviceSlug: 'pvt-ltd-registration-demo', custEmail: customerEmails[0], status: 'PENDING', summary: '[DEMO] New Private Limited incorporation in Ahmedabad.', withMessages: true },
    { code: 'LP-DEMO-BK-002', serviceSlug: 'trademark-registration-demo', custEmail: customerEmails[0], status: 'UNDER_REVIEW', summary: '[DEMO] Brand wordmark registration in Class 42.', withMessages: true },
    { code: 'LP-DEMO-BK-003', serviceSlug: 'startup-legal-advisory-demo', custEmail: customerEmails[1], status: 'QUOTATION_SENT', summary: '[DEMO] Founders agreement and ESOP pool advisory.', quoteStatus: 'SENT', quoteAmount: 24000, withMessages: true },
    { code: 'LP-DEMO-BK-004', serviceSlug: 'ip-licensing-agreement-demo', custEmail: customerEmails[1], status: 'AWAITING_CUSTOMER_APPROVAL', summary: '[DEMO] Software IP licensing agreement for SaaS distribution.', quoteStatus: 'SENT', quoteAmount: 19500 },
    { code: 'LP-DEMO-BK-005', serviceSlug: 'tax-notice-assistance-demo', custEmail: customerEmails[2], status: 'ACCEPTED', summary: '[DEMO] GST assessment notice reply and representation.', quoteStatus: 'ACCEPTED', quoteAmount: 28000, withMessages: true },
    { code: 'LP-DEMO-BK-006', serviceSlug: 'gst-registration-assistance-demo', custEmail: customerEmails[0], status: 'IN_PROGRESS', summary: '[DEMO] GST registration for consulting practice.' },
    { code: 'LP-DEMO-BK-007', serviceSlug: 'trademark-search-demo', custEmail: customerEmails[0], status: 'COMPLETED', summary: '[DEMO] Trademark clearance search across Classes 9 and 42.' },
    { code: 'LP-DEMO-BK-008', serviceSlug: 'llp-registration-demo', custEmail: customerEmails[1], status: 'COMPLETED', summary: '[DEMO] LLP formation and partner deed.' },
    { code: 'LP-DEMO-BK-009', serviceSlug: 'copyright-registration-demo', custEmail: customerEmails[2], status: 'CANCELLED', summary: '[DEMO] Software copyright filing (cancelled by customer).' },
    { code: 'LP-DEMO-BK-010', serviceSlug: 'shareholder-agreement-drafting-demo', custEmail: customerEmails[1], status: 'REJECTED', summary: '[DEMO] Custom SHA request declined due to conflict.', quoteStatus: 'REJECTED', quoteAmount: 35000 },
    { code: 'LP-DEMO-BK-011', serviceSlug: 'gst-compliance-advisory-demo', custEmail: customerEmails[2], status: 'IN_PROGRESS', summary: '[DEMO] Quarterly GST reconciliation review.' },
    { code: 'LP-DEMO-BK-012', serviceSlug: 'income-tax-consultation-demo', custEmail: customerEmails[0], status: 'ACCEPTED', summary: '[DEMO] Cross-border SaaS withholding tax consultation.' },
    { code: 'LP-DEMO-BK-013', serviceSlug: 'corporate-compliance-advisory-demo', custEmail: customerEmails[2], status: 'QUOTATION_SENT', summary: '[DEMO] Annual ROC secretarial audit.', quoteStatus: 'EXPIRED', quoteAmount: 16000 },
    { code: 'LP-DEMO-BK-014', serviceSlug: 'pvt-ltd-registration-demo', custEmail: customerEmails[1], status: 'IN_PROGRESS', summary: '[DEMO] Subsidiary incorporation in Pune.' },
    { code: 'LP-DEMO-BK-015', serviceSlug: 'trademark-registration-demo', custEmail: customerEmails[2], status: 'PENDING', summary: '[DEMO] Logo mark filing in Class 7.' },
  ];

  let bookings = 0;
  let quotations = 0;
  let conversations = 0;
  let messages = 0;
  let notifications = 0;

  for (const b of bookingSpecs) {
    const svc = serviceBySlug.get(b.serviceSlug);
    const customerId = userByEmail.get(b.custEmail);
    if (!svc || !customerId) continue;

    let booking = await BookingModel.findOne({ bookingCode: b.code });
    if (booking) {
      if (String(booking.customerId) !== String(customerId)) {
        booking.customerId = customerId;
        booking.companyId = svc.companyId;
        await booking.save();
      }
      if (booking.conversationId) {
        await ConversationModel.updateOne(
          { _id: booking.conversationId },
          {
            $set: {
              'participants.0.userId': customerId,
              'participants.1.userId': svc.ownerId,
              createdBy: customerId,
            },
          }
        );
      }
    }
    if (!booking) {
      booking = await BookingModel.create({
        bookingCode: b.code,
        customerId,
        companyId: svc.companyId,
        serviceId: svc.serviceId,
        pricingModel: svc.pricingModel,
        agreedPrice: b.quoteStatus === 'ACCEPTED' ? b.quoteAmount : svc.price,
        currency: 'INR',
        status: b.status,
        requirementsSummary: b.summary,
        statusHistory: [
          {
            status: b.status,
            changedBy: customerId,
            changedByRole: 'CUSTOMER',
            note: '[DEMO] Seeded booking status',
            changedAt: new Date(),
          },
        ],
        completedAt: b.status === 'COMPLETED' ? new Date() : undefined,
      });
      bookings++;
    }

    if (b.quoteStatus && b.quoteAmount) {
      const existingQuote = await QuotationModel.findOne({ bookingId: booking._id });
      if (!existingQuote) {
        await QuotationModel.create({
          bookingId: booking._id,
          companyId: svc.companyId,
          serviceId: svc.serviceId,
          customerId,
          createdBy: svc.ownerId,
          amount: b.quoteAmount,
          currency: 'INR',
          estimatedDeliveryDays: 7,
          scopeNotes: `[DEMO DATA] Illustrative ${b.quoteStatus.toLowerCase()} quotation for ${svc.title}.`,
          deliverables: ['Legal Deliverable Package'],
          validUntil: b.quoteStatus === 'EXPIRED' ? new Date(Date.now() - 86400000 * 5) : new Date(Date.now() + 86400000 * 14),
          status: b.quoteStatus,
          respondedAt: b.quoteStatus === 'ACCEPTED' || b.quoteStatus === 'REJECTED' ? new Date() : undefined,
        });
        quotations++;
      }
    }

    if (b.withMessages && !booking.conversationId) {
      const [custUser, provUser] = await Promise.all([
        UserModel.findById(customerId).select('fullName email role').lean(),
        UserModel.findById(svc.ownerId).select('fullName email role').lean(),
      ]);
      if (custUser && provUser) {
        const conv = await ConversationModel.create({
          title: `${b.code} · ${svc.title}`,
          bookingId: booking._id,
          companyId: svc.companyId,
          participants: [
            { userId: customerId, role: custUser.role, name: custUser.fullName, email: custUser.email },
            { userId: svc.ownerId, role: provUser.role, name: provUser.fullName, email: provUser.email },
          ],
          createdBy: customerId,
          lastMessagePreview: '[DEMO] Could you confirm the required documents for this filing?',
        });
        booking.conversationId = conv._id;
        await booking.save();
        conversations++;

        await MessageModel.create([
          {
            conversationId: conv._id,
            senderId: customerId,
            senderName: custUser.fullName,
            senderRole: custUser.role,
            encryptedBody: encryptString('[DEMO] Hello, could you confirm which incorporation documents we should upload?'),
          },
          {
            conversationId: conv._id,
            senderId: svc.ownerId,
            senderName: provUser.fullName,
            senderRole: provUser.role,
            encryptedBody: encryptString('[DEMO] Please share director PAN, address proof, and proposed company names.'),
          },
        ]);
        messages += 2;
      }
    }
  }

  // Notifications for primary customer & provider1 (idempotent check by title + userId)
  const primaryCustId = userByEmail.get('customer@legalpartner.example.com');
  const provider1Id = userByEmail.get('provider1@legalpartner.example.com');
  const notifSpecs = [
    ...(primaryCustId
      ? [
          { userId: primaryCustId, type: 'BOOKING_STATUS_UPDATED', title: '[DEMO] Booking LP-DEMO-BK-006 In Progress', message: 'Your GST registration request is now in progress.' },
          { userId: primaryCustId, type: 'SERVICE_COMPLETED', title: '[DEMO] Service Completed (LP-DEMO-BK-007)', message: 'Trademark clearance search report is ready.' },
        ]
      : []),
    ...(provider1Id
      ? [
          { userId: provider1Id, type: 'BOOKING_CREATED', title: '[DEMO] New Booking LP-DEMO-BK-001', message: 'Aarav Patel requested Private Limited Company Registration.' },
          { userId: provider1Id, type: 'QUOTATION_ACCEPTED', title: '[DEMO] Quotation Accepted', message: 'Customer accepted quotation for startup legal advisory.' },
        ]
      : []),
  ];

  for (const n of notifSpecs) {
    const exists = await NotificationModel.findOne({ userId: n.userId, title: n.title });
    if (!exists) {
      await NotificationModel.create({ ...n, link: '/workspace', isRead: false });
      notifications++;
    }
  }

  return { bookings, quotations, conversations, messages, notifications };
}
