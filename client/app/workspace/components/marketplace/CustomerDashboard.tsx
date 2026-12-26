'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Search,
  Briefcase,
  ClipboardList,
  FileText,
  MessageSquare,
  FolderOpen,
  Star,
  Receipt,
  Bell,
  LogOut,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Download,
  Send,
  Menu,
  X,
  Settings,
  Calendar,
  Scale,
  Video,
  Users,
} from 'lucide-react';
import { AccountProfileSettings } from '@/components/account/AccountProfileSettings';
import { RequirementsAndEngagementsPanel } from '@/components/marketplace/RequirementsAndEngagementsPanel';
import { ComplianceCalendarPanel } from '@/components/marketplace/ComplianceCalendarPanel';
import { ConsultationAndWorkshopHubPanel } from '@/components/marketplace/ConsultationAndWorkshopHubPanel';
import { CollaborationHubPanel } from '@/components/marketplace/CollaborationHubPanel';
import { apiClient, API_BASE_URL } from '@/lib/api';
import { useRealtime } from '@/lib/useRealtime';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CountUp } from '@/components/reactbits/CountUp';
import { AnimatedList } from '@/components/reactbits/AnimatedList';
import {
  InvoiceDetailModal,
  getInvoiceStatusTone,
  type InvoiceRecord,
} from '@/components/marketplace/InvoiceDetailModal';
import { MyApplicationsPanel } from '@/components/jobs/MyApplicationsPanel';

type CustomerTab =
  | 'overview'
  | 'bookings'
  | 'consultations'
  | 'clinics'
  | 'team'
  | 'engagements'
  | 'compliance'
  | 'quotations'
  | 'messages'
  | 'documents'
  | 'reviews'
  | 'invoices'
  | 'applications'
  | 'notifications'
  | 'account';

interface ConsultantBookingRow {
  _id: string;
  bookingCode: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  workDetails: string;
  totalAmount: number;
  currency: string;
  status: string;
  meetingLink?: string;
  cancellationReason?: string;
  consultantId?: { name?: string; expertise?: string[] };
}

interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

interface BookingItem {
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
  serviceId?: { _id: string; title: string; slug: string; pricingModel: string; price?: number; currency: string };
  companyId?: { _id: string; name: string; slug: string; headquarters: string };
}

interface QuotationItem {
  _id: string;
  bookingId: string;
  amount: number;
  currency: string;
  estimatedDeliveryDays?: number;
  scopeNotes: string;
  deliverables: string[];
  status: string;
  createdAt: string;
}

