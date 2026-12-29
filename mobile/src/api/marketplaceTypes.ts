export interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  serviceCount?: number;
  subcategories?: Array<{ _id: string; name?: string; slug?: string }>;
}

export interface CatalogueService {
  _id: string;
  title: string;
  slug: string;
  categoryName: string;
  shortDescription: string;
  detailedDescription?: string;
  subServices?: string[];
  scopeOfWork?: string[];
  deliverables?: string[];
  typicalRequirements?: string[];
  icon?: string;
  pricingModel?: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency?: string;
  providerCount?: number;
  faqs?: Array<{ question: string; answer: string }>;
}

export interface CompanySummary {
  _id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  headquarters?: string;
  locations?: string[];
  introduction?: string;
  description?: string;
  practiceAreas?: string[];
  legalEntityType?: string;
  registrationNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  verificationStatus?: string;
  verificationNotes?: string;
  verificationDocuments?: Array<{
    title: string;
    documentId?: string;
    fileName?: string;
    uploadedAt?: string;
  }>;
  isActive?: boolean;
  ratingAverage?: number;
  ratingCount?: number;
  authorizedRepresentative?: {
    name: string;
    title: string;
    email: string;
  };
}

export interface ServiceListing {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  listingImageUrl?: string;
  detailedDescription?: string;
  scopeOfWork?: string[];
  deliverables?: string[];
  customerRequirements?: string[];
  requiredDocuments?: string[];
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  estimatedDeliveryDays?: number;
  estimatedDeliveryText?: string;
  status?: string;
  ratingAverage?: number;
  ratingCount?: number;
  bookingCount?: number;
  faqs?: Array<{ question: string; answer: string }>;
  categoryId?: { _id?: string; name: string; slug: string };
  subcategoryId?: { _id?: string; name: string; slug: string };
  companyId?: CompanySummary;
}

export interface BookingRecord {
  _id: string;
  bookingCode: string;
  pricingModel: string;
  agreedPrice?: number;
  currency: string;
  status: string;
  requirementsSummary: string;
  conversationId?: string;
  createdAt: string;
  completedAt?: string;
  statusHistory?: Array<{ status: string; note?: string; changedAt: string }>;
  serviceId?: { _id: string; title: string; slug: string; pricingModel: string; price?: number; currency: string };
  companyId?: { _id: string; name: string; slug: string; headquarters?: string };
  customerId?: { _id: string; fullName: string; email?: string; phone?: string };
}

export interface QuotationRecord {
  _id: string;
  bookingId: string;
  amount: number;
  currency: string;
  estimatedDeliveryDays?: number;
  scopeNotes: string;
  deliverables?: string[];
  status: string;
  createdAt: string;
}

export interface InvoiceRecord {
  _id: string;
  invoiceNumber: string;
  bookingId?: { _id?: string; bookingCode?: string; status?: string } | string;
  serviceName?: string;
  companyId?: { _id?: string; name?: string; slug?: string } | string;
  customerId?: { _id?: string; fullName?: string; email?: string } | string;
  lineItems: Array<{ description: string; quantity?: number; unitPrice?: number; amount: number }>;
  subtotal: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid?: number;
  outstandingAmount?: number;
  currency: string;
  status: string;
  effectiveStatus?: string;
  paymentStatus?: string;
  issuedAt: string;
  dueDate?: string;
  paymentTerms?: string;
  notes?: string;
  providerSnapshot?: { name?: string; address?: string; email?: string; phone?: string; gstin?: string };
  customerSnapshot?: { name?: string; companyName?: string; billingAddress?: string; email?: string; phone?: string; gstin?: string };
}

export interface PaymentRecord {
  _id: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod?: string;
  gateway?: string;
  externalReference?: string;
  receiptNumber?: string;
  notes?: string;
  paidAt?: string;
  createdAt: string;
  invoiceId?: { _id?: string; invoiceNumber?: string } | string;
  bookingId?: { _id?: string; bookingCode?: string } | string;
}

export interface ReviewRecord {
  _id: string;
  bookingId?: string;
  overallRating: number;
  serviceRating: number;
  comment: string;
  status?: string;
  createdAt: string;
  serviceId?: { title: string; slug: string };
  companyId?: { name: string; slug?: string };
  customerId?: { fullName: string };
  providerResponse?: { text: string; respondedAt?: string };
}

