import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { hashPasswordSync } from '../utils/crypto.js';
import { UserModel } from '../models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../models/company.model.js';
import { ServiceCategoryModel, ServiceSubcategoryModel } from '../models/serviceCategory.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { BookingModel, QuotationModel, BookingStatus } from '../models/booking.model.js';
import { ensureDefaultCategoriesSeeded } from '../services/marketplaceSeed.service.js';

function assertSafeEnvironment() {
  if (env.isProduction && !process.argv.includes('--force-nonprod')) {
    console.error('[seed:marketplace] Refusing to run in production environment.');
    process.exit(1);
  }
}

const DEMO_CUSTOMERS = [
  {
    email: 'customer.aarav@demo.legalpartner.local',
    fullName: 'Aarav Mehta (DEMO)',
    companyName: 'NovaTech Systems Pvt Ltd (DEMO)',
    location: 'Bengaluru',
    phone: '+919810000001',
  },
  {
    email: 'customer.priya@demo.legalpartner.local',
    fullName: 'Priya Nair (DEMO)',
    companyName: 'GreenLeaf Retail LLP (DEMO)',
    location: 'Mumbai',
    phone: '+919810000002',
  },
  {
    email: 'customer.rohan@demo.legalpartner.local',
    fullName: 'Rohan Kulkarni (DEMO)',
    companyName: 'Vanguard Logistics (DEMO)',
    location: 'Delhi NCR',
    phone: '+919810000003',
  },
];

const DEMO_COMPANIES = [
  {
    slug: 'apex-legal-associates-demo',
    name: 'Apex Legal Associates (DEMO)',
    ownerEmail: 'provider.apex@demo.legalpartner.local',
    ownerName: 'Siddharth Rao (DEMO)',
    headquarters: 'Mumbai',
    locations: ['Mumbai', 'Pune', 'Bengaluru'],
    legalEntityType: 'Law Firm / LLP',
    registrationNumber: 'DEMO-LLP-1001',
    introduction: '[DEMO DATA] Corporate, M&A, and commercial incorporation practice serving high-growth businesses.',
    description: '[DEMO DATA] Fictional sample legal service provider created for marketplace development and testing.',
    practiceAreas: ['Corporate Law', 'Company Registration', 'Contract Drafting', 'Startup Advisory'],
    contactEmail: 'contact@apex-demo.legalpartner.local',
    website: 'https://apex-demo.legalpartner.local',
  },
  {
    slug: 'meridian-law-partners-demo',
    name: 'Meridian Law Partners (DEMO)',
    ownerEmail: 'provider.meridian@demo.legalpartner.local',
    ownerName: 'Ananya Deshmukh (DEMO)',
    headquarters: 'New Delhi',
    locations: ['New Delhi', 'Gurugram', 'Noida'],
    legalEntityType: 'Partnership Firm',
    registrationNumber: 'DEMO-LLP-1002',
    introduction: '[DEMO DATA] Intellectual property, trademark registration, and technology contracts specialists.',
    description: '[DEMO DATA] Fictional sample legal service provider created for marketplace development and testing.',
    practiceAreas: ['Intellectual Property', 'Trademark Registration', 'Data Protection', 'Technology Law'],
    contactEmail: 'contact@meridian-demo.legalpartner.local',
    website: 'https://meridian-demo.legalpartner.local',
  },
  {
    slug: 'crestline-corporate-legal-demo',
    name: 'Crestline Corporate Legal (DEMO)',
    ownerEmail: 'provider.crestline@demo.legalpartner.local',
    ownerName: 'Vikramaditya Sen (DEMO)',
    headquarters: 'Bengaluru',
    locations: ['Bengaluru', 'Hyderabad', 'Chennai'],
    legalEntityType: 'Private Limited Advisory',
    registrationNumber: 'DEMO-REG-1003',
    introduction: '[DEMO DATA] Regulatory compliance, GST advisory, and annual corporate governance retainers.',
    description: '[DEMO DATA] Fictional sample legal service provider created for marketplace development and testing.',
    practiceAreas: ['Taxation and GST', 'Regulatory Compliance', 'Banking and Finance Law'],
    contactEmail: 'contact@crestline-demo.legalpartner.local',
    website: 'https://crestline-demo.legalpartner.local',
  },
  {
    slug: 'veritas-business-law-demo',
    name: 'Veritas Business Law (DEMO)',
    ownerEmail: 'provider.veritas@demo.legalpartner.local',
    ownerName: 'Kavita Krishnan (DEMO)',
    headquarters: 'Chennai',
    locations: ['Chennai', 'Bengaluru'],
    legalEntityType: 'Law Firm / LLP',
    registrationNumber: 'DEMO-LLP-1004',
    introduction: '[DEMO DATA] Employment law, labour compliance, and commercial dispute resolution.',
    description: '[DEMO DATA] Fictional sample legal service provider created for marketplace development and testing.',
    practiceAreas: ['Employment Law', 'Labour Law Compliance', 'Litigation'],
    contactEmail: 'contact@veritas-demo.legalpartner.local',
    website: 'https://veritas-demo.legalpartner.local',
  },
  {
    slug: 'sterling-legal-consultants-demo',
    name: 'Sterling Legal Consultants (DEMO)',
    ownerEmail: 'provider.sterling@demo.legalpartner.local',
    ownerName: 'Nikhil Malhotra (DEMO)',
    headquarters: 'Hyderabad',
    locations: ['Hyderabad', 'Mumbai'],
    legalEntityType: 'Legal Consultancy LLP',
    registrationNumber: 'DEMO-LLP-1005',
    introduction: '[DEMO DATA] Real estate due diligence, commercial leases, and insolvency advisory.',
    description: '[DEMO DATA] Fictional sample legal service provider created for marketplace development and testing.',
    practiceAreas: ['Real Estate Law', 'Insolvency and Bankruptcy', 'Contract Drafting'],
    contactEmail: 'contact@sterling-demo.legalpartner.local',
    website: 'https://sterling-demo.legalpartner.local',
  },
];