interface DocItem {
  _id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

interface InvoiceItem {
  _id: string;
  invoiceNumber: string;
  totalAmount: number;
  currency: string;
  status: string;
  issuedAt: string;
  bookingId?: { bookingCode: string; status: string };
  companyId?: { name: string };
}

interface ReviewItem {
  _id: string;
  bookingId?: string;
  overallRating: number;
  serviceRating: number;
  comment: string;
  createdAt: string;
  serviceId?: { title: string; slug: string };
  companyId?: { name: string };
}

const RATING_LABELS: Record<number, string> = {
  1: 'Very Poor',
  2: 'Poor',
  3: 'Average',
  4: 'Good',
  5: 'Excellent',
};

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface ConversationItem {
  id?: string;
  _id?: string;
  title: string;
  lastMessagePreview?: string;
  lastMessageAt?: string;
  unreadCount?: number;
}

interface MessageItem {
  id?: string;
  _id?: string;
  senderId: string;
  senderName: string;
  text?: string;
  body?: string;
  createdAt: string;
  isOwnMessage?: boolean;
}

export function CustomerDashboard({
  user,
  onLogout,
}: {
  user: UserInfo;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<CustomerTab>('overview');
  const [displayName, setDisplayName] = useState(user.fullName);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [consultantBookings, setConsultantBookings] = useState<ConsultantBookingRow[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<{
    booking: BookingItem & { statusHistory?: Array<{ status: string; note?: string; changedAt: string }> };
    quotations: QuotationItem[];
  } | null>(null);
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [invSearch, setInvSearch] = useState('');
  const [invStatus, setInvStatus] = useState('ALL');
  const [invProvider, setInvProvider] = useState('ALL');
  const [invSort, setInvSort] = useState<'newest' | 'oldest' | 'amount_desc'>('newest');
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Messaging
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [messageText, setMessageText] = useState('');

  // Review form
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [overallRating, setOverallRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const reviewSubmitLockRef = useRef(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const loadAll = useCallback(async () => {
    await Promise.allSettled([
      apiClient<BookingItem[]>('/bookings/my').then((bkRes) => {
        if (bkRes.success && Array.isArray(bkRes.data)) setBookings(bkRes.data);
      }),
      apiClient<ConsultantBookingRow[]>('/consultants/bookings/my').then((cbRes) => {
        if (cbRes.success && Array.isArray(cbRes.data)) setConsultantBookings(cbRes.data);
      }),
      apiClient<DocItem[]>('/documents/my').then((docRes) => {
        if (docRes.success && Array.isArray(docRes.data)) setDocuments(docRes.data);
      }),
      apiClient<{ items: InvoiceRecord[] }>('/invoices/my?limit=50').then((billRes) => {
        if (billRes.success && billRes.data?.items) setInvoices(billRes.data.items);
      }),
      apiClient<ReviewItem[]>('/reviews/my').then((revRes) => {
        if (revRes.success && Array.isArray(revRes.data)) setReviews(revRes.data);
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
            const firstId = convRes.data[0].id || convRes.data[0]._id || '';
            if (firstId) setActiveConvId((prev) => prev ?? firstId);
          }
        }
      }),
    ]);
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

  const openBookingDetail = async (id: string) => {
    const res = await apiClient<{
      booking: BookingItem & { statusHistory?: Array<{ status: string; note?: string; changedAt: string }> };
      quotations: QuotationItem[];
    }>(`/bookings/${id}`);
    if (res.success && res.data) {
      setSelectedBooking(res.data);
    }
  };

  const respondQuotation = async (quotationId: string, action: 'ACCEPT' | 'REJECT') => {
    const res = await apiClient(`/bookings/quotations/${quotationId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    if (res.success) {
      setFeedbackMsg(`Quotation ${action === 'ACCEPT' ? 'accepted' : 'declined'}.`);
      await Promise.all([
        loadAll(),
        selectedBooking ? openBookingDetail(selectedBooking.booking._id) : Promise.resolve(),
      ]);
    } else {
      setFeedbackMsg(res.error?.message || 'Failed to respond to quotation.');
    }
  };

  const cancelBooking = async (bookingId: string) => {
    const res = await apiClient(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED', note: 'Cancelled by customer' }),
    });
    if (res.success) {
      setFeedbackMsg('Booking cancelled.');
      setSelectedBooking(null);
      await loadAll();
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
        setFeedbackMsg(res.error?.message || 'Unable to send message.');
      }
    } finally {
      setSubmittingAction(false);
    }
  };

  const openReviewForm = (bookingId: string) => {
    setReviewBookingId(bookingId);
    setOverallRating(0);
    setHoveredRating(0);
    setReviewComment('');
    setReviewError('');
  };

  const closeReviewForm = () => {
    setReviewBookingId(null);
    setHoveredRating(0);
    setReviewError('');
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBookingId || submittingAction || reviewSubmitLockRef.current) return;
    if (overallRating < 1 || overallRating > 5) {
      setReviewError('Please select a star rating from 1 to 5.');
      return;
    }
    const trimmedComment = reviewComment.trim();
    if (trimmedComment.length < 10) {
      setReviewError('Please share at least 10 characters in your review.');
      return;
    }

    reviewSubmitLockRef.current = true;
    setSubmittingAction(true);
    setReviewError('');
    try {
      const res = await apiClient('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: reviewBookingId,
          overallRating,
          serviceRating: overallRating,
          comment: trimmedComment,
        }),
      });
      if (res.success) {
        setReviewBookingId(null);
        setOverallRating(0);
        setHoveredRating(0);
        setReviewComment('');
        setReviewError('');
        setFeedbackMsg('Thank you! Your review has been published.');
        await loadAll();
      } else {
        setReviewError(res.error?.message || 'Unable to submit review. Please try again.');
      }
    } finally {
      reviewSubmitLockRef.current = false;
      setSubmittingAction(false);
    }
  };

  const pendingCount = bookings.filter((b) =>
    ['PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT', 'AWAITING_CUSTOMER_APPROVAL'].includes(b.status)
  ).length;
  const activeCount = bookings.filter((b) =>
    ['ACCEPTED', 'IN_PROGRESS', 'ADDITIONAL_INFO_REQUIRED'].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const unreadMessagesCount = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  const NAV_ITEMS: Array<{ id: CustomerTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bookings', label: 'My Bookings', icon: Briefcase, badge: bookings.length },
    { id: 'consultations', label: 'Consultations', icon: ExternalLink, badge: consultantBookings.length },
    { id: 'clinics', label: 'Studio & Clinics', icon: Video },
    { id: 'team', label: 'Build Legal Team', icon: Users },
    { id: 'engagements', label: 'Engagements & Req.', icon: Scale },
    { id: 'compliance', label: 'Compliance Calendar', icon: Calendar },
    { id: 'quotations', label: 'Quotations', icon: FileText },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: unreadMessagesCount },
    { id: 'documents', label: 'Documents', icon: FolderOpen },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'invoices', label: 'Invoices & Billing', icon: Receipt },
    { id: 'applications', label: 'My Applications', icon: ClipboardList },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'account', label: 'Account Settings', icon: Settings },
  ];

  return (
    <div className="lp-app-shell min-h-screen flex flex-col lg:flex-row">
      {/* Sidebar (Desktop hover-expand / auto-collapse; Mobile toggle unchanged) */}
      <aside
        onMouseEnter={() => setSidebarHovered(true)}
        onMouseLeave={() => setSidebarHovered(false)}
        className={`border-b lg:border-b-0 lg:border-r border-[var(--lp-border)] bg-[var(--lp-surface)] p-4 flex flex-col justify-between lg:shrink-0 overflow-hidden transition-[width] duration-200 ease-in-out print:hidden ${
          sidebarHovered ? 'lg:w-[272px]' : 'lg:w-[76px] lg:px-2.5'
        }`}
      >
        <div>
          <div className={`flex items-center mb-6 ${sidebarHovered ? 'justify-between' : 'justify-between lg:justify-center'}`}>
            <Link
              href="/"
              className="flex flex-col gap-1 min-w-0 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] rounded-lg"
              title="MY LEGAL TEAM"
            >
              <span className="inline-flex items-center rounded-lg dark:bg-white/95 dark:px-2 dark:py-1 w-fit max-w-full">
                <img
                  src="/brand/my-legal-team-logo-1.png"
                  alt="Legal Partner"
                  className={`${
                    sidebarHovered ? 'w-[175px] sm:w-[190px]' : 'w-[155px] sm:w-[175px] lg:w-[52px]'
                  } h-auto object-contain`}
                />
              </span>
              <p
                className={`${
                  sidebarHovered ? 'block' : 'lg:hidden'
                } text-[11px] font-bold uppercase tracking-wider text-[var(--lp-accent)] whitespace-nowrap`}
              >
                Customer Portal
              </p>
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="lg:hidden p-2 rounded-lg border border-[var(--lp-border)]"
              aria-label="Toggle dashboard menu"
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
                  title={!sidebarHovered ? item.label : undefined}
                  aria-label={item.label}
                  onClick={() => {
                    setTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`relative w-full flex items-center px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                    sidebarHovered ? 'justify-between' : 'justify-between lg:justify-center lg:px-0'
                  } ${
                    active
                      ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)]'
                      : 'text-[var(--lp-inverse)] hover:bg-[var(--lp-background)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className={sidebarHovered ? 'inline' : 'lg:hidden'}>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] bg-[var(--lp-primary-highlight)] text-white ${
                        !sidebarHovered ? 'lg:absolute lg:top-1 lg:right-1 lg:px-1.5 lg:py-0 lg:text-[9px] lg:leading-tight' : ''
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <Link
              href="/services"
              title={!sidebarHovered ? 'Explore Services' : undefined}
              aria-label="Explore Services"
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[var(--lp-accent)] hover:bg-[var(--lp-background)] mt-3 border border-[var(--lp-border)] whitespace-nowrap ${
                sidebarHovered ? '' : 'lg:justify-center lg:px-0'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className={sidebarHovered ? 'inline' : 'lg:hidden'}>Explore Services</span>
              <ExternalLink className={`w-3 h-3 ml-auto shrink-0 ${sidebarHovered ? 'inline' : 'lg:hidden'}`} aria-hidden="true" />
            </Link>
          </nav>
        </div>

        <div className="hidden lg:block pt-6 border-t border-[var(--lp-border)]/40 space-y-3">
          {sidebarHovered ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs min-w-0">
                  <p className="font-bold text-[var(--lp-inverse)] truncate">{displayName}</p>
                  <p className="text-[var(--lp-muted)] truncate">{user.email}</p>
                </div>
                <ThemeToggle compact />
              </div>
              <Button
                variant="outline"
                onClick={onLogout}
                className="w-full"
                icon={<LogOut className="w-3.5 h-3.5" />}
              >
                Sign Out
              </Button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div
                title={`${displayName} (${user.email})`}
                className="w-9 h-9 rounded-full bg-[var(--lp-inverse)] text-[var(--lp-background)] text-xs font-bold flex items-center justify-center"
              >
                {displayName?.charAt(0).toUpperCase() || 'C'}
              </div>
              <ThemeToggle compact />
              <Button
                variant="outline"
                onClick={onLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="w-full !px-0"
                icon={<LogOut className="w-3.5 h-3.5" />}
              />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 max-w-6xl space-y-6 transition-all duration-200 ease-in-out print:p-0 print:max-w-none print:space-y-0">
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div>
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">
              Welcome, {displayName}
            </h1>
            <p className="text-sm text-[var(--lp-muted)]">
              Track your legal service bookings, quotations, documents, and provider messages.
            </p>
          </div>
          <Link href="/services">
            <Button variant="primary" icon={<Search className="w-3.5 h-3.5" />}>
              Book New Service
            </Button>
          </Link>
        </div>

        {feedbackMsg && (
          <div className="p-3 rounded-xl border border-[var(--lp-accent)] bg-[var(--lp-surface)] text-xs font-bold text-[var(--lp-inverse)] flex items-center justify-between">
            <span>{feedbackMsg}</span>
            <button type="button" onClick={() => setFeedbackMsg('')}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Bookings', value: bookings.length },
                { label: 'Pending Requests', value: pendingCount },
                { label: 'Active Services', value: activeCount },
                { label: 'Completed', value: completedCount },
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

            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <div className="flex items-center justify-between">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Recent Bookings</h2>
                <Button variant="ghost" onClick={() => setTab('bookings')}>
                  View All
                </Button>
              </div>
              {bookings.length === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-sm text-[var(--lp-muted)]">You have not booked any legal services yet.</p>
                  <Link href="/services">
                    <Button variant="primary">Explore Marketplace</Button>
                  </Link>
                </div>
              ) : (
                <AnimatedList
                  items={bookings.slice(0, 5)}
                  keyExtractor={(bk) => bk._id}
                  renderItem={(bk) => (
                    <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[var(--lp-inverse)]">
                          {bk.serviceId?.title || 'Legal Service'}
                        </p>
                        <p className="text-xs text-[var(--lp-muted)]">
                          {bk.bookingCode} · {bk.companyId?.name || 'Provider'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge tone={bk.status === 'COMPLETED' ? 'accent' : 'neutral'}>
                          {bk.status.replace(/_/g, ' ')}
                        </StatusBadge>
                        <Button variant="compact" onClick={() => openBookingDetail(bk._id)}>
                          Details
                        </Button>
                      </div>
                    </div>
                  )}
                />
              )}
            </Card>
          </div>
        )}

        {/* MY CONSULTATIONS (PAID CONSULTANT BOOKINGS) */}
        {tab === 'consultations' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">My Consultations</h2>
            {consultantBookings.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">
                No consultant sessions booked yet. Browse verified consultants on the{' '}
                <Link href="/#consultants" className="text-[var(--lp-accent)] underline">homepage</Link>.
              </p>
            ) : (
              <div className="space-y-3">
                {consultantBookings.map((cb) => (
                  <div key={cb._id} className="p-4 rounded-xl border border-[var(--lp-border)] text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm text-[var(--lp-inverse)]">
                          {cb.consultantId?.name || 'Legal Consultant'}
                        </span>
                        <span className="text-[var(--lp-muted)] ml-2">({cb.bookingCode})</span>
                      </div>
                      <StatusBadge
                        tone={
                          cb.status === 'confirmed' || cb.status === 'completed'
                            ? 'accent'
                            : cb.status === 'held'
                              ? 'neutral'
                              : 'highlight'
                        }
                      >
                        {cb.status.toUpperCase()}
                      </StatusBadge>
                    </div>
                    <p className="text-[var(--lp-muted)]">
                      {cb.date} at {cb.startTime} ({cb.durationMinutes} min) &middot;{' '}
                      <strong className="text-[var(--lp-inverse)]">
                        {cb.currency} {cb.totalAmount.toLocaleString()}
                      </strong>
                    </p>
                    <p className="text-[var(--lp-text)]">{cb.workDetails}</p>
                    {cb.cancellationReason && (
                      <p className="text-red-700 font-medium">{cb.cancellationReason}</p>
                    )}
                    {cb.meetingLink && (
                      <a
                        href={cb.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[var(--lp-accent)] font-semibold hover:underline"
                      >
                        Join Consultation Meeting <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* MY BOOKINGS & QUOTATIONS */}
        {(tab === 'bookings' || tab === 'quotations') && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
              {tab === 'quotations' ? 'Quotations & Service Requests' : 'My Bookings'}
            </h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">No bookings found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--lp-border)]">
                      <th className="py-2.5 px-3">Booking ID</th>
                      <th className="py-2.5 px-3">Service</th>
                      <th className="py-2.5 px-3">Provider</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings
                      .filter((b) =>
                        tab === 'quotations'
                          ? b.pricingModel === 'QUOTATION' || b.status === 'QUOTATION_SENT'
                          : true
                      )
                      .map((bk) => (
                        <tr key={bk._id} className="border-b border-[var(--lp-border)]/30">
                          <td className="py-3 px-3 font-bold text-[var(--lp-inverse)]">{bk.bookingCode}</td>
                          <td className="py-3 px-3">{bk.serviceId?.title || '—'}</td>
                          <td className="py-3 px-3">{bk.companyId?.name || '—'}</td>
                          <td className="py-3 px-3">
                            {bk.agreedPrice !== undefined
                              ? `${bk.currency} ${bk.agreedPrice.toLocaleString()}`
                              : 'Pending Quote'}
                          </td>
                          <td className="py-3 px-3">
                            <StatusBadge tone={bk.status === 'COMPLETED' ? 'accent' : 'neutral'}>
                              {bk.status.replace(/_/g, ' ')}
                            </StatusBadge>
                          </td>
                          <td className="py-3 px-3 text-right space-x-2">
                            <Button variant="compact" onClick={() => openBookingDetail(bk._id)}>
                              View Details
                            </Button>
                            {(() => {
                              const inv = invoices.find(
                                (i) =>
                                  (typeof i.bookingId === 'object' ? i.bookingId?._id : i.bookingId) === bk._id
                              );
                              return inv ? (
                                <Button variant="compact" onClick={() => setSelectedInvoiceId(inv._id)}>
                                  Invoice
                                </Button>
                              ) : null;
                            })()}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {/* MESSAGES */}
        {tab === 'messages' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <Card className="md:col-span-4 p-4 space-y-2 bg-[var(--lp-background)]">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)] mb-2">
                Booking Conversations
              </h2>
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
                          ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)] border-[var(--lp-inverse)]'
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

            <Card className="md:col-span-8 p-5 flex flex-col justify-between min-h-[380px] bg-[var(--lp-background)]">
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <p className="text-xs text-[var(--lp-muted)]">Select a conversation or send a message below.</p>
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
                      <p className="text-[var(--lp-text)] mt-1">{m.text ?? m.body}</p>
                    </div>
                  ))
                )}
              </div>

              {activeConvId && (
                <form onSubmit={sendMessage} className="flex gap-2 pt-4 border-t border-[var(--lp-border)]/30">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Write a message to the service provider..."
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

        {/* DOCUMENTS */}
        {tab === 'documents' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">My Documents</h2>
            {documents.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">No uploaded documents yet.</p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc._id}
                    className="p-3.5 rounded-xl border border-[var(--lp-border)] flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-[var(--lp-inverse)]">{doc.title}</p>
                      <p className="text-[var(--lp-muted)]">
                        {doc.fileName} · {(doc.sizeBytes / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <a
                      href={`${API_BASE_URL}/documents/${doc._id}/download`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="compact" icon={<Download className="w-3.5 h-3.5" />}>
                        Download
                      </Button>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* REVIEWS */}
        {tab === 'reviews' && (() => {
          const reviewedBookingIds = new Set(
            reviews.map((rev) => String(rev.bookingId || ''))
          );
          const pendingReviewBookings = bookings.filter(
            (bk) => bk.status === 'COMPLETED' && !reviewedBookingIds.has(String(bk._id))
          );
          const activePreviewRating = hoveredRating || overallRating;

          return (
            <div className="space-y-6">
              {/* Pending Reviews */}
              <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">My Reviews</h2>
                    <p className="text-xs text-[var(--lp-muted)] mt-0.5">
                      Rate completed legal services and view your submitted feedback.
                    </p>
                  </div>
                </div>

                <div className="pt-2 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                      Pending Reviews ({pendingReviewBookings.length})
                    </h3>
                  </div>

                  {pendingReviewBookings.length === 0 ? (
                    <p className="text-sm text-[var(--lp-muted)] py-2">
                      No completed services are available for review.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingReviewBookings.map((bk) => {
                        const isOpen = reviewBookingId === bk._id;
                        return (
                          <div
                            key={bk._id}
                            className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 space-y-4"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-[var(--lp-inverse)]">
                                    {bk.serviceId?.title || 'Legal Service'}
                                  </span>
                                  <StatusBadge tone="accent">COMPLETED</StatusBadge>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--lp-muted)]">
                                  {bk.companyId?.name && <span>Provider: {bk.companyId.name}</span>}
                                  <span className="font-mono">Ref: {bk.bookingCode}</span>
                                  {bk.completedAt && (
                                    <span>
                                      Completed: {new Date(bk.completedAt).toLocaleDateString()}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {!isOpen && (
                                <Button
                                  type="button"
                                  variant="primary"
                                  className="shrink-0"
                                  onClick={() => openReviewForm(bk._id)}
                                >
                                  Leave Review
                                </Button>
                              )}
                            </div>

                            {isOpen && (
                              <form
                                onSubmit={submitReview}
                                className="pt-3 border-t border-[var(--lp-border)] space-y-4"
                              >
                                <div className="space-y-2">
                                  <label className="lp-label">Your Rating *</label>
                                  <div className="flex flex-wrap items-center gap-3">
                                    <div
                                      role="radiogroup"
                                      aria-label="Star rating"
                                      onMouseLeave={() => setHoveredRating(0)}
                                      className="inline-flex items-center gap-1"
                                    >
                                      {[1, 2, 3, 4, 5].map((star) => {
                                        const filled = star <= activePreviewRating;
                                        return (
                                          <button
                                            key={star}
                                            type="button"
                                            role="radio"
                                            aria-checked={overallRating === star}
                                            aria-label={`Rate ${star} out of 5 stars - ${RATING_LABELS[star]}`}
                                            onMouseEnter={() => setHoveredRating(star)}
                                            onFocus={() => setHoveredRating(star)}
                                            onBlur={() => setHoveredRating(0)}
                                            onClick={() => {
                                              setOverallRating(star);
                                              setReviewError('');
                                            }}
                                            className="p-1 rounded focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] transition-transform hover:scale-110"
                                          >
                                            <Star
                                              className={`w-7 h-7 transition-colors ${
                                                filled
                                                  ? 'text-[#FBBC04] fill-[#FBBC04]'
                                                  : 'text-slate-400 dark:text-slate-500'
                                              }`}
                                              aria-hidden="true"
                                            />
                                          </button>
                                        );
                                      })}
                                    </div>
                                    <span className="text-sm font-semibold text-[var(--lp-inverse)]">
                                      {activePreviewRating > 0
                                        ? `${activePreviewRating}/5 – ${RATING_LABELS[activePreviewRating]}`
                                        : 'Select a rating'}
                                    </span>
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  <label className="lp-label" htmlFor={`review-comment-${bk._id}`}>
                                    Review Description *
                                  </label>
                                  <textarea
                                    id={`review-comment-${bk._id}`}
                                    required
                                    minLength={10}
                                    maxLength={2000}
                                    rows={3}
                                    value={reviewComment}
                                    onChange={(e) => {
                                      setReviewComment(e.target.value);
                                      if (reviewError) setReviewError('');
                                    }}
                                    placeholder="Share your experience with this legal service..."
                                    className="lp-input"
                                  />
                                </div>

                                {reviewError && (
                                  <p
                                    role="alert"
                                    className="text-xs font-semibold text-rose-600 dark:text-rose-400"
                                  >
                                    {reviewError}
                                  </p>
                                )}

                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    disabled={submittingAction}
                                    onClick={closeReviewForm}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="submit"
                                    variant="primary"
                                    loading={submittingAction}
                                  >
                                    Submit Review
                                  </Button>
                                </div>
                              </form>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Card>

              {/* Submitted Reviews */}
              <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                  Submitted Reviews ({reviews.length})
                </h3>
                {reviews.length === 0 ? (
                  <p className="text-sm text-[var(--lp-muted)] py-2">
                    You haven&apos;t submitted any reviews yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((rev) => {
                      const ratingVal = Math.max(0, Math.min(5, Math.round(rev.overallRating)));
                      return (
                        <div
                          key={rev._id}
                          className="p-4 rounded-xl border border-[var(--lp-border)] space-y-2"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[var(--lp-inverse)]">
                                {rev.serviceId?.title || 'Legal Service'}
                              </p>
                              {rev.companyId?.name && (
                                <p className="text-xs text-[var(--lp-muted)]">
                                  Provider: {rev.companyId.name}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className="inline-flex items-center gap-0.5"
                                aria-label={`Rated ${ratingVal} out of 5 stars`}
                              >
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-4 h-4 ${
                                      star <= ratingVal
                                        ? 'text-[#FBBC04] fill-[#FBBC04]'
                                        : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                    aria-hidden="true"
                                  />
                                ))}
                              </span>
                              <span className="text-xs font-bold text-[var(--lp-accent)]">
                                {ratingVal}/5
                              </span>
                            </div>
                          </div>
                          <p className="text-sm text-[var(--lp-text)]">{rev.comment}</p>
                          {rev.createdAt && (
                            <p className="text-[11px] text-[var(--lp-muted)]">
                              Submitted on {new Date(rev.createdAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          );
        })()}

        {/* INVOICES */}
        {tab === 'invoices' && (
          <div className="space-y-6">
          <Card className="p-6 space-y-4 bg-[var(--lp-background)] print:border-0 print:shadow-none print:p-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">My Invoices</h2>
                <p className="text-xs text-[var(--lp-muted)] print:hidden">
                  View issued invoices, download PDFs, and track payment status.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 print:hidden">
                <input
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Search invoice # or service..."
                  className="px-3 py-1.5 text-xs rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)]"
                />
                <select
                  value={invStatus}
                  onChange={(e) => setInvStatus(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)]"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ISSUED">Issued</option>
                  <option value="UNPAID">Unpaid</option>
                  <option value="PARTIALLY_PAID">Partially Paid</option>
                  <option value="PAID">Paid</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="VOID">Void</option>
                </select>
                <select
                  value={invProvider}
                  onChange={(e) => setInvProvider(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)]"
                >
                  <option value="ALL">All Providers</option>
                  {Array.from(
                    new Set(
                      invoices
                        .map((i) => (typeof i.companyId === 'object' ? i.companyId?.name : undefined))
                        .filter(Boolean) as string[]
                    )
                  ).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={invSort}
                  onChange={(e) => setInvSort(e.target.value as 'newest' | 'oldest' | 'amount_desc')}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)]"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="amount_desc">Highest Amount</option>
                </select>
              </div>
            </div>

            {(() => {
              const filtered = invoices
                .filter((inv) => {
                  const eff = inv.effectiveStatus || inv.status;
                  if (invStatus !== 'ALL' && eff !== invStatus) return false;
                  const provName = typeof inv.companyId === 'object' ? inv.companyId?.name || '' : '';
                  if (invProvider !== 'ALL' && provName !== invProvider) return false;
                  if (invSearch.trim()) {
                    const q = invSearch.trim().toLowerCase();
                    if (
                      !inv.invoiceNumber.toLowerCase().includes(q) &&
                      !(inv.serviceName || '').toLowerCase().includes(q)
                    ) {
                      return false;
                    }
                  }
                  return true;
                })
                .sort((a, b) => {
                  if (invSort === 'oldest') return new Date(a.issuedAt).getTime() - new Date(b.issuedAt).getTime();
                  if (invSort === 'amount_desc') return b.totalAmount - a.totalAmount;
                  return new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime();
                });

              if (filtered.length === 0) {
                return <p className="text-sm text-[var(--lp-muted)]">No matching invoices found.</p>;
              }

              return (
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-left text-xs print:table-fixed print:text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                        <th className="py-2.5 px-3 print:px-2 print:w-[15%]">Invoice #</th>
                        <th className="py-2.5 px-3 print:px-2 print:w-[17%]">Service</th>
                        <th className="py-2.5 px-3 print:px-2 print:w-[15%]">Provider</th>
                        <th className="py-2.5 px-3 print:px-2 print:w-[18%]">Booking</th>
                        <th className="py-2.5 px-3 print:px-2 print:w-[13%]">Issued / Due</th>
                        <th className="py-2.5 px-3 print:px-2 print:w-[12%]">Total</th>
                        <th className="py-2.5 px-3 print:px-2 print:w-[10%] print:text-right">Status</th>
                        <th className="py-2.5 px-3 text-right print:hidden">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((inv) => {
                        const eff = inv.effectiveStatus || inv.status;
                        const bkObj = typeof inv.bookingId === 'object' ? inv.bookingId : undefined;
                        const compObj = typeof inv.companyId === 'object' ? inv.companyId : undefined;
                        return (
                          <tr key={inv._id} className="border-b border-[var(--lp-border)]/60 print:break-inside-avoid">
                            <td className="py-3 px-3 print:px-2 font-mono font-bold text-[var(--lp-inverse)] break-words">
                              {inv.invoiceNumber}
                            </td>
                            <td className="py-3 px-3 print:px-2 break-words">{inv.serviceName || 'Legal Service'}</td>
                            <td className="py-3 px-3 print:px-2 break-words">{compObj?.name || '—'}</td>
                            <td className="py-3 px-3 print:px-2 font-mono break-words">{bkObj?.bookingCode || '—'}</td>
                            <td className="py-3 px-3 print:px-2 text-[var(--lp-muted)]">
                              {new Date(inv.issuedAt).toLocaleDateString()}
                              {inv.dueDate && (
                                <span className="block text-[11px]">
                                  Due: {new Date(inv.dueDate).toLocaleDateString()}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 print:px-2 font-bold text-[var(--lp-inverse)] whitespace-nowrap">
                              {inv.currency} {inv.totalAmount.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 print:px-2 print:text-right">
                              <StatusBadge tone={getInvoiceStatusTone(eff)}>{eff}</StatusBadge>
                            </td>
                            <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap print:hidden">
                              <Button variant="compact" onClick={() => setSelectedInvoiceId(inv._id)}>
                                View Invoice
                              </Button>
                              {bkObj?._id && (
                                <Button variant="compact" onClick={() => openBookingDetail(bkObj._id!)}>
                                  Booking
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </Card>
          </div>
        )}

        {/* STUDIO & CLINICS */}
        {tab === 'clinics' && <ConsultationAndWorkshopHubPanel role="CUSTOMER" />}

        {/* BUILD YOUR LEGAL TEAM */}
        {tab === 'team' && <CollaborationHubPanel role="CUSTOMER" />}

        {/* ENGAGEMENTS & REQUIREMENTS */}
        {tab === 'engagements' && <RequirementsAndEngagementsPanel role="CUSTOMER" />}

        {/* COMPLIANCE CALENDAR */}
        {tab === 'compliance' && <ComplianceCalendarPanel />}

        {/* MY APPLICATIONS */}
        {tab === 'applications' && <MyApplicationsPanel />}

        {/* NOTIFICATIONS */}
        {tab === 'notifications' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex items-center justify-between">
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Notifications</h2>
              <Button
                variant="compact"
                onClick={async () => {
                  await apiClient('/notifications/read-all', { method: 'POST' });
                  await loadAll();
                }}
              >
                Mark All Read
              </Button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">No notifications.</p>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`p-3.5 rounded-xl border text-xs ${
                      n.isRead ? 'border-[var(--lp-border)]/40 opacity-75' : 'border-[var(--lp-accent)] bg-[var(--lp-surface)]/50'
                    }`}
                  >
                    <p className="font-bold text-[var(--lp-inverse)]">{n.title}</p>
                    <p className="text-[var(--lp-text)] mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === 'account' && (
          <AccountProfileSettings
            initialName={displayName}
            email={user.email}
            onNameUpdated={setDisplayName}
          />
        )}
      </main>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <Card className="w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-5 bg-[var(--lp-background)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[var(--lp-muted)]">{selectedBooking.booking.bookingCode}</p>
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
                  {selectedBooking.booking.serviceId?.title}
                </h2>
              </div>
              <button type="button" onClick={() => setSelectedBooking(null)} className="p-1.5 rounded border border-[var(--lp-border)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] text-xs space-y-1">
              <p>
                <strong>Status:</strong> {selectedBooking.booking.status.replace(/_/g, ' ')}
              </p>
              <p>
                <strong>Requirements:</strong> {selectedBooking.booking.requirementsSummary}
              </p>
            </div>

            {selectedBooking.quotations.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                  Quotations
                </h3>
                {selectedBooking.quotations.map((q) => (
                  <div key={q._id} className="p-4 rounded-xl border border-[var(--lp-border)] space-y-2 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>
                        {q.currency} {q.amount.toLocaleString()}
                      </span>
                      <StatusBadge tone="neutral">{q.status}</StatusBadge>
                    </div>
                    <p>{q.scopeNotes}</p>
                    {q.status === 'SENT' && (
                      <div className="flex gap-2 pt-1">
                        <Button
                          variant="primary"
                          onClick={() => respondQuotation(q._id, 'ACCEPT')}
                          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        >
                          Accept Quotation
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => respondQuotation(q._id, 'REJECT')}
                          icon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {selectedBooking.booking.statusHistory && selectedBooking.booking.statusHistory.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                  Booking Timeline
                </h3>
                <div className="space-y-1.5">
                  {selectedBooking.booking.statusHistory.map((h, i) => (
                    <div key={i} className="text-xs flex justify-between border-b border-[var(--lp-border)]/20 pb-1">
                      <span>
                        <strong>{h.status.replace(/_/g, ' ')}</strong> {h.note ? `— ${h.note}` : ''}
                      </span>
                      <span className="text-[var(--lp-muted)]">
                        {new Date(h.changedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              {['PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT'].includes(selectedBooking.booking.status) && (
                <Button variant="destructive" onClick={() => cancelBooking(selectedBooking.booking._id)}>
                  Cancel Booking
                </Button>
              )}
              <Button variant="outline" onClick={() => setSelectedBooking(null)}>
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}

      <InvoiceDetailModal
        invoiceId={selectedInvoiceId}
        initialInvoice={selectedInvoiceId ? invoices.find((i) => i._id === selectedInvoiceId) ?? null : null}
        role="customer"
        onClose={() => setSelectedInvoiceId(null)}
        onUpdated={loadAll}
      />
    </div>
  );
}
