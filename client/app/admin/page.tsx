'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  LayoutDashboard,
  CheckSquare,
  Users,
  Building2,
  Briefcase,
  ClipboardList,
  Receipt,
  KeyRound,
  BarChart3,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Download,
  UserPlus,
  FileText,
  MessageSquare,
  Tag,
  UserCheck,
  Bell,
  ArrowUpRight,
} from 'lucide-react';
import {
  AdminNotificationBell,
  AdminNotificationsCenter,
} from '@/components/admin/AdminNotificationsPanel';
import { AdminExportToolbar } from '@/components/admin/AdminExportToolbar';
import { AdminGlobalSearchBar } from '@/components/admin/AdminGlobalSearchBar';
import { apiClient } from '@/lib/api';
import { useRealtime } from '@/lib/useRealtime';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CountUp } from '@/components/reactbits/CountUp';
import { AnimatedList } from '@/components/reactbits/AnimatedList';
import { PasswordStrengthChecklist } from '@/components/ui/PasswordStrengthChecklist';
import {
  InvoiceDetailModal,
  getInvoiceStatusTone,
  type InvoiceRecord,
} from '@/components/marketplace/InvoiceDetailModal';

const AccessRequestsSection = dynamic(() =>
  import('./components/AccessRequestsSection').then((m) => m.AccessRequestsSection)
);
const AdminCmsSection = dynamic(() =>
  import('./components/AdminCmsSection').then((m) => m.AdminCmsSection)
);
const AdminAnalyticsSection = dynamic(() =>
  import('./components/AdminAnalyticsSection').then((m) => m.AdminAnalyticsSection)
);
const ContactInquiriesSection = dynamic(() =>
  import('./components/ContactInquiriesSection').then((m) => m.ContactInquiriesSection)
);
const WebsiteSettingsForm = dynamic(() =>
  import('./components/WebsiteSettingsForm').then((m) => m.WebsiteSettingsForm)
);
const PricingPlansManager = dynamic(() =>
  import('./components/PricingPlansManager').then((m) => m.PricingPlansManager)
);
const AccountProfileSettings = dynamic(() =>
  import('@/components/account/AccountProfileSettings').then((m) => m.AccountProfileSettings)
);
const RazorpayStatusCard = dynamic(() =>
  import('./components/RazorpayStatusCard').then((m) => m.RazorpayStatusCard)
);
const PaymentTransactionsSection = dynamic(() =>
  import('./components/PaymentTransactionsSection').then((m) => m.PaymentTransactionsSection)
);
const AdminJobsSection = dynamic(() =>
  import('./components/AdminJobsSection').then((m) => m.AdminJobsSection)
);
const AdminProvidersSection = dynamic(() =>
  import('./components/AdminProvidersSection').then((m) => m.AdminProvidersSection)
);
const AdminConsultantsSection = dynamic(() =>
  import('./components/AdminConsultantsSection').then((m) => m.AdminConsultantsSection)
);
const AdminComplianceAndGovernancePanel = dynamic(() =>
  import('@/components/admin/AdminComplianceAndGovernancePanel').then(
    (m) => m.AdminComplianceAndGovernancePanel
  )
);

type AdminTab =
  | 'dashboard'
  | 'approvals'
  | 'users'
  | 'providers'
  | 'consultants'
  | 'services'
  | 'pricing'
  | 'requests'
  | 'inquiries'
  | 'invoices'
  | 'roles'
  | 'reports'
  | 'logs'
  | 'cms'
  | 'governance'
  | 'notifications'
  | 'settings';

interface OverviewStats {
  totalUsers: number;
  totalCustomers: number;
  totalCompanies: number;
  verifiedProviders: number;
  pendingVerifications: number;
  pendingCategoryApprovals: number;
  approvedCategories: number;
  rejectedApplications: number;
  publishedServices: number;
  pendingServiceApprovals: number;
  totalBookings: number;
  pendingBookings: number;
  inProgressBookings: number;
  completedBookings: number;
  openReports: number;
  totalInvoiced: number;
  totalCollected: number;
  outstandingAmount: number;
  recentRegistrations?: Array<{ _id: string; fullName: string; email: string; role: string; createdAt: string }>;
  recentProviders?: Array<{ _id: string; name: string; verificationStatus: string; createdAt: string }>;
  recentCategories?: Array<{ _id: string; name: string; approvalStatus: string; createdAt: string }>;
  recentBookings?: Array<{
    _id: string;
    bookingCode: string;
    status: string;
    customerId?: { fullName: string };
    companyId?: { name: string };
    createdAt: string;
  }>;
  recentActivities?: Array<{ _id: string; action: string; actorEmail?: string; resource?: string; timestamp: string }>;
}

interface PlatformUser {
  _id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  isSuspended?: boolean;
  createdAt: string;
}

interface ProviderCompany {
  _id: string;
  name: string;
  slug: string;
  headquarters: string;
  legalEntityType: string;
  registrationNumber?: string;
  verificationStatus: string;
  isActive?: boolean;
  ownerId?: { fullName: string; email: string };
  createdAt?: string;
}

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  approvalStatus?: 'APPROVED' | 'PENDING' | 'REJECTED';
  rejectionReason?: string;
  submittedBy?: { fullName: string; email: string };
  submittedCompanyId?: { name: string };
  reviewedAt?: string;
  createdAt?: string;
}

interface ServiceItem {
  _id: string;
  title: string;
  slug: string;
  status: string;
  pricingModel: string;
  price?: number;
  currency: string;
  companyId?: { name: string };
  categoryId?: { name: string };
}

interface BookingItem {
  _id: string;
  bookingCode: string;
  status: string;
  agreedPrice?: number;
  currency?: string;
  serviceId?: { title: string };
  companyId?: { name: string };
  customerId?: { fullName: string; email?: string };
  createdAt: string;
}

interface AuditEntry {
  _id: string;
  action: string;
  actorEmail?: string;
  actorRole?: string;
  resource?: string;
  resourceId?: string;
  timestamp: string;
  hash?: string;
}

