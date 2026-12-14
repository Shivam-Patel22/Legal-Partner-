'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Building2,
  Briefcase,
  PlusCircle,
  ClipboardList,
  MessageSquare,
  Star,
  Receipt,
  Bell,
  LogOut,
  ShieldCheck,
  Send,
  Menu,
  X,
  Upload,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { CountUp } from '@/components/reactbits/CountUp';
import { AnimatedList } from '@/components/reactbits/AnimatedList';

type ProviderTab =
  | 'overview'
  | 'company'
  | 'services'
  | 'add-service'
  | 'bookings'
  | 'messages'
  | 'reviews'
  | 'invoices'
  | 'notifications';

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
  _id: string;
  title: string;
  lastMessagePreview?: string;
}

interface MessageItem {
  _id: string;
  senderId: string;
  senderName: string;
  body: string;
}

export function ProviderDashboard({
  user,
  onLogout,
}: {
  user: UserInfo;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<ProviderTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [company, setCompany] = useState<CompanyData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [bookings, setBookings] = useState<ProviderBooking[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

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

  const loadAll = useCallback(async () => {
    const [compRes, catRes, svcRes, bkRes, revRes, billRes, notifRes, convRes] = await Promise.all([
      apiClient<CompanyData | null>('/companies/me'),
      apiClient<CategoryItem[]>('/categories'),
      apiClient<ServiceItem[]>('/services/my'),
      apiClient<ProviderBooking[]>('/bookings/company'),
      apiClient<ReviewItem[]>('/reviews/my'),
      apiClient<{ invoices: InvoiceItem[] }>('/documents/billing/my'),
      apiClient<{ items: NotificationItem[]; unreadCount: number }>('/notifications'),
      apiClient<ConversationItem[]>('/messages/conversations'),
    ]);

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
    if (catRes.success && Array.isArray(catRes.data)) {
      setCategories(catRes.data);
      if (!svcCatId && catRes.data.length > 0) setSvcCatId(catRes.data[0]._id);
    }
    if (svcRes.success && Array.isArray(svcRes.data)) setServices(svcRes.data);
    if (bkRes.success && Array.isArray(bkRes.data)) setBookings(bkRes.data);
    if (revRes.success && Array.isArray(revRes.data)) setReviews(revRes.data);
    if (billRes.success && billRes.data?.invoices) setInvoices(billRes.data.invoices);
    if (notifRes.success && notifRes.data) {
      setNotifications(notifRes.data.items);
      setUnreadCount(notifRes.data.unreadCount);
    }
    if (convRes.success && Array.isArray(convRes.data)) {
      setConversations(convRes.data);
      if (!activeConvId && convRes.data.length > 0) setActiveConvId(convRes.data[0]._id);
    }
  }, [user.email, svcCatId, activeConvId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!activeConvId) return;
    apiClient<MessageItem[]>(`/messages/conversations/${activeConvId}`).then((res) => {
      if (res.success && Array.isArray(res.data)) setMessages(res.data);
    });
  }, [activeConvId]);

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
    if (!quoteBooking) return;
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
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !messageText.trim()) return;
    const res = await apiClient(`/messages/conversations/${activeConvId}`, {
      method: 'POST',
      body: JSON.stringify({ text: messageText.trim() }),
    });
    if (res.success) {
      setMessageText('');
      const msgRes = await apiClient<MessageItem[]>(`/messages/conversations/${activeConvId}`);
      if (msgRes.success && Array.isArray(msgRes.data)) setMessages(msgRes.data);
    }
  };

  const activeCategoryObj = categories.find((c) => c._id === svcCatId);
  const publishedCount = services.filter((s) => s.status === 'ACTIVE').length;
  const pendingBookings = bookings.filter((b) => ['PENDING', 'UNDER_REVIEW'].includes(b.status)).length;
  const activeBookings = bookings.filter((b) => ['ACCEPTED', 'IN_PROGRESS'].includes(b.status)).length;
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED').length;

  const NAV_ITEMS: Array<{ id: ProviderTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'company', label: 'Company Profile', icon: Building2 },
    { id: 'services', label: 'My Services', icon: Briefcase, badge: services.length },
    { id: 'add-service', label: 'Add New Service', icon: PlusCircle },
    { id: 'bookings', label: 'Bookings & Quotes', icon: ClipboardList, badge: pendingBookings },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'invoices', label: 'Invoices', icon: Receipt },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
  ];

  return (
    <div className="lp-app-shell min-h-screen flex flex-col lg:flex-row">
      <aside className="lg:w-64 border-b lg:border-b-0 lg:border-r border-[var(--lp-border)] bg-[var(--lp-surface)] p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <Link href="/" className="lp-font-serif text-xl font-bold text-[var(--lp-inverse)]">
                Legal Partner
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
                      ? 'bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)]'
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
          <div className="text-xs">
            <p className="font-bold text-[var(--lp-inverse)] truncate">{company?.name || user.fullName}</p>
            <p className="text-[var(--lp-muted)] truncate">{user.email}</p>
          </div>
          <Button variant="outline" onClick={onLogout} className="w-full" icon={<LogOut className="w-3.5 h-3.5" />}>
            Sign Out
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">
              {company?.name || 'Provider Dashboard'}
            </h1>
            <p className="text-sm text-[var(--lp-muted)]">
              Manage your company profile, publish legal services, and fulfill customer bookings.
            </p>
          </div>
          {company && (
            <StatusBadge tone={company.verificationStatus === 'VERIFIED' ? 'accent' : 'highlight'}>
              <ShieldCheck className="w-3 h-3" /> Verification: {company.verificationStatus}
            </StatusBadge>
          )}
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

        {/* COMPANY PROFILE & VERIFICATION */}
        {tab === 'company' && (
          <Card className="p-6 space-y-6 bg-[var(--lp-background)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Company Profile & Verification</h2>
              {company && company.verificationStatus !== 'VERIFIED' && (
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--lp-border)] bg-[var(--lp-surface)] text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {verificationDocName ? `Uploaded: ${verificationDocName}` : 'Upload Verification Doc'}
                    <input type="file" className="sr-only" onChange={handleUploadVerificationDoc} />
                  </label>
                  <Button variant="primary" onClick={handleSubmitVerification}>
                    Submit for Verification
                  </Button>
                </div>
              )}
            </div>

            <form onSubmit={handleSaveCompany} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="lp-label">Company / Firm Name *</label>
                  <input required value={compName} onChange={(e) => setCompName(e.target.value)} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Legal Entity Type *</label>
                  <input required value={legalEntityType} onChange={(e) => setLegalEntityType(e.target.value)} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Registration / Bar Number</label>
                  <input value={regNumber} onChange={(e) => setRegNumber(e.target.value)} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Headquarters City *</label>
                  <input required value={headquarters} onChange={(e) => setHeadquarters(e.target.value)} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Office Locations (comma-separated)</label>
                  <input value={locationsStr} onChange={(e) => setLocationsStr(e.target.value)} placeholder="Mumbai, Delhi, Bengaluru" className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Practice Areas (comma-separated)</label>
                  <input value={practiceAreasStr} onChange={(e) => setPracticeAreasStr(e.target.value)} placeholder="Corporate Law, IP, Tax" className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Contact Email *</label>
                  <input required type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Website</label>
                  <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="lp-input" />
                </div>
              </div>

              <div>
                <label className="lp-label">Short Introduction</label>
                <input value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={320} className="lp-input" />
              </div>

              <div>
                <label className="lp-label">About the Company</label>
                <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="lp-input" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--lp-border)]/30">
                <div>
                  <label className="lp-label">Authorized Representative *</label>
                  <input required value={repName} onChange={(e) => setRepName(e.target.value)} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Representative Title *</label>
                  <input required value={repTitle} onChange={(e) => setRepTitle(e.target.value)} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Representative Email *</label>
                  <input required type="email" value={repEmail} onChange={(e) => setRepEmail(e.target.value)} className="lp-input" />
                </div>
              </div>

              <Button type="submit" variant="primary">
                {company ? 'Update Company Profile' : 'Create Company Profile'}
              </Button>
            </form>
          </Card>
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
                conversations.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => setActiveConvId(c._id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs ${
                      activeConvId === c._id
                        ? 'bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)]'
                        : 'bg-[var(--lp-surface)]/50 border-[var(--lp-border)]'
                    }`}
                  >
                    <p className="font-bold truncate">{c.title}</p>
                  </button>
                ))
              )}
            </Card>
            <Card className="md:col-span-8 p-5 flex flex-col justify-between min-h-[360px] bg-[var(--lp-background)]">
              <div className="space-y-3 max-h-[280px] overflow-y-auto">
                {messages.map((m) => (
                  <div key={m._id} className="p-3 rounded-xl border border-[var(--lp-border)] text-xs">
                    <p className="font-bold">{m.senderName}</p>
                    <p className="mt-1">{m.body}</p>
                  </div>
                ))}
              </div>
              {activeConvId && (
                <form onSubmit={sendMessage} className="flex gap-2 pt-3 border-t border-[var(--lp-border)]/30">
                  <input
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Reply to customer..."
                    className="lp-input"
                  />
                  <Button type="submit" variant="primary" icon={<Send className="w-3.5 h-3.5" />}>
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

        {/* INVOICES */}
        {tab === 'invoices' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Issued Invoices</h2>
            {invoices.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">No invoices yet.</p>
            ) : (
              invoices.map((inv) => (
                <div key={inv._id} className="p-4 rounded-xl border border-[var(--lp-border)] flex justify-between text-xs">
                  <span className="font-bold">{inv.invoiceNumber} ({inv.bookingId?.bookingCode})</span>
                  <span>{inv.currency} {inv.totalAmount.toLocaleString()} · {inv.status}</span>
                </div>
              ))
            )}
          </Card>
        )}

        {/* NOTIFICATIONS */}
        {tab === 'notifications' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Notifications</h2>
            {notifications.map((n, i) => (
              <div key={n._id || i} className="p-3 rounded-xl border border-[var(--lp-border)] text-xs">
                <p className="font-bold">{n.title}</p>
                <p>{n.message}</p>
              </div>
            ))}
          </Card>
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
                <Button type="submit" variant="primary">
                  Send Quotation
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
