export type UserRole =
  | 'SUPER_ADMIN'
  | 'PLATFORM_ADMIN'
  | 'RECRUITER'
  | 'SENIOR_CONSULTANT'
  | 'CONSULTANT'
  | 'RESEARCH_ANALYST'
  | 'ACCOUNT_MANAGER'
  | 'FIRM_USER'
  | 'CANDIDATE'
  | 'COMPLIANCE_OFFICER'
  | 'CUSTOMER'
  | 'PROVIDER'
  | 'PROVIDER_ADMIN'
  | 'PROVIDER_MEMBER'
  | 'LEGAL_CONSULTANT';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  activeRole?: UserRole;
  companyId?: string;
  firmId?: string;
  candidateId?: string;
  phone?: string;
  location?: string;
  isActive?: boolean;
}

export interface ApiError {
  code: string;
  message: string;
  status?: number;
  details?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

export interface LoginResult {
  token?: string;
  user?: AuthUser;
  otpRequired?: boolean;
  challengeId?: string;
  maskedEmail?: string;
  message?: string;
}

export interface LegalServiceItem {
  _id: string;
  slug: string;
  title: string;
  shortDescription?: string;
  description?: string;
  category?: { _id?: string; name?: string; slug?: string } | string;
  company?: { _id?: string; name?: string; slug?: string; isVerified?: boolean };
  priceMin?: number;
  priceMax?: number;
  pricingModel?: string;
  turnaroundDays?: number;
  rating?: number;
}

export interface CompanyItem {
  _id: string;
  slug: string;
  name: string;
  tagline?: string;
  description?: string;
  location?: string;
  isVerified?: boolean;
  practiceAreas?: string[];
  rating?: number;
}

export interface BookingItem {
  _id: string;
  referenceCode?: string;
  status: string;
  serviceTitle?: string;
  service?: { _id: string; title: string; slug?: string };
  company?: { _id: string; name: string; slug?: string };
  customer?: { _id: string; fullName: string; email?: string };
  notes?: string;
  quotedAmount?: number;
  createdAt: string;
}

export interface JobItem {
  _id: string;
  title: string;
  slug?: string;
  location?: string;
  employmentType?: string;
  practiceArea?: string;
  compensationRange?: string;
  companyName?: string;
  company?: { _id: string; name: string };
  description?: string;
  status?: string;
  createdAt?: string;
}

export interface MandateItem {
  _id: string;
  title: string;
  firmName?: string;
  practiceArea?: string;
  geography?: string;
  seniority?: string;
  status: string;
  createdAt?: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
}

export interface InvoiceItem {
  _id: string;
  invoiceNumber?: string;
  amount: number;
  currency?: string;
  status: string;
  dueDate?: string;
  createdAt: string;
}
