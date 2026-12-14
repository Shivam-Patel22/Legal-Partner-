import { ServiceCategoryModel, ServiceSubcategoryModel } from '../models/serviceCategory.model.js';
import { ServiceCatalogueModel } from '../models/serviceCatalogue.model.js';

export interface CategorySeedItem {
  name: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  subcategories: Array<{ name: string; slug: string }>;
}

export const LEGAL_SERVICE_TAXONOMY: CategorySeedItem[] = [
  {
    name: 'Corporate & Commercial Law',
    slug: 'corporate-commercial-law',
    description: 'Incorporation, governance, restructuring, shareholder arrangements, and M&A advisory.',
    icon: 'Building2',
    order: 1,
    subcategories: [
      { name: 'Company Incorporation', slug: 'company-incorporation' },
      { name: 'Company Registration', slug: 'company-registration' },
      { name: 'LLP Registration', slug: 'llp-registration' },
      { name: 'Partnership Registration', slug: 'partnership-registration' },
      { name: 'Corporate Restructuring', slug: 'corporate-restructuring' },
      { name: 'Business Agreements', slug: 'business-agreements' },
      { name: 'Shareholder Agreements', slug: 'shareholder-agreements' },
      { name: 'Merger & Acquisition Advisory', slug: 'merger-acquisition-advisory' },
      { name: 'Corporate Governance', slug: 'corporate-governance' },
      { name: 'Board Documentation', slug: 'board-documentation' },
    ],
  },
  {
    name: 'Contract & Agreement Services',
    slug: 'contract-agreement-services',
    description: 'Drafting, review, and negotiation of commercial contracts, NDAs, and vendor agreements.',
    icon: 'FileSignature',
    order: 2,
    subcategories: [
      { name: 'Contract Drafting', slug: 'contract-drafting' },
      { name: 'Contract Review', slug: 'contract-review' },
      { name: 'NDA Preparation', slug: 'nda-preparation' },
      { name: 'Employment Agreements', slug: 'employment-agreements' },
      { name: 'Vendor Agreements', slug: 'vendor-agreements' },
      { name: 'Partnership Agreements', slug: 'partnership-agreements' },
      { name: 'Service Agreements', slug: 'service-agreements' },
      { name: 'Commercial Lease Agreements', slug: 'commercial-lease-agreements' },
      { name: 'Franchise Agreements', slug: 'franchise-agreements' },
    ],
  },
  {
    name: 'Intellectual Property',
    slug: 'intellectual-property',
    description: 'Trademark registration, copyright protection, patent filing assistance, and IP licensing.',
    icon: 'Lightbulb',
    order: 3,
    subcategories: [
      { name: 'Trademark Registration', slug: 'trademark-registration' },
      { name: 'Trademark Search', slug: 'trademark-search' },
      { name: 'Copyright Registration', slug: 'copyright-registration' },
      { name: 'Patent Filing Assistance', slug: 'patent-filing-assistance' },
      { name: 'IP Assignment Agreements', slug: 'ip-assignment-agreements' },
      { name: 'IP Licensing', slug: 'ip-licensing' },
      { name: 'Trademark Renewal', slug: 'trademark-renewal' },
      { name: 'IP Dispute Advisory', slug: 'ip-dispute-advisory' },
    ],
  },
  {
    name: 'Taxation & Financial Legal Services',
    slug: 'taxation-financial-legal',
    description: 'GST registration, tax advisory, notices, dispute assistance, and financial regulation.',
    icon: 'Receipt',
    order: 4,
    subcategories: [
      { name: 'GST Registration', slug: 'gst-registration' },
      { name: 'GST Compliance', slug: 'gst-compliance' },
      { name: 'GST Legal Advisory', slug: 'gst-legal-advisory' },
      { name: 'Income Tax Advisory', slug: 'income-tax-advisory' },
      { name: 'Tax Notices', slug: 'tax-notices' },
      { name: 'Tax Dispute Assistance', slug: 'tax-dispute-assistance' },
      { name: 'Financial Regulatory Advisory', slug: 'financial-regulatory-advisory' },
    ],
  },
  {
    name: 'Employment & Labour Law',
    slug: 'employment-labour-law',
    description: 'HR policy drafting, employment contracts, POSH compliance, and workplace disputes.',
    icon: 'Users',
    order: 5,
    subcategories: [
      { name: 'Employment Contract Drafting', slug: 'employment-contract-drafting' },
      { name: 'HR Policy Drafting', slug: 'hr-policy-drafting' },
      { name: 'Employee Compliance', slug: 'employee-compliance' },
      { name: 'Labour Law Compliance', slug: 'labour-law-compliance' },
      { name: 'Workplace Policy Advisory', slug: 'workplace-policy-advisory' },
      { name: 'Employment Dispute Assistance', slug: 'employment-dispute-assistance' },
      { name: 'POSH Compliance Advisory', slug: 'posh-compliance-advisory' },
    ],
  },
  {
    name: 'Regulatory & Compliance Services',
    slug: 'regulatory-compliance',
    description: 'Annual ROC filings, corporate compliance audits, licensing, and legal due diligence.',
    icon: 'ShieldCheck',
    order: 6,
    subcategories: [
      { name: 'Corporate Compliance', slug: 'corporate-compliance' },
      { name: 'Annual ROC Filing', slug: 'annual-roc-filing' },
      { name: 'Regulatory Documentation', slug: 'regulatory-documentation' },
      { name: 'Licensing & Permits', slug: 'licensing-permits' },
      { name: 'Legal Due Diligence', slug: 'legal-due-diligence' },
      { name: 'Compliance Audits', slug: 'compliance-audits' },
      { name: 'Industry-Specific Regulatory Advisory', slug: 'industry-regulatory-advisory' },
    ],
  },
  {
    name: 'Litigation & Dispute Resolution',
    slug: 'litigation-dispute-resolution',
    description: 'Commercial litigation, arbitration, mediation, legal notices, and recovery proceedings.',
    icon: 'Gavel',
    order: 7,
    subcategories: [
      { name: 'Commercial Litigation', slug: 'commercial-litigation' },
      { name: 'Civil Disputes', slug: 'civil-disputes' },
      { name: 'Arbitration', slug: 'arbitration' },
      { name: 'Mediation', slug: 'mediation' },
      { name: 'Legal Notices', slug: 'legal-notices' },
      { name: 'Recovery Proceedings', slug: 'recovery-proceedings' },
      { name: 'Dispute Resolution Advisory', slug: 'dispute-resolution-advisory' },
    ],
  },
  {
    name: 'Real Estate & Property Law',
    slug: 'real-estate-property-law',
    description: 'Property due diligence, sale deeds, lease documentation, and real estate advisory.',
    icon: 'Landmark',
    order: 8,
    subcategories: [
      { name: 'Property Documentation', slug: 'property-documentation' },
      { name: 'Lease Agreements', slug: 'lease-agreements' },
      { name: 'Property Due Diligence', slug: 'property-due-diligence' },
      { name: 'Sale Deeds', slug: 'sale-deeds' },
      { name: 'Property Dispute Assistance', slug: 'property-dispute-assistance' },
      { name: 'Real Estate Regulatory Advisory', slug: 'real-estate-regulatory-advisory' },
    ],
  },
  {
    name: 'Data Protection & Technology Law',
    slug: 'data-protection-technology-law',
    description: 'Privacy policies, DPDP/GDPR compliance, SaaS licensing, and cybersecurity legal advisory.',
    icon: 'Lock',
    order: 9,
    subcategories: [
      { name: 'Data Privacy Advisory', slug: 'data-privacy-advisory' },
      { name: 'IT Agreements', slug: 'it-agreements' },
      { name: 'Software Licensing', slug: 'software-licensing' },
      { name: 'Technology Contracts', slug: 'technology-contracts' },
      { name: 'Cybersecurity Legal Compliance', slug: 'cybersecurity-legal-compliance' },
      { name: 'Data Protection Documentation', slug: 'data-protection-documentation' },
    ],
  },
  {
    name: 'Startup & Business Advisory',
    slug: 'startup-business-advisory',
    description: 'Founder agreements, fundraising documentation, ESOPs, and strategic legal consultation.',
    icon: 'Rocket',
    order: 10,
    subcategories: [
      { name: 'Startup Incorporation', slug: 'startup-incorporation' },
      { name: 'Founder Agreements', slug: 'founder-agreements' },
      { name: 'Investment Agreements', slug: 'investment-agreements' },
      { name: 'Fundraising Documentation', slug: 'fundraising-documentation' },
      { name: 'ESOP Documentation', slug: 'esop-documentation' },
      { name: 'Business Legal Consultation', slug: 'business-legal-consultation' },
    ],
  },
  {
    name: 'Banking & Finance Law',
    slug: 'banking-law',
    description: 'Lending documentation, banking regulations, and debt financing legal advisory.',
    icon: 'Banknote',
    order: 11,
    subcategories: [
      { name: 'Loan & Credit Documentation', slug: 'loan-credit-documentation' },
      { name: 'Banking Regulatory Advisory', slug: 'banking-regulatory-advisory' },
    ],
  },
  {
    name: 'Insurance Law',
    slug: 'insurance-law',
    description: 'Policy review, insurance claims advisory, and regulatory compliance for insurers.',
    icon: 'Shield',
    order: 12,
    subcategories: [
      { name: 'Insurance Claim Advisory', slug: 'insurance-claim-advisory' },
      { name: 'Policy Coverage Review', slug: 'policy-coverage-review' },
    ],
  },
  {
    name: 'Competition Law',
    slug: 'competition-law',
    description: 'Antitrust compliance, merger control filings, and fair competition advisory.',
    icon: 'Scale',
    order: 13,
    subcategories: [
      { name: 'Merger Control Filings', slug: 'merger-control-filings' },
      { name: 'Antitrust Compliance', slug: 'antitrust-compliance' },
    ],
  },
  {
    name: 'Environmental Law',
    slug: 'environmental-law',
    description: 'Environmental clearances, ESG regulatory compliance, and sustainability audits.',
    icon: 'Leaf',
    order: 14,
    subcategories: [
      { name: 'Environmental Clearances', slug: 'environmental-clearances' },
      { name: 'ESG Legal Compliance', slug: 'esg-legal-compliance' },
    ],
  },
  {
    name: 'Insolvency & Bankruptcy',
    slug: 'insolvency-bankruptcy',
    description: 'Corporate insolvency resolution, creditor representation, and debt restructuring.',
    icon: 'Briefcase',
    order: 15,
    subcategories: [
      { name: 'IBC Representation', slug: 'ibc-representation' },
      { name: 'Debt Restructuring', slug: 'debt-restructuring' },
    ],
  },
  {
    name: 'Consumer Protection',
    slug: 'consumer-protection',
    description: 'Consumer dispute representation, e-commerce compliance, and product liability advisory.',
    icon: 'UserCheck',
    order: 16,
    subcategories: [
      { name: 'Consumer Complaint Filing', slug: 'consumer-complaint-filing' },
      { name: 'E-Commerce Compliance', slug: 'ecommerce-compliance' },
    ],
  },
  {
    name: 'International Business Law',
    slug: 'international-business-law',
    description: 'Cross-border trade agreements, FEMA/FDI advisory, and international commercial contracts.',
    icon: 'Globe',
    order: 17,
    subcategories: [
      { name: 'Cross-Border Contracts', slug: 'cross-border-contracts' },
      { name: 'FDI & FEMA Advisory', slug: 'fdi-fema-advisory' },
    ],
  },
  {
    name: 'Immigration Legal Services',
    slug: 'immigration-legal-services',
    description: 'Business visas, work permits, corporate mobility, and immigration compliance.',
    icon: 'Plane',
    order: 18,
    subcategories: [
      { name: 'Work Permits & Business Visas', slug: 'work-permits-business-visas' },
      { name: 'Corporate Immigration Compliance', slug: 'corporate-immigration-compliance' },
    ],
  },
];

