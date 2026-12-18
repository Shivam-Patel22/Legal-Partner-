import { getApiBaseUrl } from './api';

export interface CmsSectionItem {
  title: string;
  description: string;
  order: number;
  visible: boolean;
}

export interface CmsHowItWorksItem {
  stepNumber?: string;
  title: string;
  description: string;
  order: number;
  visible: boolean;
}

export interface CmsTeamMember {
  name: string;
  designation: string;
  bio?: string;
  photoUrl?: string;
  order: number;
  visible: boolean;
}

export interface CmsAchievement {
  title: string;
  description: string;
  year?: string;
  order: number;
  visible: boolean;
}

export interface CmsMilestone {
  year: string;
  title: string;
  description: string;
  order: number;
  visible: boolean;
}

export interface CmsPageConfig {
  pageKey: 'home' | 'about' | 'contact';
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt?: string;
  heroEyebrow?: string;
  heroHeading?: string;
  heroDescription?: string;
  companyIntro?: string;
  vision?: string;
  bannerImageUrl?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  serviceHighlights?: CmsSectionItem[];
  usps?: CmsSectionItem[];
  howItWorks?: CmsHowItWorksItem[];
  whyLegalPartner?: CmsSectionItem[];
  eyebrow?: string;
  title?: string;
  intro?: string;
  history?: string;
  journey?: string;
  mission?: string;
  coreValues?: CmsSectionItem[];
  teamMembers?: CmsTeamMember[];
  achievements?: CmsAchievement[];
  milestones?: CmsMilestone[];
  contactEmail?: string;
  contactPhone?: string;
  businessAddress?: string;
  businessHours?: string;
  supportInfo?: string;
  socialLinks?: Array<{ label: string; url: string }>;
}

export interface CmsPageLookup {
  configured: boolean;
  intentionallyUnpublished: boolean;
  page: CmsPageConfig | null;
}

export interface CmsBlogPost {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content?: string;
  type: 'ARTICLE' | 'INSIGHT' | 'NEWS' | 'ANNOUNCEMENT';
  category: string;
  tags: string[];
  featuredImageUrl?: string;
  authorName: string;
  authorTitle?: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedAt?: string;
  updatedAt?: string;
}

export interface CmsJobOpening {
  _id: string;
  title: string;
  slug: string;
  department: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT';
  location: string;
  description: string;
  responsibilities: string[];
  eligibility: string[];
  skills: string[];
  experienceRequired: string;
  deadline?: string;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
  publishedAt?: string;
}

export interface CmsPartner {
  _id: string;
  name: string;
  type: 'CLIENT' | 'PARTNER' | 'ALLIANCE' | 'COLLABORATION';
  description: string;
  logoUrl?: string;
  websiteUrl?: string;
  category?: string;
  order: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export interface CmsTestimonial {
  _id: string;
  authorName: string;
  authorRole?: string;
  companyName?: string;
  storyTitle?: string;
  quote: string;
  rating?: number;
  imageUrl?: string;
  featured: boolean;
  order: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedAt?: string;
}

export interface CmsFaq {
  _id: string;
  question: string;
  answer: string;
  category: string;
  showOnHome: boolean;
  order: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export interface CmsLegalPolicyLookup {
  configured: boolean;
  intentionallyUnpublished: boolean;
  policy: {
    title: string;
    effectiveDate?: string;
    sections: Array<{ heading: string; body: string }>;
    version: number;
    publishedAt?: string;
  } | null;
}

export function getCmsMediaFileUrl(mediaId: string): string {
  return `${getApiBaseUrl()}/cms/media/${mediaId}/file`;
}
