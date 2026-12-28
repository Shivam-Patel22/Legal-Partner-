'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  LayoutDashboard,
  Building2,
  Briefcase,
  PlusCircle,
  ClipboardList,
  MessageSquare,
  Star,
  Receipt,
  CreditCard,
  Bell,
  LogOut,
  ShieldCheck,
  Send,
  Menu,
  X,
  Upload,
  Settings,
  Scale,
  Video,
  Users,
} from 'lucide-react';
import { AccountProfileSettings } from '@/components/account/AccountProfileSettings';
import { RequirementsAndEngagementsPanel } from '@/components/marketplace/RequirementsAndEngagementsPanel';
import { ConsultationAndWorkshopHubPanel } from '@/components/marketplace/ConsultationAndWorkshopHubPanel';
import { CollaborationHubPanel } from '@/components/marketplace/CollaborationHubPanel';
const PaymentHistoryPanel = dynamic(() =>
  import('@/components/payment/PaymentHistoryPanel').then((m) => m.PaymentHistoryPanel)
);
const SubscriptionWorkspacePanel = dynamic(() =>
  import('@/components/workspace/SubscriptionWorkspacePanel').then((m) => m.SubscriptionWorkspacePanel)
);
const EmployerJobsPanel = dynamic(() =>
  import('@/components/jobs/EmployerJobsPanel').then((m) => m.EmployerJobsPanel)
);
import { apiClient } from '@/lib/api';
import { useRealtime } from '@/lib/useRealtime';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CountUp } from '@/components/reactbits/CountUp';
import { AnimatedList } from '@/components/reactbits/AnimatedList';
import {
  InvoiceDetailModal,
  getDisplayPaymentStatus,
  getInvoiceStatusTone,
  type InvoiceRecord,
  type PaymentRecord,
} from '@/components/marketplace/InvoiceDetailModal';
import type { WizardCompany, WizardService } from './CompanyOnboardingWizard';
import { FirmPerformanceChart } from './FirmPerformanceChart';
import {
  DEFAULT_DASHBOARD_WIDGETS,
  EnterpriseDashboardConfigCard,
  LockedOverviewFeatureCard,
  PracticeAnalyticsSummaryCard,
  TeamWorkloadSummaryCard,
  saveEnterpriseDashboardConfig,
  type DashboardConfigData,
  type PracticeAnalyticsData,
  type ProviderSubscriptionEntitlements,
  type TeamWorkloadRow,
} from './ProviderOverviewEntitlements';

const CompanyOnboardingWizard = dynamic(() =>
  import('./CompanyOnboardingWizard').then((m) => m.CompanyOnboardingWizard)
);

type ProviderTab =
  | 'overview'
  | 'company'
  | 'services'
  | 'add-service'
  | 'bookings'
  | 'clinics'
  | 'team'
  | 'engagements'
  | 'messages'
  | 'reviews'
  | 'invoices'
  | 'subscription'
  | 'jobs'
  | 'notifications'
  | 'account';

interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  role: string;
  companyId?: string;
}

interface CompanyData {
  _id: string;
  name: string;
  slug: string;
  legalEntityType: string;
  registrationNumber?: string;
  introduction?: string;
  description?: string;
  headquarters: string;
  locations: string[];
  contactEmail: string;
  contactPhone?: string;
  website?: string;
  authorizedRepresentative: { name: string; title: string; email: string };
  practiceAreas: string[];
  operatingHours?: string;
  verificationStatus: string;
  verificationNotes?: string;
}

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  subcategories?: Array<{ _id: string; name: string; slug: string }>;
}

interface ServiceItem {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  status: string;
  bookingCount: number;
  categoryId?: { _id: string; name: string };
}

interface ProviderBooking {
  _id: string;
  bookingCode: string;
  status: string;
  pricingModel: string;
  agreedPrice?: number;
  currency: string;
  requirementsSummary: string;
  createdAt: string;
  serviceId?: { title: string };
  customerId?: { fullName: string; email: string; phone?: string };
}

interface ReviewItem {
  _id: string;
  overallRating: number;
  comment: string;
  providerResponse?: { text: string };
  serviceId?: { title: string };
  customerId?: { fullName: string };
}

interface InvoiceItem {
  _id: string;
  invoiceNumber: string;
  totalAmount: number;
  currency: string;
  status: string;
  bookingId?: { bookingCode: string };
}

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  isRead: boolean;
}

interface ConversationItem {
  id?: string;
  _id?: string;
  title: string;
  lastMessagePreview?: string;
  unreadCount?: number;
}

interface MessageItem {
  id?: string;
  _id?: string;
  senderId: string;
  senderName: string;
  text?: string;
  body?: string;
  createdAt?: string;
  isOwnMessage?: boolean;
}