let seedPromise: Promise<void> | null = null;
let categoriesSeeded = false;

export async function ensureDefaultCategoriesSeeded(): Promise<void> {
  if (categoriesSeeded) return;
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const existingCount = await ServiceCategoryModel.countDocuments();
    if (existingCount > 0) {
      categoriesSeeded = true;
      return;
    }

    for (const cat of LEGAL_SERVICE_TAXONOMY) {
      const createdCat = await ServiceCategoryModel.findOneAndUpdate(
        { slug: cat.slug },
        {
          $setOnInsert: {
            name: cat.name,
            slug: cat.slug,
            description: cat.description,
            icon: cat.icon,
            order: cat.order,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );

      for (let i = 0; i < cat.subcategories.length; i++) {
        const sub = cat.subcategories[i];
        await ServiceSubcategoryModel.findOneAndUpdate(
          { slug: sub.slug },
          {
            $setOnInsert: {
              categoryId: createdCat._id,
              name: sub.name,
              slug: sub.slug,
              order: i + 1,
              isActive: true,
            },
          },
          { upsert: true, new: true }
        );
      }
    }
    categoriesSeeded = true;
  })().finally(() => {
    seedPromise = null;
  });
  return seedPromise;
}

export const PREDEFINED_GLOBAL_SERVICES = [
  {
    title: 'Company Registration and Incorporation',
    slug: 'company-registration',
    categorySlug: 'corporate-commercial-law',
    categoryName: 'Corporate & Commercial Law',
    icon: 'Building2',
    order: 1,
    shortDescription: 'Incorporate a Private Limited company, LLP, or partnership with end-to-end statutory filings.',
    detailedDescription:
      'Complete business incorporation support covering entity structure selection, name reservation, constitutional documents (MOA/AOA or LLP Agreement), director identification, and statutory tax registrations.',
    subServices: [
      'Private Limited Company Registration',
      'LLP Registration',
      'Partnership Registration',
      'Business Incorporation Assistance',
    ],
    scopeOfWork: [
      'Entity structure advisory & name availability check',
      'Drafting of MOA, AOA, or LLP Agreement',
      'Preparation and filing of incorporation forms with MCA/ROC',
      'PAN, TAN, and initial statutory registration support',
    ],
    deliverables: [
      'Certificate of Incorporation',
      'Executed MOA & AOA / LLP Agreement',
      'PAN & TAN allotment confirmation',
    ],
    typicalRequirements: [
      'Director / Partner PAN and identity proofs',
      'Registered office address proof & NOC',
      'Proposed business name options & shareholding split',
    ],
    faqs: [
      {
        question: 'How long does Private Limited or LLP incorporation take?',
        answer: 'Typical timelines range from 7 to 12 business days depending on name approval and document readiness.',
      },
    ],
    seoTitle: 'Company Registration & Incorporation Services | Legal Partner',
    seoDescription: 'Compare verified legal providers for Private Limited, LLP, and Partnership registration on Legal Partner.',
  },
  {
    title: 'Trademark Registration',
    slug: 'trademark-registration',
    categorySlug: 'intellectual-property',
    categoryName: 'Intellectual Property',
    icon: 'Lightbulb',
    order: 2,
    shortDescription: 'Protect your brand name, logo, or slogan with trademark search, filing, and renewal.',
    detailedDescription:
      'Structured brand protection services including comprehensive trademark clearance searches, Nice classification mapping, application filing, objection response guidance, and renewal management.',
    subServices: [
      'Trademark Search',
      'Trademark Application Filing',
      'Trademark Registration Assistance',
      'Trademark Renewal',
    ],
    scopeOfWork: [
      'Identical and phonetic trademark clearance search',
      'Class selection under the Nice Classification',
      'Drafting and filing of TM-A application',
      'Status tracking and examination report guidance',
    ],
    deliverables: [
      'Trademark Search Report',
      'Official TM Application Filing Receipt',
      'Application number for ™ usage',
    ],
    typicalRequirements: [
      'Brand name / logo artwork',
      'Description of goods or services',
      'Applicant details & signed authorization',
    ],
    faqs: [
      {
        question: 'When can I start using the ™ symbol?',
        answer: 'You can typically use the ™ symbol immediately after receiving the official filing receipt.',
      },
    ],
    seoTitle: 'Trademark Registration & Search Services | Legal Partner',
    seoDescription: 'Find verified IP law firms for trademark search, filing, registration, and renewal.',
  },
  {
    title: 'Contract Drafting and Review',
    slug: 'contract-drafting',
    categorySlug: 'contract-agreement-services',
    categoryName: 'Contract & Agreement Services',
    icon: 'FileSignature',
    order: 3,
    shortDescription: 'Custom drafting, redlining, and risk review for business agreements, NDAs, and vendor contracts.',
    detailedDescription:
      'Tailored commercial contract drafting and clause-by-clause legal review to protect intellectual property, limit liability, clarify payment terms, and reduce commercial disputes.',
    subServices: [
      'Business Agreement Drafting',
      'Contract Review',
      'NDA Drafting',
      'Vendor and Partnership Agreements',
    ],
    scopeOfWork: [
      'Commercial requirement & risk intake',
      'Bespoke drafting or redline markup of existing draft',
      'Alignment on indemnity, IP, termination, and jurisdiction clauses',
      'Up to two rounds of revision',
    ],
    deliverables: [
      'Clean execution-ready agreement (DOCX/PDF)',
      'Redlined risk summary (for contract reviews)',
    ],
    typicalRequirements: [
      'Party details and commercial terms',
      'Existing draft document (if requesting review)',
    ],
    faqs: [
      {
        question: 'Are revisions included?',
        answer: 'Most providers include 1–2 revision rounds; confirm exact scope on the provider listing.',
      },
    ],
    seoTitle: 'Contract Drafting & Review Legal Services | Legal Partner',
    seoDescription: 'Book verified legal providers for NDA drafting, vendor agreements, and commercial contract reviews.',
  },
  {
    title: 'GST Registration and Compliance',
    slug: 'gst-compliance',
    categorySlug: 'taxation-financial-legal',
    categoryName: 'Taxation & Financial Legal Services',
    icon: 'Receipt',
    order: 4,
    shortDescription: 'GSTIN registration, ongoing return compliance, and legal advisory on GST notices.',
    detailedDescription:
      'End-to-end Goods and Services Tax legal and compliance support covering new registrations, multi-state GSTIN setup, return filing assistance, and responses to show-cause notices.',
    subServices: [
      'GST Registration Assistance',
      'GST Compliance',
      'GST Return Legal Assistance',
      'GST Notice Advisory',
    ],
    scopeOfWork: [
      'Eligibility & HSN/SAC classification review',
      'GST registration application and ARN tracking',
      'Compliance calendar & notice response drafting',
    ],
    deliverables: [
      'GSTIN Registration Certificate',
      'Written notice reply / compliance summary',
    ],
    typicalRequirements: [
      'Business PAN & incorporation certificate',
      'Principal place of business proof & bank details',
    ],
    faqs: [],
    seoTitle: 'GST Registration & Compliance Services | Legal Partner',
    seoDescription: 'Connect with verified legal and tax providers for GST registration, compliance, and notice advisory.',
  },
  {
    title: 'Corporate Legal Compliance',
    slug: 'corporate-compliance',
    categorySlug: 'regulatory-compliance',
    categoryName: 'Regulatory & Compliance Services',
    icon: 'ShieldCheck',
    order: 5,
    shortDescription: 'Annual ROC filings, corporate governance, statutory registers, and board documentation.',
    detailedDescription:
      'Ongoing corporate secretarial and statutory compliance management for companies and LLPs, ensuring timely annual ROC filings, board resolutions, and clean statutory records.',
    subServices: [
      'Annual ROC Filing Assistance',
      'Corporate Governance',
      'Statutory Compliance Advisory',
      'Company Documentation',
    ],
    scopeOfWork: [
      'Annual compliance health check',
      'Preparation of board/shareholder minutes & resolutions',
      'ROC annual return & financial statement filing assistance',
    ],
    deliverables: [
      'Filed ROC forms & challan receipts',
      'Updated statutory minutes & compliance tracker',
    ],
    typicalRequirements: [
      'CIN / LLPIN and audited financials',
      'Prior year filing records',
    ],
    faqs: [],
    seoTitle: 'Corporate Legal Compliance & ROC Filing | Legal Partner',
    seoDescription: 'Book verified corporate compliance providers for annual ROC filings and governance advisory.',
  },
  {
    title: 'Employment and Labour Law',
    slug: 'employment-labour-law',
    categorySlug: 'employment-labour-law',
    categoryName: 'Employment & Labour Law',
    icon: 'Users',
    order: 6,
    shortDescription: 'Employment contracts, HR policy handbooks, POSH & labour compliance, and dispute advisory.',
    detailedDescription:
      'Comprehensive workplace legal services covering executive and staff employment agreements, employee handbooks, statutory labour law audits, and termination or dispute advisory.',
    subServices: [
      'Employment Agreement Drafting',
      'HR Policy Preparation',
      'Labour Law Compliance',
      'Employee Dispute Advisory',
    ],
    scopeOfWork: [
      'Role-specific employment & confidentiality agreement drafting',
      'HR handbook & workplace policy alignment',
      'Statutory labour law & POSH compliance check',
    ],
    deliverables: [
      'Customizable Employment Agreement templates',
      'HR Policy & Compliance Manual',
    ],
    typicalRequirements: [
      'Headcount and office state(s)',
      'Compensation & IP/non-compete preferences',
    ],
    faqs: [],
    seoTitle: 'Employment & Labour Law Services | Legal Partner',
    seoDescription: 'Engage verified employment law providers for contracts, HR policies, and labour compliance.',
  },
  {
    title: 'Intellectual Property Services',
    slug: 'intellectual-property',
    categorySlug: 'intellectual-property',
    categoryName: 'Intellectual Property',
    icon: 'Scale',
    order: 7,
    shortDescription: 'Copyright registration, patent filing assistance, IP licensing agreements, and portfolio strategy.',
    detailedDescription:
      'Full-spectrum intellectual property protection beyond trademarks, helping creators, software companies, and R&D teams secure copyrights, navigate patent filings, and monetize IP through licensing.',
    subServices: [
      'Copyright Registration Assistance',
      'Patent Filing Assistance',
      'IP Licensing Agreements',
      'Intellectual Property Advisory',
    ],
    scopeOfWork: [
      'IP asset classification & ownership audit',
      'Copyright or provisional/complete patent filing support',
      'IP assignment and licensing agreement drafting',
    ],
    deliverables: [
      'Filing acknowledgment & diary number',
      'Executed IP licensing or assignment agreement',
    ],
    typicalRequirements: [
      'Work samples / technical invention disclosure',
      'Creator / inventor details',
    ],
    faqs: [],
    seoTitle: 'Intellectual Property Legal Services | Legal Partner',
    seoDescription: 'Discover verified IP providers for copyright, patent filing assistance, and IP licensing.',
  },
  {
    title: 'Legal Notice and Dispute Resolution',
    slug: 'legal-notice-dispute-resolution',
    categorySlug: 'litigation-dispute-resolution',
    categoryName: 'Litigation & Dispute Resolution',
    icon: 'Gavel',
    order: 8,
    shortDescription: 'Formal legal notices, commercial dispute advisory, arbitration, and mediation support.',
    detailedDescription:
      'Structured pre-litigation and alternative dispute resolution services including demand/recovery notices, breach of contract responses, arbitration representation, and mediation strategy.',
    subServices: [
      'Legal Notice Drafting',
      'Commercial Dispute Advisory',
      'Arbitration Assistance',
      'Mediation Support',
    ],
    scopeOfWork: [
      'Case & documentary evidence review',
      'Drafting and dispatch of formal legal notice (or reply)',
      'Dispute resolution / arbitration strategy roadmap',
    ],
    deliverables: [
      'Formal Legal Notice & dispatch proof',
      'Written legal opinion & dispute roadmap',
    ],
    typicalRequirements: [
      'Underlying contract, invoices, and correspondence',
      'Counterparty details & claim summary',
    ],
    faqs: [],
    seoTitle: 'Legal Notice & Dispute Resolution Services | Legal Partner',
    seoDescription: 'Book verified legal providers for legal notice drafting, arbitration, and mediation support.',
  },
  {
    title: 'Startup and Business Legal Advisory',
    slug: 'startup-legal-advisory',
    categorySlug: 'startup-business-advisory',
    categoryName: 'Startup & Business Advisory',
    icon: 'Rocket',
    order: 9,
    shortDescription: 'Founder agreements, ESOP documentation, SAFE/SHA review, and fundraising legal support.',
    detailedDescription:
      'Dedicated legal advisory for early-stage and growth startups covering co-founder equity splits, vesting schedules, angel/VC fundraising instruments, and cap-table legal readiness.',
    subServices: [
      'Startup Incorporation Advisory',
      'Founder Agreement Drafting',
      'Investment Agreement Assistance',
      'Fundraising Documentation',
    ],
    scopeOfWork: [
      'Founder equity, vesting, and IP assignment structuring',
      'Term sheet, SAFE, or Shareholders Agreement review',
      'Fundraising closing checklist & diligence prep',
    ],
    deliverables: [
      'Executed Founders Agreement / ESOP policy',
      'Reviewed investment & closing documentation',
    ],
    typicalRequirements: [
      'Cap table & founder split details',
      'Term sheet or investor draft (if fundraising)',
    ],
    faqs: [],
    seoTitle: 'Startup & Business Legal Advisory | Legal Partner',
    seoDescription: 'Find verified startup legal advisors for founder agreements, ESOPs, and fundraising.',
  },
  {
    title: 'Data Protection and Privacy Compliance',
    slug: 'data-protection-privacy',
    categorySlug: 'data-protection-technology-law',
    categoryName: 'Data Protection & Technology Law',
    icon: 'Lock',
    order: 10,
    shortDescription: 'Privacy policies, DPDP/GDPR readiness, Data Processing Agreements, and tech contract review.',
    detailedDescription:
      'Practical privacy and technology law compliance for SaaS, fintech, and digital businesses, including DPDP Act alignment, GDPR-ready Data Processing Agreements, and terms of service.',
    subServices: [
      'Privacy Policy Drafting',
      'Data Protection Advisory',
      'Data Processing Agreements',
      'Technology Contract Review',
    ],
    scopeOfWork: [
      'Data flow & consent mechanism review',
      'Drafting of Privacy Policy, Terms of Service, and DPA',
      'Technology / SaaS vendor contract compliance review',
    ],
    deliverables: [
      'Custom Privacy Policy & DPA',
      'Data protection gap & compliance checklist',
    ],
    typicalRequirements: [
      'Product/platform data collection overview',
      'Target user jurisdictions (India / EU / US)',
    ],
    faqs: [],
    seoTitle: 'Data Protection & Privacy Compliance Services | Legal Partner',
    seoDescription: 'Book verified technology lawyers for privacy policies, DPAs, and DPDP/GDPR compliance.',
  },
];