const DEMO_SERVICES = [
  {
    slug: 'private-limited-company-registration-demo',
    title: 'Private Limited Company Registration',
    companySlug: 'apex-legal-associates-demo',
    categorySlug: 'corporate-commercial-law',
    subSlug: 'company-registration',
    shortDescription: '[DEMO] End-to-end Private Limited company incorporation, DIN, DSC, and MOA/AOA filings.',
    pricingModel: 'FIXED' as const,
    price: 12999,
    days: 10,
  },
  {
    slug: 'llp-incorporation-package-demo',
    title: 'LLP Incorporation & Agreement Package',
    companySlug: 'apex-legal-associates-demo',
    categorySlug: 'corporate-commercial-law',
    subSlug: 'llp-registration',
    shortDescription: '[DEMO] Complete LLP registration with designated partner identification and LLP agreement drafting.',
    pricingModel: 'FIXED' as const,
    price: 9499,
    days: 8,
  },
  {
    slug: 'trademark-registration-filing-demo',
    title: 'Trademark Registration & Clearance Search',
    companySlug: 'meridian-law-partners-demo',
    categorySlug: 'intellectual-property',
    subSlug: 'trademark-registration',
    shortDescription: '[DEMO] Comprehensive trademark search, class selection, and application filing.',
    pricingModel: 'FIXED' as const,
    price: 6999,
    days: 5,
  },
  {
    slug: 'intellectual-property-consultation-demo',
    title: 'Intellectual Property Portfolio Consultation',
    companySlug: 'meridian-law-partners-demo',
    categorySlug: 'intellectual-property',
    subSlug: 'ip-licensing',
    shortDescription: '[DEMO] Strategic advisory on trademark, copyright, and patent protection for growing brands.',
    pricingModel: 'STARTING_FROM' as const,
    price: 4999,
    days: 3,
  },
  {
    slug: 'commercial-contract-drafting-demo',
    title: 'Commercial Contract Drafting',
    companySlug: 'apex-legal-associates-demo',
    categorySlug: 'contract-agreement-services',
    subSlug: 'contract-drafting',
    shortDescription: '[DEMO] Custom MSA, SaaS, or B2B vendor agreement drafted with clear liability and IP clauses.',
    pricingModel: 'STARTING_FROM' as const,
    price: 7500,
    days: 5,
  },
  {
    slug: 'nda-preparation-package-demo',
    title: 'Mutual & One-Way NDA Preparation',
    companySlug: 'meridian-law-partners-demo',
    categorySlug: 'contract-agreement-services',
    subSlug: 'nda-preparation',
    shortDescription: '[DEMO] Tailored non-disclosure agreement for investors, vendors, and enterprise partners.',
    pricingModel: 'FIXED' as const,
    price: 2999,
    days: 2,
  },
  {
    slug: 'commercial-agreement-review-demo',
    title: 'Commercial Agreement Review & Redlining',
    companySlug: 'sterling-legal-consultants-demo',
    categorySlug: 'contract-agreement-services',
    subSlug: 'contract-review',
    shortDescription: '[DEMO] Clause-by-clause risk review and markup for commercial contracts and leases.',
    pricingModel: 'QUOTATION' as const,
    days: 4,
  },
  {
    slug: 'gst-registration-assistance-demo',
    title: 'GST Registration & Filing Assistance',
    companySlug: 'crestline-corporate-legal-demo',
    categorySlug: 'taxation-financial-legal',
    subSlug: 'gst-registration',
    shortDescription: '[DEMO] Complete GSTIN registration, HSN/SAC mapping, and initial compliance setup.',
    pricingModel: 'FIXED' as const,
    price: 3499,
    days: 4,
  },
  {
    slug: 'tax-notice-response-advisory-demo',
    title: 'Tax Notice & Dispute Assistance',
    companySlug: 'crestline-corporate-legal-demo',
    categorySlug: 'taxation-financial-legal',
    subSlug: 'tax-notices',
    shortDescription: '[DEMO] Legal drafting and representation for GST and income tax show-cause notices.',
    pricingModel: 'QUOTATION' as const,
    days: 7,
  },
  {
    slug: 'corporate-roc-compliance-demo',
    title: 'Annual ROC & Corporate Compliance',
    companySlug: 'crestline-corporate-legal-demo',
    categorySlug: 'regulatory-compliance',
    subSlug: 'corporate-compliance',
    shortDescription: '[DEMO] Annual statutory filings, board resolutions, and secretarial compliance check.',
    pricingModel: 'STARTING_FROM' as const,
    price: 11000,
    days: 7,
  },
  {
    slug: 'employment-agreement-drafting-demo',
    title: 'Employment Agreement & Offer Letter Suite',
    companySlug: 'veritas-business-law-demo',
    categorySlug: 'employment-labour-law',
    subSlug: 'employment-contract-drafting',
    shortDescription: '[DEMO] Executive and staff employment contracts with confidentiality and IP assignment.',
    pricingModel: 'FIXED' as const,
    price: 5999,
    days: 4,
  },
  {
    slug: 'posh-labour-compliance-demo',
    title: 'POSH & Labour Law Compliance Audit',
    companySlug: 'veritas-business-law-demo',
    categorySlug: 'employment-labour-law',
    subSlug: 'labour-law-compliance',
    shortDescription: '[DEMO] Workplace policy drafting, IC setup guidance, and statutory labour compliance.',
    pricingModel: 'STARTING_FROM' as const,
    price: 8999,
    days: 6,
  },
  {
    slug: 'legal-notice-drafting-demo',
    title: 'Legal Notice Drafting & Dispatch',
    companySlug: 'veritas-business-law-demo',
    categorySlug: 'litigation-dispute-resolution',
    subSlug: 'legal-notices',
    shortDescription: '[DEMO] Formal legal notice for payment recovery, breach of contract, or IP infringement.',
    pricingModel: 'FIXED' as const,
    price: 4500,
    days: 3,
  },
  {
    slug: 'property-title-due-diligence-demo',
    title: 'Real Estate Title Due Diligence',
    companySlug: 'sterling-legal-consultants-demo',
    categorySlug: 'real-estate-property-law',
    subSlug: 'property-due-diligence',
    shortDescription: '[DEMO] 30-year title search, encumbrance verification, and commercial lease review.',
    pricingModel: 'QUOTATION' as const,
    days: 10,
  },
  {
    slug: 'data-protection-dpdp-advisory-demo',
    title: 'Data Protection & DPDP Compliance Advisory',
    companySlug: 'meridian-law-partners-demo',
    categorySlug: 'data-protection-technology-law',
    subSlug: 'data-privacy-advisory',
    shortDescription: '[DEMO] Privacy policy, DPA drafting, and data governance readiness assessment.',
    pricingModel: 'STARTING_FROM' as const,
    price: 14500,
    days: 7,
  },
  {
    slug: 'startup-legal-fundraising-advisory-demo',
    title: 'Startup Legal & Fundraising Advisory',
    companySlug: 'apex-legal-associates-demo',
    categorySlug: 'startup-business-advisory',
    subSlug: 'founder-agreements',
    shortDescription: '[DEMO] Founders agreement, SAFE/SHA review, and ESOP pool documentation.',
    pricingModel: 'QUOTATION' as const,
    days: 7,
  },
];