export function ProviderDashboard({
  user,
  onLogout,
}: {
  user: UserInfo;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<ProviderTab>('overview');
  const [displayName, setDisplayName] = useState(user.fullName);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [company, setCompany] = useState<CompanyData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [bookings, setBookings] = useState<ProviderBooking[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [paymentsHistory, setPaymentsHistory] = useState<PaymentRecord[]>([]);
  const [invoiceMetrics, setInvoiceMetrics] = useState({
    totalInvoiced: 0,
    amountReceived: 0,
    outstandingAmount: 0,
    paidCount: 0,
    pendingCount: 0,
    overdueCount: 0,
  });
  const [billingSubTab, setBillingSubTab] = useState<
    'ALL' | 'CREATE' | 'DRAFT' | 'ISSUED' | 'PAID' | 'UNPAID' | 'OVERDUE' | 'PAYMENTS'
  >('ALL');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [invBookingId, setInvBookingId] = useState('');
  const [invItems, setInvItems] = useState<Array<{ description: string; quantity: number; unitPrice: number }>>([
    { description: '', quantity: 1, unitPrice: 0 },
  ]);
  const [invDiscount, setInvDiscount] = useState('0');
  const [invTaxRate, setInvTaxRate] = useState('18');
  const [invDueDate, setInvDueDate] = useState('');
  const [invTerms, setInvTerms] = useState('Due within 14 days of issue');
  const [invNotes, setInvNotes] = useState('');
  const [invProviderGstin, setInvProviderGstin] = useState('');
  const [invCustomerGstin, setInvCustomerGstin] = useState('');
  const [invCreating, setInvCreating] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Company form state
  const [compName, setCompName] = useState('');
  const [legalEntityType, setLegalEntityType] = useState('Law Firm / LLP');
  const [regNumber, setRegNumber] = useState('');
  const [headquarters, setHeadquarters] = useState('');
  const [locationsStr, setLocationsStr] = useState('');
  const [contactEmail, setContactEmail] = useState(user.email);
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [intro, setIntro] = useState('');
  const [description, setDescription] = useState('');
  const [practiceAreasStr, setPracticeAreasStr] = useState('');
  const [repName, setRepName] = useState(user.fullName);
  const [repTitle, setRepTitle] = useState('Managing Partner');
  const [repEmail, setRepEmail] = useState(user.email);
  const [verificationDocName, setVerificationDocName] = useState('');
  const [verificationDocId, setVerificationDocId] = useState('');

  // Add service form state
  const [svcTitle, setSvcTitle] = useState('');
  const [svcCatId, setSvcCatId] = useState('');
  const [svcSubId, setSvcSubId] = useState('');
  const [svcShortDesc, setSvcShortDesc] = useState('');
  const [svcDetailedDesc, setSvcDetailedDesc] = useState('');
  const [svcScopeStr, setSvcScopeStr] = useState('');
  const [svcDeliverablesStr, setSvcDeliverablesStr] = useState('');
  const [svcReqsStr, setSvcReqsStr] = useState('');
  const [svcDocsStr, setSvcDocsStr] = useState('');
  const [svcPricingModel, setSvcPricingModel] = useState<'FIXED' | 'STARTING_FROM' | 'QUOTATION'>('FIXED');
  const [svcPrice, setSvcPrice] = useState('');
  const [svcCurrency, setSvcCurrency] = useState('INR');
  const [svcDeliveryDays, setSvcDeliveryDays] = useState('7');

  // Quotation modal state
  const [quoteBooking, setQuoteBooking] = useState<ProviderBooking | null>(null);
  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteDays, setQuoteDays] = useState('7');
  const [quoteNotes, setQuoteNotes] = useState('');

  // Messaging
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [messageText, setMessageText] = useState('');

  // Subscription entitlements & Overview widgets
  const [subscription, setSubscription] = useState<ProviderSubscriptionEntitlements | null>(null);
  const [practiceAnalytics, setPracticeAnalytics] = useState<PracticeAnalyticsData | null>(null);
  const [practiceAnalyticsLoading, setPracticeAnalyticsLoading] = useState(false);
  const [practiceAnalyticsError, setPracticeAnalyticsError] = useState<string | null>(null);
  const [teamWorkload, setTeamWorkload] = useState<TeamWorkloadRow[]>([]);
  const [teamWorkloadLoading, setTeamWorkloadLoading] = useState(false);
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfigData>({
    visibleWidgets: [...DEFAULT_DASHBOARD_WIDGETS],
    widgetOrder: [...DEFAULT_DASHBOARD_WIDGETS],
  });

  const hasFeature = useCallback(
    (featureKey: string) => Boolean(subscription?.enabledFeatures?.includes(featureKey)),
    [subscription]
  );

  const loadAll = useCallback(async () => {
    await Promise.allSettled([
      apiClient<CompanyData | null>('/companies/me').then((compRes) => {
        if (compRes.success && compRes.data) {
          const c = compRes.data;
          setCompany(c);
          setCompName(c.name || '');
          setLegalEntityType(c.legalEntityType || 'Law Firm / LLP');
          setRegNumber(c.registrationNumber || '');
          setHeadquarters(c.headquarters || '');
          setLocationsStr((c.locations || []).join(', '));
          setContactEmail(c.contactEmail || user.email);
          setContactPhone(c.contactPhone || '');
          setWebsite(c.website || '');
          setIntro(c.introduction || '');
          setDescription(c.description || '');
          setPracticeAreasStr((c.practiceAreas || []).join(', '));
          if (c.authorizedRepresentative) {
            setRepName(c.authorizedRepresentative.name);
            setRepTitle(c.authorizedRepresentative.title);
            setRepEmail(c.authorizedRepresentative.email);
          }
        }
      }),
      apiClient<CategoryItem[]>('/categories').then((catRes) => {
        if (catRes.success && Array.isArray(catRes.data)) {
          setCategories(catRes.data);
          if (catRes.data.length > 0) {
            const firstCatId = catRes.data[0]._id;
            setSvcCatId((prev) => prev || firstCatId);
          }
        }
      }),
      apiClient<ServiceItem[]>('/services/my').then((svcRes) => {
        if (svcRes.success && Array.isArray(svcRes.data)) setServices(svcRes.data);
      }),
      apiClient<ProviderBooking[]>('/bookings/company').then((bkRes) => {
        if (bkRes.success && Array.isArray(bkRes.data)) setBookings(bkRes.data);
      }),
      apiClient<ReviewItem[]>('/reviews/my').then((revRes) => {
        if (revRes.success && Array.isArray(revRes.data)) setReviews(revRes.data);
      }),
      apiClient<{
        items: InvoiceRecord[];
        payments: PaymentRecord[];
        metrics: {
          totalInvoiced: number;
          amountReceived: number;
          outstandingAmount: number;
          paidCount: number;
          pendingCount: number;
          overdueCount: number;
        };
      }>('/invoices/company').then((billRes) => {
        if (billRes.success && billRes.data) {
          setInvoices(billRes.data.items || []);
          setPaymentsHistory(billRes.data.payments || []);
          if (billRes.data.metrics) setInvoiceMetrics(billRes.data.metrics);
        }
      }),
      apiClient<{ items: NotificationItem[]; unreadCount: number }>('/notifications').then((notifRes) => {
        if (notifRes.success && notifRes.data) {
          setNotifications(notifRes.data.items);
          setUnreadCount(notifRes.data.unreadCount);
        }
      }),
      apiClient<ConversationItem[]>('/messages/conversations').then((convRes) => {
        if (convRes.success && Array.isArray(convRes.data)) {
          setConversations(convRes.data);
          if (convRes.data.length > 0) {
            const firstConvId = convRes.data[0].id || convRes.data[0]._id || '';
            if (firstConvId) setActiveConvId((prev) => prev ?? firstConvId);
          }
        }
      }),
      apiClient<{ subscription: ProviderSubscriptionEntitlements }>('/practice/entitlements').then(
        async (entRes) => {
          if (!entRes.success || !entRes.data?.subscription) return;
          const s = entRes.data.subscription;
          setSubscription(s);

          const features = Array.isArray(s.enabledFeatures) ? s.enabledFeatures : [];
          if (features.includes('advancedAnalytics')) {
            setPracticeAnalyticsLoading(true);
            setPracticeAnalyticsError(null);
            try {
              const anRes = await apiClient<PracticeAnalyticsData>('/practice/analytics');
              if (anRes.success && anRes.data) {
                setPracticeAnalytics(anRes.data);
              } else {
                setPracticeAnalytics(null);
                setPracticeAnalyticsError(anRes.error?.message || 'Unable to load practice analytics.');
              }
            } finally {
              setPracticeAnalyticsLoading(false);
            }
          } else {
            setPracticeAnalytics(null);
          }

          if (features.includes('teamWorkload')) {
            setTeamWorkloadLoading(true);
            try {
              const wlRes = await apiClient<TeamWorkloadRow[]>('/practice/team/workload');
              if (wlRes.success && Array.isArray(wlRes.data)) setTeamWorkload(wlRes.data);
              else setTeamWorkload([]);
            } finally {
              setTeamWorkloadLoading(false);
            }
          } else {
            setTeamWorkload([]);
          }

          if (features.includes('customDashboard')) {
            const cfgRes = await apiClient<DashboardConfigData>('/practice/dashboard-config');
            if (cfgRes.success && cfgRes.data) {
              setDashboardConfig({
                visibleWidgets:
                  Array.isArray(cfgRes.data.visibleWidgets) && cfgRes.data.visibleWidgets.length > 0
                    ? cfgRes.data.visibleWidgets
                    : [...DEFAULT_DASHBOARD_WIDGETS],
                widgetOrder:
                  Array.isArray(cfgRes.data.widgetOrder) && cfgRes.data.widgetOrder.length > 0
                    ? cfgRes.data.widgetOrder
                    : [...DEFAULT_DASHBOARD_WIDGETS],
              });
            }
          }
        }
      ),
    ]);
  }, [user.email]);

  const reloadServicesOnly = useCallback(async () => {
    const svcRes = await apiClient<ServiceItem[]>('/services/my');
    if (svcRes.success && Array.isArray(svcRes.data)) {
      setServices(svcRes.data);
    }
  }, []);

  const handleCompanyUpdated = useCallback((updated: WizardCompany) => {
    setCompany(updated as unknown as CompanyData);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useRealtime(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  const loadConversationMessages = useCallback(async (convId: string) => {
    const res = await apiClient<MessageItem[]>(`/messages/conversations/${convId}/messages`);
    if (res.success && Array.isArray(res.data)) {
      setMessages(res.data);
    }
  }, []);

  useEffect(() => {
    if (!activeConvId || tab !== 'messages') return;
    loadConversationMessages(activeConvId);
    const timer = setInterval(() => {
      loadConversationMessages(activeConvId);
    }, 8000);
    return () => clearInterval(timer);
  }, [activeConvId, tab, loadConversationMessages]);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const payload = {
      name: compName.trim(),
      legalEntityType,
      registrationNumber: regNumber.trim() || undefined,
      headquarters: headquarters.trim(),
      locations: locationsStr.split(',').map((s) => s.trim()).filter(Boolean),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim() || undefined,
      website: website.trim() || undefined,
      introduction: intro.trim() || undefined,
      description: description.trim() || undefined,
      practiceAreas: practiceAreasStr.split(',').map((s) => s.trim()).filter(Boolean),
      authorizedRepresentative: { name: repName.trim(), title: repTitle.trim(), email: repEmail.trim() },
    };

    const res = company
      ? await apiClient<CompanyData>('/companies/me', { method: 'PATCH', body: JSON.stringify(payload) })
      : await apiClient<CompanyData>('/companies', { method: 'POST', body: JSON.stringify(payload) });

    if (res.success) {
      setFeedback('Company profile saved.');
      await loadAll();
    } else {
      setFeedback(res.error?.message || 'Failed to save company profile.');
    }
  };

  const handleUploadVerificationDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await apiClient<{ _id: string; fileName: string }>('/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: `Verification: ${file.name}`,
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          contentBase64: String(reader.result || ''),
          visibility: 'ADMIN_VERIFICATION',
        }),
      });
      if (res.success && res.data) {
        setVerificationDocId(res.data._id);
        setVerificationDocName(res.data.fileName);
        setFeedback('Verification document uploaded. Click "Submit for Verification" to send to Admin.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitVerification = async () => {
    const res = await apiClient('/companies/me/submit-verification', {
      method: 'POST',
      body: JSON.stringify({
        registrationNumber: regNumber.trim() || undefined,
        documents: verificationDocId
          ? [{ title: 'Registration / Bar Certificate', documentId: verificationDocId, fileName: verificationDocName }]
          : [],
      }),
    });
    if (res.success) {
      setFeedback('Verification submitted for administrator review.');
      await loadAll();
    } else {
      setFeedback(res.error?.message || 'Unable to submit verification.');
    }
  };

  const handleCreateService = async (publish: boolean) => {
    setFeedback('');
    const splitLines = (v: string) => v.split('\n').map((s) => s.trim()).filter(Boolean);
    const res = await apiClient('/services', {
      method: 'POST',
      body: JSON.stringify({
        title: svcTitle.trim(),
        categoryId: svcCatId,
        subcategoryId: svcSubId || undefined,
        shortDescription: svcShortDesc.trim(),
        detailedDescription: svcDetailedDesc.trim(),
        scopeOfWork: splitLines(svcScopeStr),
        deliverables: splitLines(svcDeliverablesStr),
        customerRequirements: splitLines(svcReqsStr),
        requiredDocuments: splitLines(svcDocsStr),
        pricingModel: svcPricingModel,
        price: svcPricingModel === 'QUOTATION' ? undefined : Number(svcPrice),
        currency: svcCurrency,
        estimatedDeliveryDays: Number(svcDeliveryDays) || undefined,
        publish,
      }),
    });

    if (res.success) {
      setFeedback(publish ? 'Service submitted for administrator approval!' : 'Service saved as draft.');
      setSvcTitle('');
      setSvcShortDesc('');
      setSvcDetailedDesc('');
      setSvcPrice('');
      setTab('services');
      await loadAll();
    } else {
      setFeedback(res.error?.message || 'Failed to create service.');
    }
  };

  const updateBookingStatus = async (bookingId: string, status: string) => {
    const res = await apiClient(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.success) {
      setFeedback(`Booking updated to ${status.replace(/_/g, ' ')}.`);
      await loadAll();
    } else {
      setFeedback(res.error?.message || 'Failed to update booking status.');
    }
  };

  const sendQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteBooking || submittingAction) return;
    setSubmittingAction(true);
    try {
      const res = await apiClient(`/bookings/${quoteBooking._id}/quotations`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(quoteAmount),
          currency: quoteBooking.currency || 'INR',
          estimatedDeliveryDays: Number(quoteDays) || undefined,
          scopeNotes: quoteNotes.trim(),
        }),
      });
      if (res.success) {
        setQuoteBooking(null);
        setQuoteAmount('');
        setQuoteNotes('');
        setFeedback('Quotation sent to customer.');
        await loadAll();
      } else {
        setFeedback(res.error?.message || 'Failed to send quotation.');
      }
    } finally {
      setSubmittingAction(false);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !messageText.trim() || submittingAction) return;
    setSubmittingAction(true);
    try {
      const res = await apiClient(`/messages/conversations/${activeConvId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: messageText.trim() }),
      });
      if (res.success) {
        setMessageText('');
        await loadConversationMessages(activeConvId);
        const convRes = await apiClient<ConversationItem[]>('/messages/conversations');
        if (convRes.success && Array.isArray(convRes.data)) setConversations(convRes.data);
      } else {
        setFeedback(res.error?.message || 'Unable to send message.');
      }
    } finally {
      setSubmittingAction(false);
    }
  };

  const activeCategoryObj = categories.find((c) => c._id === svcCatId);
  const publishedCount = services.filter((s) => s.status === 'ACTIVE').length;
  const pendingBookings = bookings.filter((b) => ['PENDING', 'UNDER_REVIEW'].includes(b.status)).length;
  const activeBookings = bookings.filter((b) => ['ACCEPTED', 'IN_PROGRESS'].includes(b.status)).length;
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED').length;
  const unreadMessagesCount = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  const NAV_ITEMS: Array<{ id: ProviderTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'company', label: 'Company Profile', icon: Building2 },
    { id: 'services', label: 'My Services', icon: Briefcase, badge: services.length },
    { id: 'add-service', label: 'Add New Service', icon: PlusCircle },
    { id: 'bookings', label: 'Bookings & Quotes', icon: ClipboardList, badge: pendingBookings },
    { id: 'clinics', label: 'Studio & Clinics', icon: Video },
    { id: 'team', label: 'Collaboration Hub', icon: Users },
    { id: 'engagements', label: 'Engagements & Leads', icon: Scale },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: unreadMessagesCount },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'invoices', label: 'Invoices', icon: Receipt },
    { id: 'subscription', label: 'My Subscription', icon: CreditCard },
    { id: 'jobs', label: 'Jobs & Recruitment', icon: Briefcase },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'account', label: 'Account Settings', icon: Settings },
  ];

  return (
    <div className="lp-app-shell min-h-screen flex flex-col lg:flex-row">
      <aside className="lg:w-64 border-b lg:border-b-0 lg:border-r border-[var(--lp-border)] bg-[var(--lp-surface)] p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-6">
            <div className="space-y-1">
              <Link
                href="/"
                className="inline-flex items-center rounded-lg dark:bg-white/95 dark:px-2 dark:py-1 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)]"
                title="MY LEGAL TEAM"
              >
                <img
                  src="/brand/my-legal-team-logo-1.png"
                  alt="Legal Partner"
                  className="w-[165px] sm:w-[185px] lg:w-[200px] h-auto object-contain"
                />
              </Link>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-primary-highlight)]">
                Provider Console
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="lg:hidden p-2 rounded-lg border border-[var(--lp-border)]"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>

          <nav className={`${mobileNavOpen ? 'block' : 'hidden'} lg:block space-y-1`}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)]'
                      : 'text-[var(--lp-inverse)] hover:bg-[var(--lp-background)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--lp-primary-highlight)] text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block pt-6 border-t border-[var(--lp-border)]/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs min-w-0">
              <p className="font-bold text-[var(--lp-inverse)] truncate">{company?.name || displayName}</p>
              <p className="text-[var(--lp-muted)] truncate">{user.email}</p>
            </div>
            <ThemeToggle compact />
          </div>
          <Button variant="outline" onClick={onLogout} className="w-full" icon={<LogOut className="w-3.5 h-3.5" />}>
            Sign Out
          </Button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full p-4 sm:p-8 max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">
              {company?.name || 'Provider Dashboard'}
            </h1>
            <p className="text-sm text-[var(--lp-muted)]">
              Manage your company profile, publish legal services, and fulfill customer bookings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {subscription && (
              <>
                <StatusBadge tone={subscription.isActive ? 'accent' : 'highlight'}>
                  {subscription.planName} Plan
                </StatusBadge>
                {subscription.status && subscription.status !== 'ACTIVE' && subscription.status !== 'NONE' && (
                  <StatusBadge tone="highlight">{subscription.status}</StatusBadge>
                )}
                {subscription.source === 'ADMIN_GRANT' && (
                  <StatusBadge tone="neutral">Admin Granted</StatusBadge>
                )}
              </>
            )}
            {company && (
              <StatusBadge tone={company.verificationStatus === 'VERIFIED' ? 'accent' : 'highlight'}>
                <ShieldCheck className="w-3 h-3" /> Verification: {company.verificationStatus}
              </StatusBadge>
            )}
          </div>
        </div>

        {!company && (
          <Card className="p-5 bg-[var(--lp-surface)] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--lp-inverse)]">Complete Your Company Profile</p>
              <p className="text-xs text-[var(--lp-text)]">
                Register your law firm or legal company and submit verification details to publish services.
              </p>
            </div>
            <Button variant="primary" onClick={() => setTab('company')}>
              Setup Company Profile
            </Button>
          </Card>
        )}

        {feedback && (
          <div className="p-3 rounded-xl border border-[var(--lp-accent)] bg-[var(--lp-surface)] text-xs font-bold text-[var(--lp-inverse)] flex items-center justify-between">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback('')}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {(!hasFeature('customDashboard') || dashboardConfig.visibleWidgets.includes('overview')) && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Published Services', value: publishedCount },
                  { label: 'Pending Bookings', value: pendingBookings },
                  { label: 'Active Bookings', value: activeBookings },
                  { label: 'Completed', value: completedBookings },
                ].map((stat) => (
                  <Card key={stat.label} className="p-5 bg-[var(--lp-surface)]">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                      {stat.label}
                    </p>
                    <p className="lp-font-serif text-3xl text-[var(--lp-inverse)] mt-1">
                      <CountUp to={stat.value} />
                    </p>
                  </Card>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Card className="p-6 space-y-3 bg-[var(--lp-background)]">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Quick Actions</h2>
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" onClick={() => setTab('add-service')}>
                    Publish New Service
                  </Button>
                  <Button variant="secondary" onClick={() => setTab('company')}>
                    Manage Company Profile
                  </Button>
                  <Button variant="outline" onClick={() => setTab('bookings')}>
                    Review Bookings
                  </Button>
                </div>
              </Card>

              <Card className="p-6 space-y-2 bg-[var(--lp-background)]">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Verification Status</h2>
                <p className="text-sm text-[var(--lp-text)]">
                  Current status: <strong>{company?.verificationStatus || 'NOT CREATED'}</strong>
                </p>
                {company?.verificationNotes && (
                  <p className="text-xs text-[var(--lp-muted)]">Admin note: {company.verificationNotes}</p>
                )}
              </Card>
            </div>

            {hasFeature('customDashboard') && (
              <EnterpriseDashboardConfigCard
                config={dashboardConfig}
                onSave={async (next) => {
                  const saved = await saveEnterpriseDashboardConfig(next);
                  setDashboardConfig(saved);
                }}
              />
            )}

            {hasFeature('advancedAnalytics') ? (
              (!hasFeature('customDashboard') || dashboardConfig.visibleWidgets.includes('analytics')) && (
                <>
                  <FirmPerformanceChart
                    bookings={bookings}
                    payments={paymentsHistory}
                    invoices={invoices}
                  />
                  <PracticeAnalyticsSummaryCard
                    data={practiceAnalytics}
                    loading={practiceAnalyticsLoading}
                    error={practiceAnalyticsError}
                  />
                </>
              )
            ) : subscription ? (
              <LockedOverviewFeatureCard
                title="Advanced Dashboard Analytics"
                description="Monthly booking and revenue trends, task status breakdowns, and follow-up analytics are available on the Professional plan and above."
                requiredPlan="Professional"
              />
            ) : null}

            {hasFeature('teamWorkload') &&
              (!hasFeature('customDashboard') || dashboardConfig.visibleWidgets.includes('teamWorkload')) && (
                <TeamWorkloadSummaryCard rows={teamWorkload} loading={teamWorkloadLoading} />
              )}

            {bookings.length > 0 && (
              <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
                <div className="flex items-center justify-between">
                  <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Recent Service Requests</h2>
                  <Button variant="ghost" onClick={() => setTab('bookings')}>
                    Manage All
                  </Button>
                </div>
                <AnimatedList
                  items={bookings.slice(0, 5)}
                  keyExtractor={(bk) => bk._id}
                  renderItem={(bk) => (
                    <div className="p-3.5 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/45 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-[var(--lp-inverse)]">
                          {bk.bookingCode} · {bk.serviceId?.title || 'Legal Service'}
                        </p>
                        <p className="text-[var(--lp-muted)]">{bk.customerId?.fullName || 'Customer'}</p>
                      </div>
                      <StatusBadge tone={bk.status === 'COMPLETED' ? 'accent' : 'neutral'}>
                        {bk.status.replace(/_/g, ' ')}
                      </StatusBadge>
                    </div>
                  )}
                />
              </Card>
            )}
          </div>
        )}

        {/* COMPANY PROFILE & VERIFICATION (5-STEP ONBOARDING WIZARD) */}
        {tab === 'company' && (
          <CompanyOnboardingWizard
            user={user}
            company={company as unknown as WizardCompany | null}
            categories={categories}
            services={services as unknown as WizardService[]}
            onReload={loadAll}
            onCompanyUpdated={handleCompanyUpdated}
            onReloadServices={reloadServicesOnly}
          />
        )}

        {/* MY SERVICES */}
        {tab === 'services' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex items-center justify-between">
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">My Published Services</h2>
              <Button variant="primary" onClick={() => setTab('add-service')}>
                Add New Service
              </Button>
            </div>
            {services.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">No services created yet.</p>
            ) : (
              <div className="space-y-3">
                {services.map((svc) => (
                  <div
                    key={svc._id}
                    className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--lp-inverse)]">{svc.title}</p>
                      <p className="text-xs text-[var(--lp-muted)]">
                        {svc.categoryId?.name} ·{' '}
                        {svc.pricingModel === 'QUOTATION'
                          ? 'Custom Quote'
                          : `${svc.currency} ${svc.price?.toLocaleString()}`}{' '}
                        · {svc.bookingCount} bookings
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone={svc.status === 'ACTIVE' ? 'accent' : 'neutral'}>
                        {svc.status.replace(/_/g, ' ')}
                      </StatusBadge>
                      {svc.status === 'DRAFT' && (
                        <Button
                          variant="compact"
                          onClick={async () => {
                            await apiClient(`/services/${svc._id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ publish: true }),
                            });
                            await loadAll();
                          }}
                        >
                          Submit for Approval
                        </Button>
                      )}
                      {svc.status === 'ACTIVE' && (
                        <Button
                          variant="compact"
                          onClick={async () => {
                            await apiClient(`/services/${svc._id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'PAUSED' }),
                            });
                            await loadAll();
                          }}
                        >
                          Pause
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* ADD NEW SERVICE */}
        {tab === 'add-service' && (
          <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Publish a New Legal Service</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="lp-label">Service Title *</label>
                <input
                  value={svcTitle}
                  onChange={(e) => setSvcTitle(e.target.value)}
                  placeholder="e.g. Private Limited Company Incorporation"
                  className="lp-input"
                />
              </div>

              <div>
                <label className="lp-label">Category *</label>
                <select
                  value={svcCatId}
                  onChange={(e) => {
                    setSvcCatId(e.target.value);
                    setSvcSubId('');
                  }}
                  className="lp-input"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="lp-label">Subcategory</label>
                <select value={svcSubId} onChange={(e) => setSvcSubId(e.target.value)} className="lp-input">
                  <option value="">Select subcategory (optional)</option>
                  {activeCategoryObj?.subcategories?.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="lp-label">Short Description *</label>
                <input
                  value={svcShortDesc}
                  onChange={(e) => setSvcShortDesc(e.target.value)}
                  maxLength={320}
                  placeholder="Concise summary shown on marketplace cards..."
                  className="lp-input"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="lp-label">Detailed Description *</label>
                <textarea
                  rows={4}
                  value={svcDetailedDesc}
                  onChange={(e) => setSvcDetailedDesc(e.target.value)}
                  placeholder="Full overview of the legal service..."
                  className="lp-input"
                />
              </div>

              <div>
                <label className="lp-label">Scope of Work (one per line)</label>
                <textarea rows={3} value={svcScopeStr} onChange={(e) => setSvcScopeStr(e.target.value)} className="lp-input" />
              </div>

              <div>
                <label className="lp-label">Deliverables (one per line)</label>
                <textarea rows={3} value={svcDeliverablesStr} onChange={(e) => setSvcDeliverablesStr(e.target.value)} className="lp-input" />
              </div>

              <div>
                <label className="lp-label">Customer Requirements (one per line)</label>
                <textarea rows={3} value={svcReqsStr} onChange={(e) => setSvcReqsStr(e.target.value)} className="lp-input" />
              </div>

              <div>
                <label className="lp-label">Required Documents (one per line)</label>
                <textarea rows={3} value={svcDocsStr} onChange={(e) => setSvcDocsStr(e.target.value)} className="lp-input" />
              </div>

              <div>
                <label className="lp-label">Pricing Model *</label>
                <select
                  value={svcPricingModel}
                  onChange={(e) => setSvcPricingModel(e.target.value as 'FIXED' | 'STARTING_FROM' | 'QUOTATION')}
                  className="lp-input"
                >
                  <option value="FIXED">Fixed Price</option>
                  <option value="STARTING_FROM">Starting From</option>
                  <option value="QUOTATION">Custom Quotation</option>
                </select>
              </div>

              {svcPricingModel !== 'QUOTATION' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="lp-label">Price *</label>
                    <input type="number" min={0} value={svcPrice} onChange={(e) => setSvcPrice(e.target.value)} className="lp-input" />
                  </div>
                  <div>
                    <label className="lp-label">Currency</label>
                    <input value={svcCurrency} onChange={(e) => setSvcCurrency(e.target.value)} className="lp-input" />
                  </div>
                </div>
              )}

              <div>
                <label className="lp-label">Estimated Delivery (Days)</label>
                <input type="number" min={1} value={svcDeliveryDays} onChange={(e) => setSvcDeliveryDays(e.target.value)} className="lp-input" />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button variant="primary" onClick={() => handleCreateService(true)}>
                Submit Service for Approval
              </Button>
              <Button variant="secondary" onClick={() => handleCreateService(false)}>
                Save as Draft
              </Button>
            </div>
          </Card>
        )}

        {/* BOOKINGS */}
        {tab === 'bookings' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Incoming Bookings & Quote Requests</h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">No booking requests received yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.map((bk) => (
                  <div key={bk._id} className="p-4 rounded-xl border border-[var(--lp-border)] space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-[var(--lp-inverse)]">
                          {bk.bookingCode} · {bk.serviceId?.title}
                        </p>
                        <p className="text-[var(--lp-muted)]">
                          Customer: {bk.customerId?.fullName} ({bk.customerId?.email})
                        </p>
                      </div>
                      <StatusBadge tone={bk.status === 'COMPLETED' ? 'accent' : 'neutral'}>
                        {bk.status.replace(/_/g, ' ')}
                      </StatusBadge>
                    </div>
                    <p className="text-[var(--lp-text)] bg-[var(--lp-surface)]/40 p-3 rounded-lg">
                      {bk.requirementsSummary}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {['PENDING', 'UNDER_REVIEW'].includes(bk.status) && (
                        <>
                          <Button variant="compact" onClick={() => setQuoteBooking(bk)}>
                            Send Quotation
                          </Button>
                          <Button variant="compact" onClick={() => updateBookingStatus(bk._id, 'ACCEPTED')}>
                            Accept Booking
                          </Button>
                          <Button variant="compact" onClick={() => updateBookingStatus(bk._id, 'REJECTED')}>
                            Reject
                          </Button>
                        </>
                      )}
                      {bk.status === 'ACCEPTED' && (
                        <Button variant="compact" onClick={() => updateBookingStatus(bk._id, 'IN_PROGRESS')}>
                          Mark In Progress
                        </Button>
                      )}
                      {bk.status === 'IN_PROGRESS' && (
                        <Button variant="primary" onClick={() => updateBookingStatus(bk._id, 'COMPLETED')}>
                          Mark Completed
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* MESSAGES */}
        {tab === 'messages' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <Card className="md:col-span-4 p-4 space-y-2 bg-[var(--lp-background)]">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">Conversations</h2>
              {conversations.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)]">No conversations yet.</p>
              ) : (
                conversations.map((c) => {
                  const cid = c.id || c._id || '';
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setActiveConvId(cid)}
                      className={`w-full text-left p-3 rounded-xl border text-xs ${
                        activeConvId === cid
                          ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)]'
                          : 'bg-[var(--lp-surface)]/50 border-[var(--lp-border)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold truncate">{c.title}</p>
                        {(c.unreadCount || 0) > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[var(--lp-primary-highlight)] text-white">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                      {c.lastMessagePreview && (
                        <p className="opacity-75 truncate mt-0.5">{c.lastMessagePreview}</p>
                      )}
                    </button>
                  );
                })
              )}
            </Card>
            <Card className="md:col-span-8 p-5 flex flex-col justify-between min-h-[360px] bg-[var(--lp-background)]">
              <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <p className="text-xs text-[var(--lp-muted)]">Select a conversation or reply below.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id || m._id}
                      className={`p-3 rounded-xl border text-xs ${
                        m.isOwnMessage || m.senderId === user.id
                          ? 'bg-[var(--lp-surface)] border-[var(--lp-border)] ml-8'
                          : 'bg-[var(--lp-background)] border-[var(--lp-border)] mr-8'
                      }`}
                    >
                      <p className="font-bold text-[var(--lp-inverse)]">{m.senderName}</p>
                      <p className="mt-1">{m.text ?? m.body}</p>
                    </div>
                  ))
                )}
              </div>
              {activeConvId && (
                <form onSubmit={sendMessage} className="flex gap-2 pt-3 border-t border-[var(--lp-border)]/30">
                  <input
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Reply to customer..."
                    className="lp-input"
                  />
                  <Button type="submit" variant="primary" loading={submittingAction} icon={<Send className="w-3.5 h-3.5" />}>
                    Send
                  </Button>
                </form>
              )}
            </Card>
          </div>
        )}

        {/* REVIEWS */}
        {tab === 'reviews' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Company Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">No reviews received yet.</p>
            ) : (
              reviews.map((r) => (
                <div key={r._id} className="p-4 rounded-xl border border-[var(--lp-border)] text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{r.serviceId?.title} — {r.customerId?.fullName}</span>
                    <span>{r.overallRating} / 5</span>
                  </div>
                  <p className="text-sm">{r.comment}</p>
                </div>
              ))
            )}
          </Card>
        )}

        {/* INVOICES & BILLING */}
        {tab === 'invoices' && (
          <div className="space-y-6">
            {/* Financial Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                { label: 'Total Invoiced', val: `INR ${invoiceMetrics.totalInvoiced.toLocaleString()}` },
                { label: 'Amount Received', val: `INR ${invoiceMetrics.amountReceived.toLocaleString()}` },
                { label: 'Outstanding', val: `INR ${invoiceMetrics.outstandingAmount.toLocaleString()}` },
                { label: 'Paid Invoices', val: String(invoiceMetrics.paidCount) },
                { label: 'Pending / Overdue', val: `${invoiceMetrics.pendingCount} (${invoiceMetrics.overdueCount} overdue)` },
              ].map((m) => (
                <Card key={m.label} className="p-4 bg-[var(--lp-background)]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">{m.label}</p>
                  <p className="text-lg font-bold text-[var(--lp-inverse)] mt-1">{m.val}</p>
                </Card>
              ))}
            </div>

            <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Invoices & Billing</h2>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['ALL', 'All Invoices'],
                      ['CREATE', '+ Create Invoice'],
                      ['DRAFT', 'Drafts'],
                      ['ISSUED', 'Issued'],
                      ['PAID', 'Paid'],
                      ['UNPAID', 'Unpaid'],
                      ['OVERDUE', 'Overdue'],
                      ['PAYMENTS', 'Payment History'],
                    ] as const
                  ).map(([id, label]) => (
                    <Button
                      key={id}
                      variant={billingSubTab === id ? 'primary' : 'outline'}
                      onClick={() => setBillingSubTab(id)}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>

              {billingSubTab === 'CREATE' ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!invBookingId) return;
                    setInvCreating(true);
                    const res = await apiClient<{ _id?: string }>('/invoices', {
                      method: 'POST',
                      body: JSON.stringify({
                        bookingId: invBookingId,
                        lineItems: invItems,
                        discountAmount: Number(invDiscount) || 0,
                        taxRate: Number(invTaxRate) || 0,
                        dueDate: invDueDate || undefined,
                        paymentTerms: invTerms,
                        notes: invNotes || undefined,
                        providerGstin: invProviderGstin || undefined,
                        customerGstin: invCustomerGstin || undefined,
                        status: 'ISSUED',
                      }),
                    });
                    setInvCreating(false);
                    if (res.success) {
                      setFeedback('Invoice generated and issued to customer.');
                      setBillingSubTab('ALL');
                      if (res.data?._id) {
                        setSelectedInvoiceId(res.data._id);
                      }
                      await loadAll();
                    }
                  }}
                  className="space-y-4 p-4 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)]"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="lp-label">Select Billable Booking *</label>
                      <select
                        required
                        value={invBookingId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setInvBookingId(id);
                          const bk = bookings.find((b) => b._id === id);
                          if (bk) {
                            setInvItems([
                              {
                                description: `${bk.serviceId?.title || 'Legal Service'} (${bk.bookingCode})`,
                                quantity: 1,
                                unitPrice: bk.agreedPrice ?? 0,
                              },
                            ]);
                          }
                        }}
                        className="lp-input"
                      >
                        <option value="">Choose a booking...</option>
                        {bookings
                          .filter((b) => !['CANCELLED', 'REJECTED'].includes(b.status))
                          .map((b) => (
                            <option key={b._id} value={b._id}>
                              {b.bookingCode} — {b.serviceId?.title} ({b.customerId?.fullName}) [{b.status}]
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="lp-label">Due Date</label>
                      <input
                        type="date"
                        value={invDueDate}
                        onChange={(e) => setInvDueDate(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="lp-label mb-0">Line Items</label>
                      <Button
                        type="button"
                        variant="compact"
                        onClick={() => setInvItems((prev) => [...prev, { description: '', quantity: 1, unitPrice: 0 }])}
                      >
                        + Add Line Item
                      </Button>
                    </div>
                    {invItems.map((item, idx) => (
                      <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                        <input
                          required
                          placeholder="Service / deliverable description"
                          value={item.description}
                          onChange={(e) =>
                            setInvItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                            )
                          }
                          className="lp-input sm:col-span-6"
                        />
                        <input
                          type="number"
                          min={1}
                          required
                          value={item.quantity}
                          onChange={(e) =>
                            setInvItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) || 1 } : it))
                            )
                          }
                          className="lp-input sm:col-span-2"
                        />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          required
                          value={item.unitPrice}
                          onChange={(e) =>
                            setInvItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, unitPrice: Number(e.target.value) || 0 } : it))
                            )
                          }
                          className="lp-input sm:col-span-3"
                        />
                        {invItems.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setInvItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="sm:col-span-1"
                          >
                            ×
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-4 gap-3">
                    <div>
                      <label className="lp-label">Discount</label>
                      <input type="number" min={0} value={invDiscount} onChange={(e) => setInvDiscount(e.target.value)} className="lp-input" />
                    </div>
                    <div>
                      <label className="lp-label">Tax Rate (%)</label>
                      <input type="number" min={0} max={100} value={invTaxRate} onChange={(e) => setInvTaxRate(e.target.value)} className="lp-input" />
                    </div>
                    <div>
                      <label className="lp-label">Provider GSTIN (Optional)</label>
                      <input value={invProviderGstin} onChange={(e) => setInvProviderGstin(e.target.value)} className="lp-input" />
                    </div>
                    <div>
                      <label className="lp-label">Customer GSTIN (Optional)</label>
                      <input value={invCustomerGstin} onChange={(e) => setInvCustomerGstin(e.target.value)} className="lp-input" />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="lp-label">Payment Terms</label>
                      <input value={invTerms} onChange={(e) => setInvTerms(e.target.value)} className="lp-input" />
                    </div>
                    <div>
                      <label className="lp-label">Notes</label>
                      <input value={invNotes} onChange={(e) => setInvNotes(e.target.value)} className="lp-input" />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setBillingSubTab('ALL')}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" loading={invCreating}>
                      Generate & Issue Invoice
                    </Button>
                  </div>
                </form>
              ) : billingSubTab === 'PAYMENTS' ? (
                paymentsHistory.length === 0 ? (
                  <p className="text-sm text-[var(--lp-muted)]">No payment transactions recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Receipt #</th>
                          <th className="py-2.5 px-3">Method</th>
                          <th className="py-2.5 px-3">Reference</th>
                          <th className="py-2.5 px-3">Amount</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentsHistory.map((p) => (
                          <tr key={p._id} className="border-b border-[var(--lp-border)]/60">
                            <td className="py-3 px-3">{new Date(p.paidAt || p.createdAt).toLocaleDateString()}</td>
                            <td className="py-3 px-3 font-mono">{p.receiptNumber || '—'}</td>
                            <td className="py-3 px-3">{p.paymentMethod || p.gateway}</td>
                            <td className="py-3 px-3 font-mono">{p.externalReference || '—'}</td>
                            <td className="py-3 px-3 font-bold">{p.currency} {p.amount.toLocaleString()}</td>
                            <td className="py-3 px-3">
                              <StatusBadge tone={p.status === 'PAID' ? 'accent' : p.status === 'PENDING' ? 'highlight' : 'neutral'}>
                                {p.status}
                              </StatusBadge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                (() => {
                  const filtered = invoices.filter((inv) => {
                    const eff = inv.effectiveStatus || inv.status;
                    if (billingSubTab === 'ALL') return true;
                    if (billingSubTab === 'UNPAID') return ['ISSUED', 'UNPAID', 'PARTIALLY_PAID', 'OVERDUE'].includes(eff);
                    return eff === billingSubTab;
                  });
                  if (filtered.length === 0) {
                    return <p className="text-sm text-[var(--lp-muted)]">No invoices in this view.</p>;
                  }
                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                            <th className="py-2.5 px-3">Invoice #</th>
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Service</th>
                            <th className="py-2.5 px-3">Booking</th>
                            <th className="py-2.5 px-3">Total / Paid</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((inv) => {
                            const displayStatus = getDisplayPaymentStatus(inv);
                            const bkObj = typeof inv.bookingId === 'object' ? inv.bookingId : undefined;
                            const custObj = typeof inv.customerId === 'object' ? inv.customerId : undefined;
                            return (
                              <tr key={inv._id} className="border-b border-[var(--lp-border)]/60">
                                <td className="py-3 px-3 font-mono font-bold text-[var(--lp-inverse)]">{inv.invoiceNumber}</td>
                                <td className="py-3 px-3">{custObj?.fullName || inv.customerSnapshot?.name || '—'}</td>
                                <td className="py-3 px-3">{inv.serviceName || 'Legal Service'}</td>
                                <td className="py-3 px-3 font-mono">{bkObj?.bookingCode || '—'}</td>
                                <td className="py-3 px-3">
                                  <span className="font-bold text-[var(--lp-inverse)]">
                                    {inv.currency} {inv.totalAmount.toLocaleString()}
                                  </span>
                                  <span className="block text-[11px] text-[var(--lp-muted)]">
                                    Paid: {inv.currency} {(inv.amountPaid ?? 0).toLocaleString()}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  <StatusBadge tone={getInvoiceStatusTone(displayStatus)}>{displayStatus}</StatusBadge>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <Button variant="compact" onClick={() => setSelectedInvoiceId(inv._id)}>
                                    Manage / PDF
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()
              )}
            </Card>
          </div>
        )}

        {/* MY SUBSCRIPTION */}
        {tab === 'subscription' && (
          <div className="space-y-6">
            <PaymentHistoryPanel />
            <SubscriptionWorkspacePanel />
          </div>
        )}

        {/* JOBS & RECRUITMENT */}
        {tab === 'jobs' && <EmployerJobsPanel />}

        {/* NOTIFICATIONS */}
        {tab === 'notifications' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Notifications</h2>
              <Button
                variant="outline"
                disabled={markingAllRead || unreadCount === 0}
                onClick={async () => {
                  if (markingAllRead || unreadCount === 0) return;
                  setMarkingAllRead(true);
                  try {
                    const res = await apiClient<{ updated: boolean; unreadCount?: number }>('/notifications/read-all', {
                      method: 'POST',
                    });
                    if (res.success) {
                      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
                      setUnreadCount(typeof res.data?.unreadCount === 'number' ? res.data.unreadCount : 0);
                    } else {
                      setFeedback(res.error?.message || 'Unable to mark notifications as read.');
                    }
                  } finally {
                    setMarkingAllRead(false);
                  }
                }}
              >
                Mark as read
              </Button>
            </div>
            {notifications.map((n, i) => (
              <div
                key={n._id || i}
                className={`p-3 rounded-xl border text-xs ${
                  n.isRead
                    ? 'border-[var(--lp-border)]'
                    : 'border-[var(--lp-accent)] bg-[var(--lp-surface)]/50'
                }`}
              >
                <p className="font-bold">{n.title}</p>
                <p>{n.message}</p>
              </div>
            ))}
          </Card>
        )}

        {tab === 'clinics' && <ConsultationAndWorkshopHubPanel role="PROVIDER" />}

        {tab === 'team' && <CollaborationHubPanel role="PROVIDER" />}

        {tab === 'engagements' && <RequirementsAndEngagementsPanel role="PROVIDER" />}

        {tab === 'account' && (
          <AccountProfileSettings
            initialName={displayName}
            email={user.email}
            onNameUpdated={setDisplayName}
          />
        )}
      </main>

      {/* Send Quotation Modal */}
      {quoteBooking && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
              Send Quotation ({quoteBooking.bookingCode})
            </h2>
            <form onSubmit={sendQuotation} className="space-y-3">
              <div>
                <label className="lp-label">Quoted Amount ({quoteBooking.currency}) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={quoteAmount}
                  onChange={(e) => setQuoteAmount(e.target.value)}
                  className="lp-input"
                />
              </div>
              <div>
                <label className="lp-label">Estimated Delivery (Days)</label>
                <input
                  type="number"
                  min={1}
                  value={quoteDays}
                  onChange={(e) => setQuoteDays(e.target.value)}
                  className="lp-input"
                />
              </div>
              <div>
                <label className="lp-label">Scope & Fee Breakdown *</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  className="lp-input"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setQuoteBooking(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={submittingAction}>
                  Send Quotation
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
      <InvoiceDetailModal
        invoiceId={selectedInvoiceId}
        initialInvoice={selectedInvoiceId ? invoices.find((i) => i._id === selectedInvoiceId) ?? null : null}
        role="provider"
        onClose={() => setSelectedInvoiceId(null)}
        onUpdated={loadAll}
      />
    </div>
  );
}