export interface DocRecord {
  _id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface NotificationRecord {
  _id: string;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ConversationRecord {
  id?: string;
  _id?: string;
  title: string;
  lastMessagePreview?: string;
  lastMessageAt?: string;
  unreadCount?: number;
}

export interface MessageRecord {
  id?: string;
  _id?: string;
  senderId: string;
  senderName: string;
  text?: string;
  body?: string;
  createdAt: string;
  isOwnMessage?: boolean;
}

export interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  category?: string;
  authorName?: string;
  publishedAt?: string;
  createdAt?: string;
  type?: string;
}

export interface CareerItem {
  _id: string;
  title: string;
  slug: string;
  department?: string;
  employmentType?: string;
  location?: string;
  summary?: string;
  description?: string;
}

export interface PartnerItem {
  _id: string;
  name: string;
  description?: string;
  category?: string;
  website?: string;
}

export interface TestimonialItem {
  _id: string;
  authorName: string;
  authorRole?: string;
  companyName?: string;
  quote: string;
  rating?: number;
}

export interface AdminOverview {
  totalUsers?: number;
  totalCustomers?: number;
  totalProviders?: number;
  pendingProviders?: number;
  verifiedProviders?: number;
  totalServices?: number;
  activeServices?: number;
  totalBookings?: number;
  pendingBookings?: number;
  completedBookings?: number;
  totalInvoiced?: number;
  totalCollected?: number;
}

export interface PlatformUser {
  id?: string;
  _id?: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  isSuspended?: boolean;
  createdAt?: string;
}

export interface ProviderSubscriptionEntitlements {
  isActive: boolean;
  isExpired?: boolean;
  status: string;
  source?: 'PAYMENT' | 'ADMIN_GRANT' | 'DEFAULT';
  planKey: string | null;
  rawPlanKey?: string | null;
  planName: string;
  startDate?: string | null;
  endDate?: string | null;
  enabledFeatures: string[];
  limits?: Record<string, number | null>;
}

export interface PracticeAnalyticsData {
  tasksByStatus: Array<{ _id: string; count: number }>;
  tasksByPriority: Array<{ _id: string; count: number }>;
  followUpsCount: number;
}

export interface TeamWorkloadRow {
  _id: string | null;
  total: number;
  completed: number;
  pending: number;
}

export interface DashboardConfigData {
  visibleWidgets: string[];
  widgetOrder: string[];
}

export interface ScreeningQuestionItem {
  text: string;
  required: boolean;
}

export type RawScreeningQuestion = string | ScreeningQuestionItem;

export interface JobCategory {
  _id: string;
  name: string;
  slug?: string;
}

export interface PublicJob {
  _id: string;
  jobTitle: string;
  jobCategory: string;
  companyName: string;
  companyLogoUrl?: string;
  location: string;
  employmentType: string;
  workMode: string;
  minSalary?: number;
  maxSalary?: number;
  salaryPeriod?: string;
  experienceMin: number;
  experienceMax?: number;
  qualification?: string;
  requiredSkills?: string[];
  numberOfOpenings?: number;
  aboutCompany?: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  additionalInstructions?: string;
  publishedAt?: string;
  applicationDeadline?: string;
  screeningQuestions?: RawScreeningQuestion[];
  status?: string;
}

export interface EmployerJob extends PublicJob {
  status: string;
  applicationCount: number;
  createdAt: string;
}

export interface EmployerJobQuota {
  planKey: string;
  planName: string;
  activeCount: number;
  maxActiveJobs: number | null;
  canPublishMore: boolean;
  canUseScreeningQuestions?: boolean;
}

export interface EmployerApplication {
  _id: string;
  referenceCode: string;
  candidateName: string;
  email: string;
  phone?: string;
  qualification: string;
  experience: string;
  coverLetter?: string;
  applicationStatus: string;
  screeningAnswers?: Array<{ question: string; answer: string }>;
  internalNotes?: Array<{ authorName: string; body: string; createdAt: string }>;
  jobId?: { _id?: string; jobTitle?: string; companyName?: string } | null;
  createdAt: string;
}

export interface EmployerAnalytics {
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  interviewsScheduled: number;
}

export interface CandidateInterview {
  _id: string;
  interviewDate: string;
  interviewTime: string;
  interviewType: string;
  locationOrInstructions: string;
  status: string;
}

export interface EmployerInterview extends CandidateInterview {
  applicationId?: { _id?: string; candidateName?: string; referenceCode?: string } | string;
  jobId?: { _id?: string; jobTitle?: string } | string;
  internalNote?: string;
}

export interface CandidateApplication {
  _id: string;
  referenceCode: string;
  applicationStatus: string;
  coverLetter?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  screeningAnswers?: Array<{ question: string; answer: string }>;
  createdAt: string;
  updatedAt?: string;
  jobId?: {
    jobTitle?: string;
    jobCategory?: string;
    companyName?: string;
    location?: string;
    employmentType?: string;
    workMode?: string;
    status?: string;
  } | null;
  interviews?: CandidateInterview[];
}

export interface AdminJobRow {
  _id: string;
  jobTitle: string;
  companyName: string;
  jobCategory: string;
  status: string;
  reportsCount: number;
  applicationCount: number;
}

export interface SubscriptionTransaction {
  transactionId: string;
  planKey?: string;
  planName?: string;
  billingCycle?: 'monthly' | 'yearly' | string;
  amount: number;
  currency: string;
  status: 'CREATED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | string;
  gateway?: string;
  paidAt?: string;
  createdAt: string;
  periodStart?: string;
  periodEnd?: string;
  invoiceNumber?: string;
}

export interface UserSubscriptionMe {
  planKey?: string;
  planName?: string;
  billingCycle?: string;
  status?: string;
  effectiveStatus?: string;
  source?: 'PAYMENT' | 'ADMIN_GRANT' | 'DEFAULT' | string;
  startDate?: string;
  endDate?: string;
  grantedAt?: string;
  grantNotes?: string;
  lastTransactionId?: string;
}

export interface PracticeTaskComment {
  authorId?: string;
  authorName?: string;
  body: string;
  createdAt: string;
}

export interface PracticeTask {
  _id: string;
  title: string;
  description?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  dueDate?: string;
  assignedTo?: string;
  departmentId?: string;
  comments?: PracticeTaskComment[];
  createdAt?: string;
}

export interface PracticeAppointment {
  _id: string;
  title: string;
  clientName?: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
}

export interface PracticeCalendarData {
  tasks: PracticeTask[];
  appointments: PracticeAppointment[];
}

export interface PracticeFollowUp {
  _id: string;
  clientName?: string;
  enquiryRef?: string;
  description: string;
  followUpDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING' | 'COMPLETED' | 'RESCHEDULED';
}

export interface PracticeBillingLineItem {
  description: string;
  quantity: number;
  rate: number;
  amount?: number;
}

export interface PracticeBillingDoc {
  _id: string;
  docType: 'INVOICE' | 'QUOTATION';
  docNumber: string;
  customerName: string;
  customerEmail?: string;
  customerAddress?: string;
  lineItems: PracticeBillingLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  dueDate?: string;
  notes?: string;
  createdAt?: string;
}

export interface PracticeDocumentTemplate {
  key: string;
  title: string;
  description: string;
  fields: readonly string[];
}

export interface PracticeAuditLog {
  _id: string;
  action: string;
  resource?: string;
  resourceId?: string;
  userEmail?: string;
  actorEmail?: string;
  userRole?: string;
  actorRole?: string;
  status?: string;
  details?: Record<string, unknown>;
  createdAt?: string;
  timestamp?: string;
}

export interface PracticeDepartment {
  _id: string;
  name: string;
  description?: string;
  memberIds?: string[];
  createdAt?: string;
}

export interface PracticeCustomRole {
  _id: string;
  name: string;
  description?: string;
  permissions: string[];
  createdAt?: string;
}

export interface AdminProviderAccount {
  _id: string;
  fullName: string;
  email: string;
  role: string;
  isActive?: boolean;
  isSuspended?: boolean;
  companyName?: string;
  subscription?: {
    planKey?: string;
    planName?: string;
    billingCycle?: string;
    status?: string;
    effectiveStatus?: string;
    source?: string;
    startDate?: string;
    endDate?: string;
    grantNotes?: string;
  } | null;
}

export interface AdminSubscriptionAuditEntry {
  _id: string;
  action: string;
  actorEmail?: string;
  actorRole?: string;
  details?: Record<string, unknown>;
  timestamp?: string;
  status?: string;
}

export interface PricingPlan {
  _id?: string;
  planKey: string;
  name: string;
  description?: string;
  tagline?: string;
  monthlyPrice?: number;
  yearlyPrice?: number;
  currency?: string;
  isEnabled?: boolean;
  isPopular?: boolean;
  isRecommended?: boolean;
  isCustomPricing?: boolean;
  displayOrder?: number;
  features?: string[];
  enabledFeatures?: string[];
  limits?: Record<string, number | null>;
}

export interface PaymentConfig {
  gatewayConfigured: boolean;
  gateway: string;
  currency: string;
  taxRate: number;
  supportEmail: string | null;
}

export interface AdminPaymentTransaction extends SubscriptionTransaction {
  customerName?: string;
  customerEmail?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  totalAmount?: number;
  failureReason?: string;
}