let catalogueSeedPromise: Promise<void> | null = null;
let catalogueSeeded = false;

export async function ensureDefaultCatalogueSeeded(): Promise<void> {
  if (catalogueSeeded) return;
  if (catalogueSeedPromise) return catalogueSeedPromise;
  catalogueSeedPromise = (async () => {
    await ensureDefaultCategoriesSeeded();
    const existingCatalogueCount = await ServiceCatalogueModel.countDocuments();
    if (existingCatalogueCount >= PREDEFINED_GLOBAL_SERVICES.length) {
      catalogueSeeded = true;
      return;
    }
    const cats = await ServiceCategoryModel.find().select('_id slug').lean();
    const catBySlug = new Map(cats.map((c) => [c.slug, c._id]));

    for (const item of PREDEFINED_GLOBAL_SERVICES) {
      await ServiceCatalogueModel.findOneAndUpdate(
        { slug: item.slug },
        {
          $setOnInsert: {
            title: item.title,
            slug: item.slug,
            categoryId: catBySlug.get(item.categorySlug),
            categoryName: item.categoryName,
            shortDescription: item.shortDescription,
            detailedDescription: item.detailedDescription,
            subServices: item.subServices,
            icon: item.icon,
            typicalRequirements: item.typicalRequirements,
            scopeOfWork: item.scopeOfWork,
            deliverables: item.deliverables,
            faqs: item.faqs,
            status: 'ACTIVE',
            order: item.order,
            seoTitle: item.seoTitle,
            seoDescription: item.seoDescription,
          },
        },
        { upsert: true, new: true }
      );
    }
    catalogueSeeded = true;
  })().finally(() => {
    catalogueSeedPromise = null;
  });
  return catalogueSeedPromise;
}