export default function LegalPartnerAdminPanel() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; role: string; fullName: string } | null>(
    null
  );

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [approvalSubTab, setApprovalSubTab] = useState<'providers' | 'categories' | 'services' | 'rejected'>('providers');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Core data states
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [providers, setProviders] = useState<ProviderCompany[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [newInquiriesCount, setNewInquiriesCount] = useState(0);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [invoiceSummary, setInvoiceSummary] = useState({ totalInvoiced: 0, totalCollected: 0, outstanding: 0 });
  const [rolesMatrix, setRolesMatrix] = useState<Record<string, string[]>>({});
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [settings, setSettings] = useState<Array<{ key: string; value: unknown; description?: string }>>([]);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userSubView, setUserSubView] = useState<'directory' | 'access-requests'>('directory');
  const [catSearch, setCatSearch] = useState('');
  const [catStatusFilter, setCatStatusFilter] = useState('ALL');
  const [svcSearch, setSvcSearch] = useState('');
  const [svcStatusFilter, setSvcStatusFilter] = useState('ALL');
  const [providerStatusFilter, setProviderStatusFilter] = useState('ALL');
  const [reqStatusFilter, setReqStatusFilter] = useState('ALL');

  // Bulk Approval Center state
  const [selectedApprovalIds, setSelectedApprovalIds] = useState<string[]>([]);
  const [bulkConfirm, setBulkConfirm] = useState<{
    kind: 'provider' | 'category' | 'service';
    action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES';
    ids: string[];
    names: string[];
  } | null>(null);
  const [bulkReason, setBulkReason] = useState('');
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  // Modals
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{
    kind: 'provider' | 'category' | 'service';
    id: string;
    label: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'CUSTOMER',
  });
  const [newUserPwdFocused, setNewUserPwdFocused] = useState(false);
  const [resetPwdUser, setResetPwdUser] = useState<PlatformUser | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [resetPwdFocused, setResetPwdFocused] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  // Auth gate (hydrates immediately from localStorage while verifying /auth/me)
  useEffect(() => {
    let hydrated = false;
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('lp_user');
      const storedToken = localStorage.getItem('lp_token');
      if (storedUser && storedToken) {
        try {
          const parsed = JSON.parse(storedUser);
          if (parsed?.role === 'SUPER_ADMIN' || parsed?.role === 'PLATFORM_ADMIN') {
            setCurrentUser(parsed);
            setAuthChecked(true);
            hydrated = true;
          }
        } catch {
          // ignore
        }
      }
    }

    apiClient<{ user: { id: string; email: string; role: string; fullName: string } }>('/auth/me')
      .then((res) => {
        if (res.success && res.data?.user) {
          if (res.data.user.role === 'SUPER_ADMIN' || res.data.user.role === 'PLATFORM_ADMIN') {
            setCurrentUser(res.data.user);
            setAuthChecked(true);
            return;
          }
        } else if (res.error?.code !== 'UNAUTHORIZED' && res.error?.code !== 'SESSION_EXPIRED' && hydrated) {
          return;
        }
        router.push('/auth/login?redirect=/admin');
      })
      .catch(() => {
        if (!hydrated) router.push('/auth/login?redirect=/admin');
      });
  }, [router]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.allSettled([
        apiClient<OverviewStats>('/marketplace-admin/overview').then((ovRes) => {
          if (ovRes.success && ovRes.data) setOverview(ovRes.data);
          setLoading(false);
        }),
        apiClient<ProviderCompany[]>('/marketplace-admin/providers').then((provRes) => {
          if (provRes.success && Array.isArray(provRes.data)) setProviders(provRes.data);
        }),
        apiClient<CategoryItem[]>('/marketplace-admin/categories').then((catRes) => {
          if (catRes.success && Array.isArray(catRes.data)) setCategories(catRes.data);
        }),
        apiClient<ServiceItem[]>('/marketplace-admin/services').then((svcRes) => {
          if (svcRes.success && Array.isArray(svcRes.data)) setServices(svcRes.data);
        }),
        apiClient<BookingItem[]>('/marketplace-admin/bookings').then((bkRes) => {
          if (bkRes.success && Array.isArray(bkRes.data)) setBookings(bkRes.data);
        }),
        apiClient<Array<{ status: string }>>('/cms-admin/enquiries').then((enqRes) => {
          if (enqRes.success && Array.isArray(enqRes.data)) {
            setNewInquiriesCount(enqRes.data.filter((item) => item.status === 'NEW').length);
          }
        }),
        apiClient<{ items: InvoiceRecord[]; summary: { totalInvoiced: number; totalCollected: number; outstanding: number } }>(
          '/marketplace-admin/invoices'
        ).then((invRes) => {
          if (invRes.success && invRes.data) {
            setInvoices(invRes.data.items || []);
            if (invRes.data.summary) setInvoiceSummary(invRes.data.summary);
          }
        }),
        apiClient<{ users: PlatformUser[] }>('/admin/users').then((usrRes) => {
          if (usrRes.success && usrRes.data?.users) setUsers(usrRes.data.users);
        }),
        apiClient<{ matrix: Record<string, string[]> }>('/admin/roles').then((roleRes) => {
          if (roleRes.success && roleRes.data?.matrix) setRolesMatrix(roleRes.data.matrix);
        }),
        apiClient<{ logs: AuditEntry[] }>('/admin/audit-logs').then((logRes) => {
          if (logRes.success && logRes.data?.logs) setAuditLogs(logRes.data.logs);
        }),
        apiClient<{ settings: Array<{ key: string; value: unknown; description?: string }> }>('/admin/settings').then((setRes) => {
          if (setRes.success && setRes.data?.settings) setSettings(setRes.data.settings);
        }),
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authChecked) {
      loadAll();
    }
  }, [authChecked, loadAll]);

  useRealtime(
    useCallback(() => {
      if (authChecked) loadAll();
    }, [authChecked, loadAll]),
    authChecked
  );

  // Approval & Moderation Actions
  const handleApproveProvider = async (prov: ProviderCompany) => {
    if (!window.confirm(`Approve "${prov.name}" as a verified Legal Service Provider?`)) return;
    const res = await apiClient(`/marketplace-admin/providers/${prov._id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'VERIFIED' }),
    });
    if (res.success) {
      showToast('success', `${prov.name} approved and verified.`);
      await loadAll();
    } else {
      showToast('error', res.error?.message || 'Failed to approve provider.');
    }
  };

  const handleApproveCategory = async (cat: CategoryItem) => {
    if (!window.confirm(`Approve category "${cat.name}" for public marketplace use?`)) return;
    const res = await apiClient(`/marketplace-admin/categories/${cat._id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'APPROVE' }),
    });
    if (res.success) {
      showToast('success', `Category "${cat.name}" approved.`);
      await loadAll();
    } else {
      showToast('error', res.error?.message || 'Failed to approve category.');
    }
  };

  const handleApproveService = async (svc: ServiceItem) => {
    if (!window.confirm(`Approve and activate service "${svc.title}"?`)) return;
    const res = await apiClient(`/marketplace-admin/services/${svc._id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
    if (res.success) {
      showToast('success', `Service "${svc.title}" activated.`);
      await loadAll();
    } else {
      showToast('error', res.error?.message || 'Failed to approve service.');
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    let res;
    if (rejectTarget.kind === 'provider') {
      res = await apiClient(`/marketplace-admin/providers/${rejectTarget.id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'REJECTED', notes: rejectReason.trim() }),
      });
    } else if (rejectTarget.kind === 'category') {
      res = await apiClient(`/marketplace-admin/categories/${rejectTarget.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'REJECT', rejectionReason: rejectReason.trim() }),
      });
    } else {
      res = await apiClient(`/marketplace-admin/services/${rejectTarget.id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'REJECTED', moderationNotes: rejectReason.trim() }),
      });
    }
    if (res.success) {
      showToast('success', `${rejectTarget.label} rejected.`);
      setRejectTarget(null);
      setRejectReason('');
      await loadAll();
    } else {
      showToast('error', res.error?.message || 'Rejection failed.');
    }
  };

  const handleToggleUserStatus = async (u: PlatformUser) => {
    const nextSuspended = !u.isSuspended;
    const res = await apiClient(`/admin/users/${u._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        isActive: !nextSuspended,
        isSuspended: nextSuspended,
        suspendedReason: nextSuspended ? 'Deactivated by Platform Admin' : undefined,
      }),
    });
    if (res.success) {
      showToast('success', `${u.fullName} ${nextSuspended ? 'deactivated' : 'activated'}.`);
      await loadAll();
    } else {
      showToast('error', res.error?.message || 'Failed to update user status.');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiClient('/admin/users', {
      method: 'POST',
      body: JSON.stringify(newUserForm),
    });
    if (res.success) {
      showToast('success', `Account created for ${newUserForm.email}.`);
      setCreateUserOpen(false);
      setNewUserForm({ fullName: '', email: '', password: '', role: 'CUSTOMER' });
      await loadAll();
    } else {
      showToast('error', res.error?.message || 'Failed to create user.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdUser || resetPwdValue.length < 8) return;
    const res = await apiClient(`/admin/users/${resetPwdUser._id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword: resetPwdValue }),
    });
    if (res.success) {
      showToast('success', `Password updated for ${resetPwdUser.email}.`);
      setResetPwdUser(null);
      setResetPwdValue('');
    } else {
      showToast('error', res.error?.message || 'Password reset failed.');
    }
  };

  const handleExport = async (dataset: 'users' | 'audit_logs', format: 'csv' | 'json') => {
    const res = await apiClient<unknown>('/admin/reports/export', {
      method: 'POST',
      body: JSON.stringify({ dataset, format }),
    });
    if (res.success && res.data) {
      const content = typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2);
      const blob = new Blob([content], { type: format === 'csv' ? 'text/csv' : 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `legal-partner-${dataset}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('success', `Exported ${dataset}.${format}`);
    } else {
      showToast('error', 'Export failed.');
    }
  };

  const handleLogout = async () => {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('lp_user');
    localStorage.removeItem('lp_token');
    sessionStorage.clear();
    router.push('/auth/login');
  };

  const pendingProviders = useMemo(
    () => providers.filter((p) => ['SUBMITTED', 'UNDER_REVIEW', 'PENDING'].includes(p.verificationStatus)),
    [providers]
  );
  const pendingCategories = useMemo(
    () => categories.filter((c) => c.approvalStatus === 'PENDING'),
    [categories]
  );
  const pendingServices = useMemo(
    () => services.filter((s) => s.status === 'PENDING_APPROVAL'),
    [services]
  );
  const totalPendingApprovals = pendingProviders.length + pendingCategories.length + pendingServices.length;

  const NAV_ITEMS: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'approvals', label: 'Approvals', icon: CheckSquare, badge: totalPendingApprovals },
    { id: 'users', label: 'Users & Clients', icon: Users, badge: users.length },
    { id: 'providers', label: 'Service Providers', icon: Building2, badge: providers.length },
    { id: 'consultants', label: 'Consultants', icon: UserCheck },
    { id: 'services', label: 'Service Management', icon: Briefcase, badge: services.length },
    { id: 'pricing', label: 'Pricing Management', icon: Tag },
    { id: 'requests', label: 'Service Requests', icon: ClipboardList, badge: bookings.length },
    { id: 'inquiries', label: 'Contact Inquiries', icon: MessageSquare, badge: newInquiriesCount },
    { id: 'invoices', label: 'Invoices & Payments', icon: Receipt, badge: invoices.length },
    { id: 'roles', label: 'Roles & Permissions', icon: KeyRound },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'logs', label: 'Activity Logs', icon: ShieldCheck },
    { id: 'cms', label: 'Content & CMS', icon: FileText },
    { id: 'governance', label: 'Compliance & Rule 36', icon: ShieldCheck },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  if (!authChecked) {
    return (
      <div className="lp-app-shell min-h-screen flex items-center justify-center">
        <p className="text-xs font-mono text-[var(--lp-muted)]">Verifying administrator session...</p>
      </div>
    );
  }

  return (
    <div className="lp-app-shell min-h-screen flex flex-col lg:flex-row">
      {/* Sidebar (matches Customer & Provider Dashboards) */}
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
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-accent)]">
                Platform Admin
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="lg:hidden p-2 rounded-lg border border-[var(--lp-border)]"
              aria-label="Toggle admin menu"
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

        <div className={`${mobileNavOpen ? 'block' : 'hidden'} lg:block pt-4 border-t border-[var(--lp-border)] space-y-3 mt-6`}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs min-w-0">
              <p className="font-bold text-[var(--lp-inverse)] truncate">{currentUser?.fullName || 'Administrator'}</p>
              <p className="text-[var(--lp-muted)] truncate">{currentUser?.email}</p>
            </div>
            <ThemeToggle compact />
          </div>
          <Button variant="outline" onClick={handleLogout} className="w-full" icon={<LogOut className="w-3.5 h-3.5" />}>
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-7xl w-full space-y-6">
        {feedback && (
          <div
            role="status"
            className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Top Admin Utility Bar (Global Search + Notification Bell) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[var(--lp-border)]/60">
          <AdminGlobalSearchBar
            onSelectResult={(destTab, destFilter, searchText) => {
              setTab(destTab as AdminTab);
              if (destTab === 'users') {
                setUserRoleFilter(destFilter || 'ALL');
                if (searchText) setUserSearch(searchText);
              } else if (destTab === 'providers') {
                setProviderStatusFilter(destFilter || 'ALL');
              } else if (destTab === 'services') {
                setSvcStatusFilter(destFilter || 'ALL');
                if (searchText) setSvcSearch(searchText);
              } else if (destTab === 'requests') {
                setReqStatusFilter(destFilter || 'ALL');
              }
            }}
          />
          <div className="flex items-center gap-2.5 ml-auto">
            <AdminNotificationBell
              onNavigate={(destTab, destFilter) => {
                if (!destTab) return;
                setTab(destTab as AdminTab);
                if (destTab === 'approvals' && (destFilter === 'providers' || destFilter === 'categories' || destFilter === 'services')) {
                  setApprovalSubTab(destFilter);
                } else if (destTab === 'requests' && destFilter) {
                  setReqStatusFilter(destFilter);
                }
              }}
              onOpenAll={() => setTab('notifications')}
            />
          </div>
        </div>

        {/* 1. DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">Marketplace Admin Overview</h1>
                <p className="text-xs text-[var(--lp-muted)] mt-1">
                  Live Legal Partner metrics across users, service providers, categories, bookings, and billing.
                </p>
              </div>
              <Button variant="outline" onClick={loadAll} loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />}>
                Refresh Data
              </Button>
            </div>

            {/* KPI Grid (Clickable Navigation Cards) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total Users',
                  value: overview?.totalUsers ?? users.length,
                  onClick: () => {
                    setUserSubView('directory');
                    setUserRoleFilter('ALL');
                    setTab('users');
                  },
                },
                {
                  label: 'Clients',
                  value: overview?.totalCustomers ?? 0,
                  onClick: () => {
                    setUserSubView('directory');
                    setUserRoleFilter('CLIENT_GROUP');
                    setTab('users');
                  },
                },
                {
                  label: 'Service Providers',
                  value: overview?.totalCompanies ?? providers.length,
                  onClick: () => {
                    setProviderStatusFilter('ALL');
                    setTab('providers');
                  },
                },
                {
                  label: 'Pending Provider Approvals',
                  value: overview?.pendingVerifications ?? pendingProviders.length,
                  onClick: () => {
                    setProviderStatusFilter('PENDING');
                    setTab('providers');
                  },
                },
                {
                  label: 'Pending Category Approvals',
                  value: overview?.pendingCategoryApprovals ?? pendingCategories.length,
                  onClick: () => {
                    setApprovalSubTab('categories');
                    setCatStatusFilter('PENDING');
                    setTab('approvals');
                  },
                },
                {
                  label: 'Approved Categories',
                  value: overview?.approvedCategories ?? 0,
                  onClick: () => {
                    setApprovalSubTab('categories');
                    setCatStatusFilter('APPROVED');
                    setTab('approvals');
                  },
                },
                {
                  label: 'Rejected Applications',
                  value: overview?.rejectedApplications ?? 0,
                  onClick: () => {
                    setApprovalSubTab('rejected');
                    setTab('approvals');
                  },
                },
                {
                  label: 'Published Services',
                  value: overview?.publishedServices ?? services.length,
                  onClick: () => {
                    setSvcStatusFilter('ACTIVE');
                    setTab('services');
                  },
                },
                {
                  label: 'Total Service Requests',
                  value: overview?.totalBookings ?? bookings.length,
                  onClick: () => {
                    setReqStatusFilter('ALL');
                    setTab('requests');
                  },
                },
                {
                  label: 'Pending Requests',
                  value: overview?.pendingBookings ?? 0,
                  onClick: () => {
                    setReqStatusFilter('PENDING_GROUP');
                    setTab('requests');
                  },
                },
                {
                  label: 'In-Progress Requests',
                  value: overview?.inProgressBookings ?? 0,
                  onClick: () => {
                    setReqStatusFilter('IN_PROGRESS_GROUP');
                    setTab('requests');
                  },
                },
                {
                  label: 'Completed Services',
                  value: overview?.completedBookings ?? 0,
                  onClick: () => {
                    setReqStatusFilter('COMPLETED');
                    setTab('requests');
                  },
                },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={stat.onClick}
                  className="group text-left rounded-xl focus-visible:outline-2 focus-visible:outline-[#4F9692]"
                >
                  <Card className="p-4 bg-[var(--lp-background)] transition-all duration-150 group-hover:border-[#4F9692] group-hover:-translate-y-0.5 cursor-pointer">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                        {stat.label}
                      </p>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-[var(--lp-muted)] group-hover:text-[#4F9692] transition-colors shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="lp-font-serif text-3xl text-[var(--lp-inverse)] mt-1">
                      <CountUp to={stat.value} />
                    </p>
                  </Card>
                </button>
              ))}
            </div>

            {/* Billing Summary + Quick Actions */}
            <div className="grid lg:grid-cols-2 gap-4">
              <Card className="p-5 bg-[var(--lp-background)] space-y-3">
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Invoice & Payment Summary</h2>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)]">
                    <p className="text-[var(--lp-muted)]">Total Invoiced</p>
                    <p className="font-bold text-sm text-[var(--lp-inverse)] mt-0.5">
                      INR {(overview?.totalInvoiced ?? invoiceSummary.totalInvoiced).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)]">
                    <p className="text-[var(--lp-muted)]">Collected</p>
                    <p className="font-bold text-sm text-emerald-700 mt-0.5">
                      INR {(overview?.totalCollected ?? invoiceSummary.totalCollected).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)]">
                    <p className="text-[var(--lp-muted)]">Outstanding</p>
                    <p className="font-bold text-sm text-[var(--lp-inverse)] mt-0.5">
                      INR {(overview?.outstandingAmount ?? invoiceSummary.outstanding).toLocaleString()}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-5 bg-[var(--lp-background)] space-y-3">
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Quick Pending Actions</h2>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    onClick={() => {
                      setApprovalSubTab('providers');
                      setTab('approvals');
                    }}
                  >
                    Review Providers ({pendingProviders.length})
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setApprovalSubTab('categories');
                      setTab('approvals');
                    }}
                  >
                    Review Categories ({pendingCategories.length})
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setApprovalSubTab('services');
                      setTab('approvals');
                    }}
                  >
                    Review Services ({pendingServices.length})
                  </Button>
                </div>
              </Card>
            </div>

            {/* Recent Activity Grids */}
            <div className="grid lg:grid-cols-2 gap-4">
              <Card className="p-5 bg-[var(--lp-background)] space-y-3">
                <h3 className="lp-font-serif text-lg text-[var(--lp-inverse)]">Recent Registrations & Applications</h3>
                {(overview?.recentRegistrations || []).length === 0 ? (
                  <p className="text-xs text-[var(--lp-muted)]">No recent registrations.</p>
                ) : (
                  <AnimatedList
                    items={overview?.recentRegistrations || []}
                    keyExtractor={(u) => u._id}
                    renderItem={(u) => (
                      <div className="p-2.5 rounded-lg border border-[var(--lp-border)] flex justify-between text-xs">
                        <span>
                          <strong>{u.fullName}</strong> ({u.email})
                        </span>
                        <StatusBadge tone="neutral">{u.role}</StatusBadge>
                      </div>
                    )}
                  />
                )}
              </Card>

              <Card className="p-5 bg-[var(--lp-background)] space-y-3">
                <h3 className="lp-font-serif text-lg text-[var(--lp-inverse)]">Recent Service Requests</h3>
                {(overview?.recentBookings || []).length === 0 ? (
                  <p className="text-xs text-[var(--lp-muted)]">No recent service requests.</p>
                ) : (
                  <AnimatedList
                    items={overview?.recentBookings || []}
                    keyExtractor={(b) => b._id}
                    renderItem={(b) => (
                      <div className="p-2.5 rounded-lg border border-[var(--lp-border)] flex justify-between text-xs">
                        <span>
                          <strong className="font-mono">{b.bookingCode}</strong> · {b.customerId?.fullName || 'Client'} →{' '}
                          {b.companyId?.name || 'Provider'}
                        </span>
                        <StatusBadge tone="neutral">{b.status}</StatusBadge>
                      </div>
                    )}
                  />
                )}
              </Card>
            </div>
          </div>
        )}

        {/* 2. APPROVALS (Providers, Categories, Services) */}
        {tab === 'approvals' && (
          <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Marketplace Approvals</h1>
                <p className="text-xs text-[var(--lp-muted)]">
                  Approve or reject pending provider applications, category submissions, and service listings.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={approvalSubTab === 'providers' ? 'primary' : 'outline'}
                  onClick={() => {
                    setApprovalSubTab('providers');
                    setSelectedApprovalIds([]);
                  }}
                >
                  Provider Approvals ({pendingProviders.length})
                </Button>
                <Button
                  variant={approvalSubTab === 'categories' ? 'primary' : 'outline'}
                  onClick={() => {
                    setApprovalSubTab('categories');
                    setSelectedApprovalIds([]);
                  }}
                >
                  Category Approvals ({pendingCategories.length})
                </Button>
                <Button
                  variant={approvalSubTab === 'services' ? 'primary' : 'outline'}
                  onClick={() => {
                    setApprovalSubTab('services');
                    setSelectedApprovalIds([]);
                  }}
                >
                  Service Approvals ({pendingServices.length})
                </Button>
                <Button
                  variant={approvalSubTab === 'rejected' ? 'primary' : 'outline'}
                  onClick={() => {
                    setApprovalSubTab('rejected');
                    setSelectedApprovalIds([]);
                  }}
                >
                  Rejected ({overview?.rejectedApplications ?? 0})
                </Button>
              </div>
            </div>

            {selectedApprovalIds.length > 0 && approvalSubTab !== 'rejected' && (
              <div className="p-3 rounded-xl border border-[#4F9692] bg-[#4F9692]/5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--lp-inverse)]">
                  {selectedApprovalIds.length} eligible record(s) selected
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    onClick={() => {
                      const kind = approvalSubTab === 'providers' ? 'provider' : approvalSubTab === 'categories' ? 'category' : 'service';
                      const names =
                        kind === 'provider'
                          ? pendingProviders.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.name)
                          : kind === 'category'
                          ? pendingCategories.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.name)
                          : pendingServices.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.title);
                      setBulkReason('');
                      setBulkConfirm({ kind, action: 'APPROVE', ids: selectedApprovalIds, names });
                    }}
                  >
                    Approve Selected
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      const kind = approvalSubTab === 'providers' ? 'provider' : approvalSubTab === 'categories' ? 'category' : 'service';
                      const names =
                        kind === 'provider'
                          ? pendingProviders.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.name)
                          : kind === 'category'
                          ? pendingCategories.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.name)
                          : pendingServices.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.title);
                      setBulkReason('');
                      setBulkConfirm({ kind, action: 'REJECT', ids: selectedApprovalIds, names });
                    }}
                  >
                    Reject Selected
                  </Button>
                  {approvalSubTab !== 'categories' && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        const kind = approvalSubTab === 'providers' ? 'provider' : 'service';
                        const names =
                          kind === 'provider'
                            ? pendingProviders.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.name)
                            : pendingServices.filter((x) => selectedApprovalIds.includes(x._id)).map((x) => x.title);
                        setBulkReason('');
                        setBulkConfirm({ kind, action: 'REQUEST_CHANGES', ids: selectedApprovalIds, names });
                      }}
                    >
                      Request Changes
                    </Button>
                  )}
                  <AdminExportToolbar
                    dataset={approvalSubTab === 'providers' ? 'providers' : approvalSubTab === 'categories' ? 'categories' : 'services'}
                    selectedIds={selectedApprovalIds}
                    onToast={showToast}
                  />
                </div>
              </div>
            )}

            {approvalSubTab === 'providers' && (
              pendingProviders.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)]">No pending provider applications.</p>
              ) : (
                <div className="space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pendingProviders.length > 0 && pendingProviders.every((p) => selectedApprovalIds.includes(p._id))}
                      onChange={(e) =>
                        setSelectedApprovalIds(e.target.checked ? pendingProviders.map((p) => p._id) : [])
                      }
                    />
                    Select all eligible pending providers ({pendingProviders.length})
                  </label>
                  {pendingProviders.map((p) => (
                    <div
                      key={p._id}
                      className="p-4 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedApprovalIds.includes(p._id)}
                          onChange={(e) =>
                            setSelectedApprovalIds((prev) =>
                              e.target.checked ? [...prev, p._id] : prev.filter((id) => id !== p._id)
                            )
                          }
                          aria-label={`Select ${p.name}`}
                          className="mt-1"
                        />
                        <div>
                          <p className="font-bold text-sm text-[var(--lp-inverse)]">{p.name}</p>
                          <p className="text-[var(--lp-muted)]">
                            {p.legalEntityType} · {p.headquarters} · {p.ownerId?.email || '—'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge tone="highlight">{p.verificationStatus}</StatusBadge>
                        <Button variant="primary" onClick={() => handleApproveProvider(p)} icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => setRejectTarget({ kind: 'provider', id: p._id, label: p.name })}
                          icon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {approvalSubTab === 'categories' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <input
                    value={catSearch}
                    onChange={(e) => setCatSearch(e.target.value)}
                    placeholder="Search category name..."
                    className="lp-input max-w-xs"
                  />
                  <select
                    value={catStatusFilter}
                    onChange={(e) => setCatStatusFilter(e.target.value)}
                    className="lp-input max-w-[180px]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending Approval</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>

                {categories
                  .filter((c) => {
                    const st = c.approvalStatus || 'APPROVED';
                    if (catStatusFilter !== 'ALL' && st !== catStatusFilter) return false;
                    if (catSearch.trim() && !c.name.toLowerCase().includes(catSearch.trim().toLowerCase())) return false;
                    return true;
                  })
                  .map((c) => {
                    const st = c.approvalStatus || 'APPROVED';
                    return (
                      <div
                        key={c._id}
                        className="p-4 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-[var(--lp-inverse)]">{c.name}</p>
                          <p className="text-[var(--lp-muted)]">{c.description}</p>
                          {(c.submittedBy || c.submittedCompanyId) && (
                            <p className="text-[11px] text-[var(--lp-muted)]">
                              Submitted by {c.submittedCompanyId?.name || c.submittedBy?.fullName || c.submittedBy?.email}
                              {c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString()}` : ''}
                            </p>
                          )}
                          {st === 'REJECTED' && c.rejectionReason && (
                            <p className="text-[11px] text-rose-700 font-medium">Rejection reason: {c.rejectionReason}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge tone={st === 'APPROVED' ? 'accent' : st === 'REJECTED' ? 'inverse' : 'highlight'}>
                            {st}
                          </StatusBadge>
                          {st === 'PENDING' && (
                            <>
                              <Button variant="primary" onClick={() => handleApproveCategory(c)}>
                                Approve
                              </Button>
                              <Button
                                variant="destructive"
                                onClick={() => setRejectTarget({ kind: 'category', id: c._id, label: c.name })}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {approvalSubTab === 'rejected' && (
              <div className="space-y-3 text-xs">
                <p className="font-bold text-[var(--lp-inverse)]">Rejected Providers, Categories & Services</p>
                {[
                  ...providers
                    .filter((p) => p.verificationStatus === 'REJECTED')
                    .map((p) => ({ id: p._id, kind: 'Provider', name: p.name, meta: p.headquarters })),
                  ...categories
                    .filter((c) => c.approvalStatus === 'REJECTED')
                    .map((c) => ({ id: c._id, kind: 'Category', name: c.name, meta: c.slug })),
                  ...services
                    .filter((s) => s.status === 'REJECTED')
                    .map((s) => ({ id: s._id, kind: 'Service', name: s.title, meta: s.companyId?.name || '' })),
                ].map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="p-3 rounded-xl border border-[var(--lp-border)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-bold text-rose-700 mr-2">[{item.kind}]</span>
                      <span className="font-semibold text-[var(--lp-inverse)]">{item.name}</span>
                      {item.meta && <span className="text-[var(--lp-muted)] ml-2">· {item.meta}</span>}
                    </div>
                    <StatusBadge tone="inverse">REJECTED</StatusBadge>
                  </div>
                ))}
              </div>
            )}

            {approvalSubTab === 'services' && (
              pendingServices.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)]">No services pending approval.</p>
              ) : (
                <div className="space-y-2.5">
                  {pendingServices.map((s) => (
                    <div
                      key={s._id}
                      className="p-4 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-sm text-[var(--lp-inverse)]">{s.title}</p>
                        <p className="text-[var(--lp-muted)]">
                          {s.companyId?.name || 'Provider'} · {s.categoryId?.name || 'Category'} · {s.pricingModel}
                          {s.price ? ` (${s.currency} ${s.price.toLocaleString()})` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="primary" onClick={() => handleApproveService(s)}>
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => setRejectTarget({ kind: 'service', id: s._id, label: s.title })}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </Card>
        )}

        {/* 3. USERS & CLIENTS */}
        {tab === 'users' && (
          <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Users & Clients</h1>
                <p className="text-xs text-[var(--lp-muted)]">Manage registered users, clients, roles, and access requests.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={userSubView === 'directory' ? 'primary' : 'outline'}
                  onClick={() => setUserSubView('directory')}
                >
                  User Directory ({users.length})
                </Button>
                <Button
                  variant={userSubView === 'access-requests' ? 'primary' : 'outline'}
                  onClick={() => setUserSubView('access-requests')}
                >
                  Access Requests
                </Button>
                <Button variant="secondary" onClick={() => setCreateUserOpen(true)} icon={<UserPlus className="w-3.5 h-3.5" />}>
                  Create User
                </Button>
              </div>
            </div>

            {userSubView === 'access-requests' ? (
              <AccessRequestsSection
                currentUserRole={currentUser?.role}
                onUserApproved={() => loadAll()}
                showBanner={(msg) => showToast('success', msg)}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2 flex-1">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-3.5 h-3.5 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search by name or email..."
                        className="lp-input !pl-9"
                      />
                    </div>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="lp-input max-w-[200px]"
                    >
                      <option value="ALL">All Roles</option>
                      <option value="CLIENT_GROUP">Clients (Customer & Candidate)</option>
                      <option value="CUSTOMER">Customer</option>
                      <option value="PROVIDER">Provider</option>
                      <option value="PROVIDER_ADMIN">Provider Admin</option>
                      <option value="PLATFORM_ADMIN">Platform Admin</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                    </select>
                  </div>
                  <AdminExportToolbar
                    dataset="users"
                    filters={{ role: userRoleFilter === 'CLIENT_GROUP' ? 'CUSTOMER' : userRoleFilter }}
                    onToast={showToast}
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                        <th className="py-2.5 px-3">User</th>
                        <th className="py-2.5 px-3">Role</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Registered</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users
                        .filter((u) => {
                          if (userRoleFilter === 'CLIENT_GROUP') {
                            if (u.role !== 'CUSTOMER' && u.role !== 'CANDIDATE') return false;
                          } else if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) {
                            return false;
                          }
                          if (userSearch.trim()) {
                            const q = userSearch.trim().toLowerCase();
                            return u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
                          }
                          return true;
                        })
                        .map((u) => (
                          <tr key={u._id} className="border-b border-[var(--lp-border)]/60">
                            <td className="py-3 px-3">
                              <p className="font-bold text-[var(--lp-inverse)]">{u.fullName}</p>
                              <p className="text-[var(--lp-muted)]">{u.email}</p>
                            </td>
                            <td className="py-3 px-3">
                              <StatusBadge tone="neutral">{u.role}</StatusBadge>
                            </td>
                            <td className="py-3 px-3">
                              <StatusBadge tone={u.isSuspended ? 'inverse' : 'accent'}>
                                {u.isSuspended ? 'Suspended' : 'Active'}
                              </StatusBadge>
                            </td>
                            <td className="py-3 px-3 text-[var(--lp-muted)]">
                              {new Date(u.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                              <Button variant="compact" onClick={() => setResetPwdUser(u)}>
                                Reset Password
                              </Button>
                              <Button variant="compact" onClick={() => handleToggleUserStatus(u)}>
                                {u.isSuspended ? 'Activate' : 'Deactivate'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Card>
        )}

        {/* 4. SERVICE PROVIDERS */}
        {tab === 'providers' && (
          <div className="space-y-6">
            <AdminProvidersSection onNotify={showToast} />
            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Registered Provider Companies</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={providerStatusFilter}
                    onChange={(e) => setProviderStatusFilter(e.target.value)}
                    className="lp-input max-w-[190px]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending Approval</option>
                    <option value="VERIFIED">Verified</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                  <AdminExportToolbar
                    dataset="providers"
                    filters={{ status: providerStatusFilter }}
                    onToast={showToast}
                  />
                </div>
              </div>
            {providers.length === 0 ? (
              <p className="text-xs text-[var(--lp-muted)]">No registered providers.</p>
            ) : (
              <div className="space-y-2.5">
                {providers
                  .filter((p) => {
                    if (providerStatusFilter === 'ALL') return true;
                    if (providerStatusFilter === 'PENDING') {
                      return p.verificationStatus === 'SUBMITTED' || p.verificationStatus === 'UNDER_REVIEW';
                    }
                    return p.verificationStatus === providerStatusFilter;
                  })
                  .map((p) => (
                  <div
                    key={p._id}
                    className="p-4 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-sm text-[var(--lp-inverse)]">{p.name}</p>
                      <p className="text-[var(--lp-muted)]">
                        {p.legalEntityType} · {p.headquarters} · {p.ownerId?.email || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone={p.verificationStatus === 'VERIFIED' ? 'accent' : 'highlight'}>
                        {p.verificationStatus}
                      </StatusBadge>
                      {p.verificationStatus !== 'VERIFIED' && (
                        <Button variant="primary" onClick={() => handleApproveProvider(p)}>
                          Approve
                        </Button>
                      )}
                      {p.verificationStatus !== 'REJECTED' && (
                        <Button
                          variant="destructive"
                          onClick={() => setRejectTarget({ kind: 'provider', id: p._id, label: p.name })}
                        >
                          Reject
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            </Card>
          </div>
        )}

        {/* 4B. CONSULTANTS */}
        {tab === 'consultants' && (
          <AdminConsultantsSection onNotify={showToast} />
        )}

        {/* 5. SERVICE MANAGEMENT */}
        {tab === 'services' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Service Management</h1>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={svcSearch}
                  onChange={(e) => setSvcSearch(e.target.value)}
                  placeholder="Search services..."
                  className="lp-input max-w-xs"
                />
                <select
                  value={svcStatusFilter}
                  onChange={(e) => setSvcStatusFilter(e.target.value)}
                  className="lp-input max-w-[180px]"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Published (Active)</option>
                  <option value="PENDING_APPROVAL">Pending Approval</option>
                  <option value="PAUSED">Paused</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <AdminExportToolbar
                  dataset="services"
                  filters={{ status: svcStatusFilter }}
                  onToast={showToast}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                    <th className="py-2.5 px-3">Service</th>
                    <th className="py-2.5 px-3">Provider</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Pricing</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {services
                    .filter((s) => {
                      if (svcStatusFilter !== 'ALL' && s.status !== svcStatusFilter) return false;
                      if (svcSearch.trim() && !s.title.toLowerCase().includes(svcSearch.trim().toLowerCase())) return false;
                      return true;
                    })
                    .map((s) => (
                      <tr key={s._id} className="border-b border-[var(--lp-border)]/60">
                        <td className="py-3 px-3 font-bold text-[var(--lp-inverse)]">{s.title}</td>
                        <td className="py-3 px-3">{s.companyId?.name || '—'}</td>
                        <td className="py-3 px-3">{s.categoryId?.name || '—'}</td>
                        <td className="py-3 px-3">
                          {s.pricingModel === 'QUOTATION'
                            ? 'Custom Quotation'
                            : `${s.currency} ${(s.price ?? 0).toLocaleString()} (${s.pricingModel})`}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge tone={s.status === 'ACTIVE' ? 'accent' : 'neutral'}>{s.status}</StatusBadge>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Button
                            variant="compact"
                            onClick={async () => {
                              const next = s.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
                              const res = await apiClient(`/marketplace-admin/services/${s._id}/moderate`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: next }),
                              });
                              if (res.success) {
                                showToast('success', `Service set to ${next}.`);
                                await loadAll();
                              }
                            }}
                          >
                            {s.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* 5B. PRICING MANAGEMENT */}
        {tab === 'pricing' && <PricingPlansManager showToast={showToast} />}

        {/* 6. SERVICE REQUESTS */}
        {tab === 'requests' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Service Requests</h1>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={reqStatusFilter}
                  onChange={(e) => setReqStatusFilter(e.target.value)}
                  className="lp-input max-w-[210px]"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING_GROUP">Pending (All)</option>
                  <option value="IN_PROGRESS_GROUP">In Progress (All)</option>
                  <option value="PENDING">Pending</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
                <AdminExportToolbar
                  dataset="requests"
                  filters={{ status: reqStatusFilter.endsWith('_GROUP') ? 'ALL' : reqStatusFilter }}
                  onToast={showToast}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Client</th>
                    <th className="py-2.5 px-3">Provider</th>
                    <th className="py-2.5 px-3">Service</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings
                    .filter((b) => {
                      if (reqStatusFilter === 'ALL') return true;
                      if (reqStatusFilter === 'PENDING_GROUP') {
                        return ['PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT', 'AWAITING_CUSTOMER_APPROVAL'].includes(b.status);
                      }
                      if (reqStatusFilter === 'IN_PROGRESS_GROUP') {
                        return ['ACCEPTED', 'IN_PROGRESS', 'ADDITIONAL_INFO_REQUIRED'].includes(b.status);
                      }
                      return b.status === reqStatusFilter;
                    })
                    .map((b) => (
                      <tr key={b._id} className="border-b border-[var(--lp-border)]/60">
                        <td className="py-3 px-3 font-mono font-bold text-[var(--lp-inverse)]">{b.bookingCode}</td>
                        <td className="py-3 px-3">{b.customerId?.fullName || '—'}</td>
                        <td className="py-3 px-3">{b.companyId?.name || '—'}</td>
                        <td className="py-3 px-3">{b.serviceId?.title || '—'}</td>
                        <td className="py-3 px-3">
                          <StatusBadge tone={b.status === 'COMPLETED' ? 'accent' : 'neutral'}>{b.status}</StatusBadge>
                        </td>
                        <td className="py-3 px-3 text-[var(--lp-muted)]">
                          {new Date(b.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* 6B. CONTACT INQUIRIES */}
        {tab === 'inquiries' && (
          <ContactInquiriesSection showToast={showToast} onNewCountChange={setNewInquiriesCount} />
        )}

        {/* 7. INVOICES & PAYMENTS */}
        {tab === 'invoices' && (
          <div className="space-y-6">
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Invoices & Payments</h1>
              <div className="flex flex-wrap gap-2 text-xs">
                <StatusBadge tone="neutral">Invoiced: INR {invoiceSummary.totalInvoiced.toLocaleString()}</StatusBadge>
                <StatusBadge tone="accent">Collected: INR {invoiceSummary.totalCollected.toLocaleString()}</StatusBadge>
                <StatusBadge tone="highlight">Outstanding: INR {invoiceSummary.outstanding.toLocaleString()}</StatusBadge>
              </div>
            </div>
            {invoices.length === 0 ? (
              <p className="text-xs text-[var(--lp-muted)]">No invoices generated yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                      <th className="py-2.5 px-3">Invoice #</th>
                      <th className="py-2.5 px-3">Client</th>
                      <th className="py-2.5 px-3">Provider</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => {
                      const compObj = typeof inv.companyId === 'object' ? inv.companyId : undefined;
                      const custObj = typeof inv.customerId === 'object' ? inv.customerId : undefined;
                      return (
                        <tr key={inv._id} className="border-b border-[var(--lp-border)]/60">
                          <td className="py-3 px-3 font-mono font-bold text-[var(--lp-inverse)]">{inv.invoiceNumber}</td>
                          <td className="py-3 px-3">{custObj?.fullName || '—'}</td>
                          <td className="py-3 px-3">{compObj?.name || '—'}</td>
                          <td className="py-3 px-3 font-bold">
                            {inv.currency} {inv.totalAmount.toLocaleString()}
                          </td>
                          <td className="py-3 px-3">
                            <StatusBadge tone={getInvoiceStatusTone(inv.status)}>{inv.status}</StatusBadge>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <Button variant="compact" onClick={() => setSelectedInvoiceId(inv._id)}>
                              View / Download PDF
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <PaymentTransactionsSection />
          <AdminJobsSection />
          </div>
        )}

        {/* 8. ROLES & PERMISSIONS */}
        {tab === 'roles' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Roles & Permissions</h1>
            <div className="grid md:grid-cols-2 gap-3">
              {Object.entries(rolesMatrix).map(([role, perms]) => (
                <div key={role} className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] space-y-2">
                  <p className="font-bold text-xs text-[var(--lp-inverse)]">{role}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {perms.map((perm) => (
                      <span
                        key={perm}
                        className="px-2 py-0.5 rounded bg-[var(--lp-background)] border border-[var(--lp-border)] text-[10px] font-mono"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 9. REPORTS & ANALYTICS */}
        {tab === 'reports' && (
          <div className="space-y-6">
            <AdminAnalyticsSection />
            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Directory CSV Exports</h2>
              <div className="grid md:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] space-y-3">
                <h2 className="font-bold text-sm text-[var(--lp-inverse)]">User & Client Directory Report</h2>
                <p className="text-xs text-[var(--lp-muted)]">Export all registered users, roles, and account statuses.</p>
                <div className="flex gap-2">
                  <Button variant="primary" onClick={() => handleExport('users', 'csv')} icon={<Download className="w-3.5 h-3.5" />}>
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => handleExport('users', 'json')}>
                    Export JSON
                  </Button>
                </div>
              </div>
              <div className="p-5 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] space-y-3">
                <h2 className="font-bold text-sm text-[var(--lp-inverse)]">Administrative Activity Audit Trail</h2>
                <p className="text-xs text-[var(--lp-muted)]">Export SHA-256 chained administrative and approval logs.</p>
                <div className="flex gap-2">
                  <Button variant="primary" onClick={() => handleExport('audit_logs', 'csv')} icon={<Download className="w-3.5 h-3.5" />}>
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => handleExport('audit_logs', 'json')}>
                    Export JSON
                  </Button>
                </div>
              </div>
            </div>
          </Card>
          </div>
        )}

        {/* 10. ACTIVITY LOGS */}
        {tab === 'logs' && (
          <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
            <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Activity Logs</h1>
            <div className="space-y-2">
              {auditLogs.slice(0, 50).map((log) => (
                <div key={log._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-bold text-[var(--lp-inverse)]">{log.action}</span>
                    <span className="text-[var(--lp-muted)] ml-2">
                      {log.actorEmail || 'system'} · {log.resource}
                    </span>
                  </div>
                  <span className="text-[var(--lp-muted)] font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 11. SETTINGS */}
        {tab === 'cms' && <AdminCmsSection showToast={showToast} />}

        {tab === 'governance' && <AdminComplianceAndGovernancePanel />}

        {tab === 'notifications' && (
          <AdminNotificationsCenter
            onNavigate={(destTab, destFilter) => {
              if (!destTab) return;
              setTab(destTab as AdminTab);
              if (destTab === 'approvals' && (destFilter === 'providers' || destFilter === 'categories' || destFilter === 'services')) {
                setApprovalSubTab(destFilter);
              } else if (destTab === 'requests' && destFilter) {
                setReqStatusFilter(destFilter);
              }
            }}
          />
        )}

        {tab === 'settings' && (
          <div className="space-y-6">
            <AccountProfileSettings
              initialName={currentUser?.fullName || ''}
              email={currentUser?.email}
              onNameUpdated={(newName) =>
                setCurrentUser((prev) => (prev ? { ...prev, fullName: newName } : prev))
              }
              showToast={showToast}
            />
            <RazorpayStatusCard />
            <WebsiteSettingsForm showToast={showToast} />
            <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
              <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Platform Parameters</h2>
              {settings.length === 0 ? (
                <p className="text-xs text-[var(--lp-muted)]">No configurable settings loaded.</p>
              ) : (
                <div className="space-y-2.5">
                  {settings.map((s) => (
                    <div key={s.key} className="p-3 rounded-xl border border-[var(--lp-border)] flex justify-between text-xs">
                      <div>
                        <p className="font-mono font-bold text-[var(--lp-inverse)]">{s.key}</p>
                        {s.description && <p className="text-[var(--lp-muted)]">{s.description}</p>}
                      </div>
                      <span className="font-mono font-semibold">{String(s.value)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </main>

      {/* Bulk Approval Confirmation Modal */}
      {bulkConfirm && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
              Confirm Bulk {bulkConfirm.action.replace('_', ' ')}
            </h2>
            <p className="text-xs text-[var(--lp-muted)]">
              You are about to {bulkConfirm.action.toLowerCase().replace('_', ' ')} {bulkConfirm.ids.length}{' '}
              {bulkConfirm.kind} record(s):
            </p>
            <ul className="max-h-32 overflow-y-auto text-xs list-disc pl-5 space-y-1">
              {bulkConfirm.names.map((name, idx) => (
                <li key={idx}>{name}</li>
              ))}
            </ul>
            {bulkConfirm.action !== 'APPROVE' && (
              <div>
                <label className="lp-label">Reason / Explanation (min 5 chars) *</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={bulkReason}
                  onChange={(e) => setBulkReason(e.target.value)}
                  className="lp-input"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setBulkConfirm(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant={bulkConfirm.action === 'REJECT' ? 'destructive' : 'primary'}
                loading={bulkSubmitting}
                onClick={async () => {
                  if (bulkConfirm.action !== 'APPROVE' && bulkReason.trim().length < 5) {
                    showToast('error', 'Please enter a reason of at least 5 characters.');
                    return;
                  }
                  setBulkSubmitting(true);
                  const res = await apiClient<{
                    succeeded: Array<{ id: string; name: string }>;
                    failed: Array<{ id: string; reason: string }>;
                  }>('/marketplace-admin/approvals/bulk', {
                    method: 'POST',
                    body: JSON.stringify({
                      kind: bulkConfirm.kind,
                      action: bulkConfirm.action,
                      ids: bulkConfirm.ids,
                      ...(bulkConfirm.action !== 'APPROVE' ? { reason: bulkReason.trim() } : {}),
                    }),
                  });
                  setBulkSubmitting(false);
                  setBulkConfirm(null);
                  setSelectedApprovalIds([]);
                  if (res.success && res.data) {
                    const okCount = res.data.succeeded.length;
                    const failCount = res.data.failed.length;
                    showToast(
                      failCount > 0 ? 'error' : 'success',
                      `Bulk action completed: ${okCount} succeeded, ${failCount} failed.${
                        failCount > 0 ? ` (${res.data.failed.map((f) => f.reason).join('; ')})` : ''
                      }`
                    );
                    await loadAll();
                  } else {
                    showToast('error', res.error?.message || 'Bulk operation failed.');
                  }
                }}
              >
                Confirm
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Reject {rejectTarget.label}</h2>
            <form onSubmit={handleConfirmReject} className="space-y-3">
              <div>
                <label className="lp-label">Rejection Reason *</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Provide a clear reason for the provider..."
                  className="lp-input"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="destructive">
                  Confirm Rejection
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Create User Modal */}
      {createUserOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Create User Account</h2>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <input
                required
                placeholder="Full Name"
                value={newUserForm.fullName}
                onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                className="lp-input"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={newUserForm.email}
                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                className="lp-input"
              />
              <div>
                <input
                  required
                  type="password"
                  placeholder="Initial Password (min 8 chars)"
                  value={newUserForm.password}
                  onFocus={() => setNewUserPwdFocused(true)}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="lp-input"
                />
                <PasswordStrengthChecklist
                  password={newUserForm.password}
                  visible={newUserPwdFocused || newUserForm.password.length > 0}
                  minLength={8}
                />
              </div>
              <select
                value={newUserForm.role}
                onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                className="lp-input"
              >
                <option value="CUSTOMER">Customer</option>
                <option value="PROVIDER">Provider</option>
                <option value="PROVIDER_ADMIN">Provider Admin</option>
                <option value="PLATFORM_ADMIN">Platform Admin</option>
              </select>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setCreateUserOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Create Account
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetPwdUser && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4 bg-[var(--lp-background)]">
            <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Reset Password ({resetPwdUser.email})</h2>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <input
                  required
                  type="password"
                  placeholder="New Password (min 8 chars)"
                  value={resetPwdValue}
                  onFocus={() => setResetPwdFocused(true)}
                  onChange={(e) => setResetPwdValue(e.target.value)}
                  className="lp-input"
                />
                <PasswordStrengthChecklist
                  password={resetPwdValue}
                  visible={resetPwdFocused || resetPwdValue.length > 0}
                  minLength={8}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setResetPwdUser(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={resetPwdValue.length < 8}>
                  Update Password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Invoice Detail & PDF Print Modal */}
      <InvoiceDetailModal
        invoiceId={selectedInvoiceId}
        role="provider"
        onClose={() => setSelectedInvoiceId(null)}
        onUpdated={loadAll}
      />
    </div>
  );
}
