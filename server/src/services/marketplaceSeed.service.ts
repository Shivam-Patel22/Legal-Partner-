import { ServiceCategoryModel, ServiceSubcategoryModel } from '../models/serviceCategory.model.js';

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

export async function ensureDefaultCategoriesSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const existingCount = await ServiceCategoryModel.countDocuments();
    if (existingCount > 0) return;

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
  })().finally(() => {
    seedPromise = null;
  });
  return seedPromise;
}