async function run() {
  assertSafeEnvironment();
  await connectDB();
  await ensureDefaultCategoriesSeeded();

  const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD || 'LegalPartnerDev2026!';
  const passwordHash = hashPasswordSync(demoPassword);

  // 1. Upsert Demo Customers
  const customerMap = new Map<string, mongoose.Types.ObjectId>();
  for (const cust of DEMO_CUSTOMERS) {
    const user = await UserModel.findOneAndUpdate(
      { email: cust.email },
      {
        $setOnInsert: {
          email: cust.email,
          passwordHash,
          role: 'CUSTOMER',
          fullName: cust.fullName,
          companyName: cust.companyName,
          location: cust.location,
          phone: cust.phone,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
    customerMap.set(cust.email, user._id);
  }

  // 2. Upsert Demo Provider Users & Companies
  const companyMap = new Map<string, { companyId: mongoose.Types.ObjectId; ownerId: mongoose.Types.ObjectId }>();
  for (const comp of DEMO_COMPANIES) {
    const owner = await UserModel.findOneAndUpdate(
      { email: comp.ownerEmail },
      {
        $setOnInsert: {
          email: comp.ownerEmail,
          passwordHash,
          role: 'PROVIDER',
          fullName: comp.ownerName,
          companyName: comp.name,
          location: comp.headquarters,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );

    const company = await CompanyModel.findOneAndUpdate(
      { slug: comp.slug },
      {
        $setOnInsert: {
          name: comp.name,
          slug: comp.slug,
          legalEntityType: comp.legalEntityType,
          registrationNumber: comp.registrationNumber,
          introduction: comp.introduction,
          description: comp.description,
          headquarters: comp.headquarters,
          locations: comp.locations,
          contactEmail: comp.contactEmail,
          website: comp.website,
          authorizedRepresentative: {
            name: comp.ownerName,
            title: 'Managing Partner',
            email: comp.ownerEmail,
          },
          practiceAreas: comp.practiceAreas,
          verificationStatus: 'VERIFIED',
          verifiedAt: new Date(),
          ownerId: owner._id,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );

    if (!owner.companyId) {
      owner.companyId = company._id;
      await owner.save();
    }

    await CompanyMembershipModel.findOneAndUpdate(
      { companyId: company._id, userId: owner._id },
      {
        $setOnInsert: {
          companyId: company._id,
          userId: owner._id,
          role: 'OWNER',
          title: 'Managing Partner',
          status: 'ACTIVE',
        },
      },
      { upsert: true, new: true }
    );

    companyMap.set(comp.slug, { companyId: company._id, ownerId: owner._id });
  }

  // 3. Upsert Demo Service Listings
  const categories = await ServiceCategoryModel.find().lean();
  const subcategories = await ServiceSubcategoryModel.find().lean();
  const catBySlug = new Map(categories.map((c) => [c.slug, c._id]));
  const subBySlug = new Map(subcategories.map((s) => [s.slug, s._id]));

  const serviceMap = new Map<string, { serviceId: mongoose.Types.ObjectId; companyId: mongoose.Types.ObjectId; ownerId: mongoose.Types.ObjectId; pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION'; price?: number }>();

  for (const svc of DEMO_SERVICES) {
    const compInfo = companyMap.get(svc.companySlug);
    const catId = catBySlug.get(svc.categorySlug);
    if (!compInfo || !catId) continue;

    const created = await ServiceListingModel.findOneAndUpdate(
      { slug: svc.slug },
      {
        $setOnInsert: {
          companyId: compInfo.companyId,
          createdBy: compInfo.ownerId,
          title: svc.title,
          slug: svc.slug,
          categoryId: catId,
          subcategoryId: subBySlug.get(svc.subSlug),
          shortDescription: svc.shortDescription,
          detailedDescription: `${svc.shortDescription}\n\n[DEMO DATA] Sample service listing created for marketplace testing and discovery.`,
          scopeOfWork: ['Initial consultation & document review', 'Drafting / filing preparation', 'Final delivery & walkthrough'],
          deliverables: ['Executed legal documentation', 'Compliance checklist'],
          customerRequirements: ['Authorized signatory details', 'Relevant business registration info'],
          requiredDocuments: ['Company incorporation certificate / ID proof'],
          pricingModel: svc.pricingModel,
          price: svc.price,
          currency: 'INR',
          estimatedDeliveryDays: svc.days,
          estimatedDeliveryText: `${svc.days} business days`,
          status: 'ACTIVE',
          isFeatured: true,
          approvedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    serviceMap.set(svc.slug, {
      serviceId: created._id,
      companyId: compInfo.companyId,
      ownerId: compInfo.ownerId,
      pricingModel: svc.pricingModel,
      price: svc.price,
    });
  }

  // 4. Upsert Demo Bookings & Quotations across all lifecycle states
  const custIds = Array.from(customerMap.values());
  const demoBookings: Array<{
    code: string;
    serviceSlug: string;
    custIdx: number;
    status: BookingStatus;
    summary: string;
    quoteStatus?: 'SENT' | 'ACCEPTED' | 'REJECTED';
    quoteAmount?: number;
  }> = [
    {
      code: 'LP-DEMO-BK-001',
      serviceSlug: 'private-limited-company-registration-demo',
      custIdx: 0,
      status: 'PENDING',
      summary: '[DEMO] Incorporating a software services Private Limited entity with 2 directors.',
    },
    {
      code: 'LP-DEMO-BK-002',
      serviceSlug: 'trademark-registration-filing-demo',
      custIdx: 1,
      status: 'UNDER_REVIEW',
      summary: '[DEMO] Class 35 and Class 42 trademark filing for retail brand name.',
    },
    {
      code: 'LP-DEMO-BK-003',
      serviceSlug: 'commercial-agreement-review-demo',
      custIdx: 0,
      status: 'QUOTATION_SENT',
      summary: '[DEMO] Requesting quote for reviewing a 25-page enterprise SaaS master agreement.',
      quoteStatus: 'SENT',
      quoteAmount: 18500,
    },
    {
      code: 'LP-DEMO-BK-004',
      serviceSlug: 'tax-notice-response-advisory-demo',
      custIdx: 2,
      status: 'AWAITING_CUSTOMER_APPROVAL',
      summary: '[DEMO] GST DRC-01 notice assessment and reply drafting.',
      quoteStatus: 'SENT',
      quoteAmount: 24000,
    },
    {
      code: 'LP-DEMO-BK-005',
      serviceSlug: 'startup-legal-fundraising-advisory-demo',
      custIdx: 0,
      status: 'ACCEPTED',
      summary: '[DEMO] Seed round SAFE note review and founder vesting schedule.',
      quoteStatus: 'ACCEPTED',
      quoteAmount: 32000,
    },
    {
      code: 'LP-DEMO-BK-006',
      serviceSlug: 'gst-registration-assistance-demo',
      custIdx: 1,
      status: 'IN_PROGRESS',
      summary: '[DEMO] Multi-state GST registration for e-commerce warehouse.',
    },
    {
      code: 'LP-DEMO-BK-007',
      serviceSlug: 'nda-preparation-package-demo',
      custIdx: 2,
      status: 'COMPLETED',
      summary: '[DEMO] Mutual NDA for logistics partner onboarding.',
    },
    {
      code: 'LP-DEMO-BK-008',
      serviceSlug: 'property-title-due-diligence-demo',
      custIdx: 1,
      status: 'CANCELLED',
      summary: '[DEMO] Commercial warehouse lease due diligence (cancelled after rejected quote).',
      quoteStatus: 'REJECTED',
      quoteAmount: 45000,
    },
  ];

  for (const item of demoBookings) {
    const svc = serviceMap.get(item.serviceSlug);
    const customerId = custIds[item.custIdx];
    if (!svc || !customerId) continue;

    const existingBooking = await BookingModel.findOne({ bookingCode: item.code });
    if (existingBooking) continue;

    const booking = await BookingModel.create({
      bookingCode: item.code,
      customerId,
      companyId: svc.companyId,
      serviceId: svc.serviceId,
      pricingModel: svc.pricingModel,
      agreedPrice: item.quoteStatus === 'ACCEPTED' ? item.quoteAmount : svc.price,
      currency: 'INR',
      status: item.status,
      requirementsSummary: item.summary,
      statusHistory: [
        {
          status: item.status,
          changedBy: customerId,
          changedByRole: 'CUSTOMER',
          note: 'Demo seed booking state',
          changedAt: new Date(),
        },
      ],
      completedAt: item.status === 'COMPLETED' ? new Date() : undefined,
    });

    if (item.quoteStatus && item.quoteAmount) {
      await QuotationModel.create({
        bookingId: booking._id,
        companyId: svc.companyId,
        serviceId: svc.serviceId,
        customerId,
        createdBy: svc.ownerId,
        amount: item.quoteAmount,
        currency: 'INR',
        estimatedDeliveryDays: 7,
        scopeNotes: `[DEMO DATA] Sample ${item.quoteStatus.toLowerCase()} quotation.`,
        deliverables: ['Legal Deliverable Document'],
        status: item.quoteStatus,
        respondedAt: item.quoteStatus !== 'SENT' ? new Date() : undefined,
      });
    }
  }

  console.log('[seed:marketplace] Demo marketplace seed complete (idempotent).');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[seed:marketplace] Error:', err);
  process.exit(1);
});
