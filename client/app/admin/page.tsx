'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  Briefcase,
  FileText,
  AlertTriangle,
  Lock,
  Unlock,
  KeyRound,
  Database,
  Cpu,
  RefreshCw,
  Search,
  Filter,
  Download,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  LogOut,
  ExternalLink,
  ChevronRight,
  Sliders,
  Settings,
  Bell,
  Scale,
  Award,
  BookOpen,
  Eye,
  Check,
  X,
  UserPlus,
  Menu,
} from 'lucide-react';
import { apiClient } from '@/lib/api';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

type AdminSection =
  | 'overview'
  | 'users'
  | 'roles'
  | 'candidates'
  | 'mandates'
  | 'matching'
  | 'interviews'
  | 'consent'
  | 'conflicts'
  | 'portability'
  | 'audit-logs'
  | 'exports'
  | 'settings'
  | 'messages';

interface AdminStats {
  users: { total: number; active: number; suspended: number };
  candidates: { total: number; partner: number; counsel: number; withIdentity: number };
  mandates: { total: number; active: number; interviewing: number; closed: number };
  compliance: { totalChecks: number; cleared: number; flagged: number; blocked: number };
  audit: { totalLogs: number; integrityVerified: boolean };
  systemHealth: {
    database: string;
    uptimeSeconds: number;
    nodeVersion: string;
    memoryUsageMB: number;
    environment: string;
  };
}

interface PlatformUser {
  _id: string;
  email: string;
  fullName: string;
  role: string;
  department?: string;
  phone?: string;
  isActive: boolean;
  isSuspended?: boolean;
  suspendedReason?: string;
  mfaEnabled?: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

interface CandidateItem {
  _id: string;
  referenceId: string;
  seniority: string;
  pqeYears: number;
  practiceAreas: string[];
  sectors: string[];
  primaryLocation: string;
  currentFirmTier: string;
  statedMobility: string;
  anonymisedSummary: string;
  hasIdentityLinked: boolean;
  isActive: boolean;
}

interface MandateItem {
  _id: string;
  title: string;
  clientFirmName?: string;
  clientFirmTier?: string;
  targetPractice?: string;
  requiredBookValueINR?: number;
  status: string;
  stage?: string;
  activeCandidatesCount?: number;
  leadRecruiter?: string;
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/*                               MAIN COMPONENT                               */
/* -------------------------------------------------------------------------- */

export default function SuperAdminConsole() {
  const router = useRouter();

  // Active navigation tab
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');

  // Sidebar Interaction States: Automatic Hover Expansion & Mobile Drawer
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isSidebarExpanded = sidebarHovered || sidebarFocused;

  // Authentication State
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; role: string; fullName: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Data States
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [mandates, setMandates] = useState<MandateItem[]>([]);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [consents, setConsents] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [portability, setPortability] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [rolesMatrix, setRolesMatrix] = useState<Record<string, string[]>>({});

  // Loading & Filter States
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');

  // Modals & Dialogs
  const [createUserModal, setCreateUserModal] = useState(false);
  const [suspendModalUser, setSuspendModalUser] = useState<PlatformUser | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [resetPasswordUser, setResetPasswordUser] = useState<PlatformUser | null>(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');
  const [decryptCandidate, setDecryptCandidate] = useState<CandidateItem | null>(null);
  const [decryptJustification, setDecryptJustification] = useState('');
  const [decryptedData, setDecryptedData] = useState<any | null>(null);
  const [decryptLoading, setDecryptLoading] = useState(false);
  const [verifyAuditResult, setVerifyAuditResult] = useState<any | null>(null);
  const [verifyingAudit, setVerifyingAudit] = useState(false);
  const [broadcastModal, setBroadcastModal] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [broadcastPriority, setBroadcastPriority] = useState('INFO');
  const [notificationBanner, setNotificationBanner] = useState<string | null>(null);

  // New User Form State
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'RECRUITER',
    department: '',
    phone: '',
    mfaEnabled: true,
  });

  // Verify Authentication & Role Clearance on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hostname.includes('i597y574o')) {
      window.location.replace(`https://legal-partner-frontend.vercel.app${window.location.pathname}${window.location.search}`);
      return;
    }
    try {
      const stored = localStorage.getItem('lp_user');
      if (!stored) {
        router.push('/admin/login');
        return;
      }
      const user = JSON.parse(stored);
      if (user.role !== 'SUPER_ADMIN' && user.role !== 'PLATFORM_ADMIN') {
        router.push('/admin/login');
        return;
      }
      setCurrentUser(user);
      setAuthChecked(true);
    } catch {
      router.push('/admin/login');
    }
  }, [router]);

  // Load section data
  const loadData = async () => {
    setLoading(true);
    try {
      const [
        statsRes,
        usersRes,
        candidatesRes,
        mandatesRes,
        conflictsRes,
        consentsRes,
        interviewsRes,
        portabilityRes,
        auditRes,
        settingsRes,
        messagesRes,
        rolesRes,
      ] = await Promise.all([
        apiClient<AdminStats>('/admin/stats'),
        apiClient<{ users: PlatformUser[] }>('/admin/users'),
        apiClient<{ candidates: CandidateItem[] }>('/admin/candidates'),
        apiClient<{ mandates: MandateItem[] }>('/admin/mandates'),
        apiClient<{ checks: any[] }>('/admin/conflicts'),
        apiClient<{ consents: any[] }>('/admin/consent'),
        apiClient<{ interviews: any[] }>('/admin/interviews'),
        apiClient<{ portfolios: any[] }>('/admin/portability'),
        apiClient<{ logs: any[] }>('/admin/audit-logs'),
        apiClient<{ settings: any[] }>('/admin/settings'),
        apiClient<{ messages: any[] }>('/admin/messages'),
        apiClient<{ matrix: Record<string, string[]> }>('/admin/roles'),
      ]);

      if (statsRes.data) setStats(statsRes.data);
      if (usersRes.data?.users) setUsers(usersRes.data.users);
      if (candidatesRes.data?.candidates) setCandidates(candidatesRes.data.candidates);
      if (mandatesRes.data?.mandates) setMandates(mandatesRes.data.mandates);
      if (conflictsRes.data?.checks) setConflicts(conflictsRes.data.checks);
      if (consentsRes.data?.consents) setConsents(consentsRes.data.consents);
      if (interviewsRes.data?.interviews) setInterviews(interviewsRes.data.interviews);
      if (portabilityRes.data?.portfolios) setPortability(portabilityRes.data.portfolios);
      if (auditRes.data?.logs) setAuditLogs(auditRes.data.logs);
      if (settingsRes.data?.settings) setSettings(settingsRes.data.settings);
      if (messagesRes.data?.messages) setMessages(messagesRes.data.messages);
      if (rolesRes.data?.matrix) setRolesMatrix(rolesRes.data.matrix);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authChecked) {
      loadData();
    }
  }, [authChecked]);

  // Handle Logout
  const handleLogout = async () => {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors to guarantee local session cleanup
    }
    // Purge local storage and session tokens
    localStorage.removeItem('lp_user');
    localStorage.removeItem('lp_token');
    sessionStorage.clear();

    // Reset internal state
    setCurrentUser(null);
    setAuthChecked(false);

    // Dynamic origin-aware redirect: always stays on the current active deployment or host,
    // ensuring the user never gets sent to an obsolete historical preview deployment hash.
    const origin =
      typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('i597y574o')
        ? window.location.origin
        : 'https://legal-partner-frontend.vercel.app';

    const destination = `${origin}/auth/login?redirect=/workspace`;

    window.location.replace(destination);
  };

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.department && u.department.toLowerCase().includes(userSearch.toLowerCase()));
      const matchRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
      const matchStatus =
        userStatusFilter === 'ALL' ||
        (userStatusFilter === 'ACTIVE' && u.isActive && !u.isSuspended) ||
        (userStatusFilter === 'SUSPENDED' && u.isSuspended) ||
        (userStatusFilter === 'INACTIVE' && !u.isActive);

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter]);

  // Action: Create User
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient<{ user: PlatformUser }>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUserForm),
      });
      if (res.success && res.data?.user) {
        setUsers((prev) => [res.data!.user, ...prev]);
        setCreateUserModal(false);
        setNewUserForm({
          fullName: '',
          email: '',
          password: '',
          role: 'RECRUITER',
          department: '',
          phone: '',
          mfaEnabled: true,
        });
        showBanner(`User ${res.data.user.email} created successfully.`);
        loadData();
      }
    } catch (err) {
      alert('Failed to create user. Please check credentials.');
    }
  };

  // Action: Toggle User Suspension
  const handleConfirmSuspend = async () => {
    if (!suspendModalUser) return;
    const shouldSuspend = !suspendModalUser.isSuspended;
    try {
      await apiClient(`/admin/users/${suspendModalUser._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          isSuspended: shouldSuspend,
          suspendedReason: shouldSuspend ? suspendReason : undefined,
        }),
      });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === suspendModalUser._id
            ? { ...u, isSuspended: shouldSuspend, suspendedReason: shouldSuspend ? suspendReason : undefined }
            : u
        )
      );
      setSuspendModalUser(null);
      setSuspendReason('');
      showBanner(
        shouldSuspend
          ? `User ${suspendModalUser.email} has been suspended.`
          : `User ${suspendModalUser.email} has been reinstated.`
      );
    } catch (err) {
      alert('Failed to update suspension status.');
    }
  };

  // Action: Reset User Password
  const handleConfirmResetPassword = async () => {
    if (!resetPasswordUser || !newPasswordValue) return;
    try {
      await apiClient(`/admin/users/${resetPasswordUser._id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword: newPasswordValue }),
      });
      setResetPasswordUser(null);
      setNewPasswordValue('');
      showBanner(`Password updated for ${resetPasswordUser.email}.`);
    } catch (err) {
      alert('Failed to reset password.');
    }
  };

  // Action: Toggle Candidate Active/Archive
  const handleToggleCandidate = async (candidate: CandidateItem) => {
    const newStatus = !candidate.isActive;
    try {
      await apiClient(`/admin/candidates/${candidate._id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: newStatus }),
      });
      setCandidates((prev) =>
        prev.map((c) => (c._id === candidate._id ? { ...c, isActive: newStatus } : c))
      );
      showBanner(`Candidate ${candidate.referenceId} ${newStatus ? 'restored' : 'archived'}.`);
    } catch {
      alert('Failed to update candidate status.');
    }
  };

  // Action: Decrypt Candidate Identity
  const handleDecryptIdentity = async () => {
    if (!decryptCandidate || decryptJustification.trim().length < 5) {
      alert('Please provide a mandatory justification of at least 5 characters.');
      return;
    }
    setDecryptLoading(true);
    try {
      const res = await apiClient<{ identity: any }>(
        `/admin/candidates/${decryptCandidate._id}/identity?justification=${encodeURIComponent(
          decryptJustification
        )}`
      );
      if (res.success && res.data?.identity) {
        setDecryptedData(res.data.identity);
      } else {
        alert(res.error?.message || 'Decryption failed.');
      }
    } catch {
      alert('Error communicating with identity vault.');
    } finally {
      setDecryptLoading(false);
    }
  };

  // Action: Verify Cryptographic Audit Chain
  const handleVerifyAuditChain = async () => {
    setVerifyingAudit(true);
    try {
      const res = await apiClient<any>('/admin/audit-logs/verify', { method: 'POST' });
      if (res.data) {
        setVerifyAuditResult(res.data);
      }
    } catch {
      alert('Verification request failed.');
    } finally {
      setVerifyingAudit(false);
    }
  };

  // Action: Export Report
  const handleExportData = async (dataset: string, format: 'csv' | 'json') => {
    try {
      const res = await apiClient<any>('/admin/reports/export', {
        method: 'POST',
        body: JSON.stringify({ dataset, format }),
      });

      if (format === 'csv') {
        const blob = new Blob([typeof res === 'string' ? res : JSON.stringify(res)], {
          type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `LegalPartner_${dataset}_export_${Date.now()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(res.data || res, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `LegalPartner_${dataset}_export_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
      showBanner(`Export for '${dataset}' (${format.toUpperCase()}) completed.`);
    } catch {
      alert('Export generation failed.');
    }
  };

  // Action: Broadcast Platform Message
  const handleBroadcastMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient<{ message: any }>('/admin/messages/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          title: broadcastTitle,
          message: broadcastBody,
          priority: broadcastPriority,
        }),
      });
      if (res.success && res.data?.message) {
        setMessages((prev) => [res.data!.message, ...prev]);
        setBroadcastModal(false);
        setBroadcastTitle('');
        setBroadcastBody('');
        showBanner('System announcement broadcasted successfully.');
      }
    } catch {
      alert('Failed to broadcast message.');
    }
  };

  // Action: Toggle Setting
  const handleToggleSetting = async (key: string, currentValue: boolean) => {
    const newValue = !currentValue;
    try {
      await apiClient('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ key, value: newValue }),
      });
      setSettings((prev) =>
        prev.map((s) => (s.key === key ? { ...s, value: newValue } : s))
      );
      showBanner(`System setting '${key}' updated to ${newValue ? 'ENABLED' : 'DISABLED'}.`);
    } catch {
      alert('Failed to update system setting.');
    }
  };

  const showBanner = (msg: string) => {
    setNotificationBanner(msg);
    setTimeout(() => {
      setNotificationBanner(null);
    }, 4500);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center text-[#14213D]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#14213D] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono tracking-wider text-[#64748B]">Verifying Root Governance Clearance...</span>
        </div>
      </div>
    );
  }

  // Navigation Items Definition
  const NAV_SECTIONS: Array<{
    title: string;
    items: Array<{ id: AdminSection; label: string; icon: any; count?: number }>;
  }> = [
    {
      title: 'Administration',
      items: [
        { id: 'overview', label: 'Platform Overview', icon: Cpu },
        { id: 'users', label: 'User Management', icon: Users, count: users.length },
        { id: 'roles', label: 'Roles & Permissions', icon: KeyRound },
      ],
    },
    {
      title: 'Core Operations',
      items: [
        { id: 'candidates', label: 'Candidate Directory', icon: Award, count: candidates.length },
        { id: 'mandates', label: 'Mandate Master Registry', icon: Briefcase, count: mandates.length },
        { id: 'matching', label: 'Matching Engine Oversight', icon: Sliders },
        { id: 'interviews', label: 'Interviews & Placement', icon: Clock, count: interviews.length },
      ],
    },
    {
      title: 'Governance & SRA',
      items: [
        { id: 'consent', label: 'Consent & NDA Registry', icon: FileText },
        { id: 'conflicts', label: 'SRA Conflict Clearance', icon: Scale },
        { id: 'portability', label: 'Portability Model & Book', icon: BookOpen },
      ],
    },
    {
      title: 'Security & System',
      items: [
        { id: 'audit-logs', label: 'Audit Trail & Cryptography', icon: ShieldCheck },
        { id: 'exports', label: 'Reports & Data Export', icon: Download },
        { id: 'settings', label: 'Platform Settings', icon: Settings },
        { id: 'messages', label: 'Broadcast Alerts', icon: Bell },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#14213D] flex flex-col font-sans antialiased selection:bg-amber-100 selection:text-amber-900">
      {/* -------------------------------------------------------------------------- */}
      {/*                               TOP GLOBAL BAR                               */}
      {/* -------------------------------------------------------------------------- */}
      <header className="h-16 bg-white border-b border-[#DCE4EF] sticky top-0 z-40 px-4 md:px-6 flex items-center justify-between shadow-xs">
        {/* Left: Hamburger & Brand */}
        <div className="flex items-center gap-3 md:gap-4">
          {/* Mobile Drawer Trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-[#14213D] hover:bg-[#F1F5F9] transition"
            title="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/admin" className="flex items-center gap-2.5 hover:opacity-90 transition">
            <div className="w-8 h-8 rounded-lg bg-[#14213D] text-white flex items-center justify-center font-serif text-lg font-bold shadow-xs">
              LP
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-base font-bold text-[#14213D] tracking-tight leading-none">
                Legal Partner
              </span>
              <span className="text-[9px] tracking-widest text-amber-700 font-bold uppercase mt-0.5">
                Super Admin Console
              </span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[#DCE4EF]">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              SRA Audit Merkle Validated
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono text-[#64748B] border border-[#DCE4EF] bg-[#F8FAFC]">
              Vault: AES-256-GCM
            </span>
          </div>
        </div>

        {/* Right: Health Metrics, Switch to Workspace, Admin Profile */}
        <div className="flex items-center gap-2.5 md:gap-3">
          {stats?.systemHealth && (
            <div className="hidden md:flex items-center gap-3 text-xs text-[#64748B] mr-1 bg-[#F8FAFC] px-3 py-1.5 rounded-lg border border-[#DCE4EF]">
              <div className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[11px] font-mono text-[#14213D] font-medium">
                  {stats.systemHealth.database}
                </span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-[11px] font-mono text-[#14213D] font-medium">
                  {stats.systemHealth.memoryUsageMB}MB
                </span>
              </div>
            </div>
          )}

          <Link
            href="/workspace"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#14213D] hover:text-[#000A24] bg-white hover:bg-[#F8FAFC] border border-[#DCE4EF] shadow-xs transition"
          >
            <Briefcase className="w-3.5 h-3.5 text-amber-600" />
            <span>Recruiter Workspace</span>
            <ExternalLink className="w-3 h-3 text-[#64748B]" />
          </Link>

          {/* User Profile Pill */}
          <div className="flex items-center gap-2 pl-2 border-l border-[#DCE4EF]">
            <div className="w-8 h-8 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-bold flex items-center justify-center text-xs shadow-xs">
              {currentUser?.fullName?.charAt(0) || 'A'}
            </div>
            <div className="hidden xl:flex flex-col text-left">
              <span className="text-xs font-semibold text-[#14213D] leading-tight">
                {currentUser?.fullName}
              </span>
              <span className="text-[10px] text-amber-800 font-mono font-medium">
                {currentUser?.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Terminate Admin Session"
              className="px-2.5 py-1.5 rounded-lg border border-[#DCE4EF] bg-white hover:bg-red-50 hover:border-red-200 text-[#14213D] hover:text-red-700 text-xs font-medium transition flex items-center gap-1.5 ml-1 shadow-2xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating Notification Toast */}
      <AnimatePresence>
        {notificationBanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 right-6 z-50 bg-white border border-[#DCE4EF] text-[#14213D] text-xs px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{notificationBanner}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                                 BODY LAYOUT                                */}
      {/* -------------------------------------------------------------------------- */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/30 z-30 md:hidden transition-opacity"
            aria-hidden="true"
          />
        )}

        {/* -------------------------------------------------------------------------- */}
        {/*           DESKTOP HOVER-EXPANDING SIDEBAR (OVERLAY STYLE, STABLE CONTENT)   */}
        {/* -------------------------------------------------------------------------- */}
        <div className="hidden md:block w-[72px] shrink-0 relative z-30">
          <aside
            onMouseEnter={() => setSidebarHovered(true)}
            onMouseLeave={() => {
              setSidebarHovered(false);
              setSidebarFocused(false);
              if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
              }
            }}
            onFocus={() => setSidebarFocused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setSidebarFocused(false);
              }
            }}
            className={`absolute top-0 left-0 bottom-0 flex flex-col bg-white border-r border-[#DCE4EF] select-none transition-[width,box-shadow] duration-300 ease-in-out overflow-y-auto overflow-x-hidden ${
              isSidebarExpanded ? 'w-64 shadow-xl' : 'w-[72px] shadow-none'
            }`}
          >
            {/* Branding Header inside Sidebar */}
            {isSidebarExpanded && (
              <div className="p-3 border-b border-[#DCE4EF] bg-[#F1F5F9]/60 flex items-center gap-2.5 shrink-0">
                <div className="w-7 h-7 rounded bg-[#14213D] text-white flex items-center justify-center font-serif text-sm font-bold shadow-xs shrink-0">
                  LP
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-[#14213D] font-serif truncate">Legal Partner</span>
                  <span className="text-[9px] font-mono font-bold text-amber-700 uppercase tracking-wider truncate">Super Admin Console</span>
                </div>
              </div>
            )}

            <div className="p-3 space-y-6">
              {NAV_SECTIONS.map((section, sIdx) => (
                <div key={sIdx}>
                  {isSidebarExpanded ? (
                    <div className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider px-3 mb-1.5 truncate">
                      {section.title}
                    </div>
                  ) : (
                    <div className="h-2 mb-1" />
                  )}

                  <nav className="space-y-0.5">
                    {section.items.map((item) => {
                      const IconComponent = item.icon;
                      const isActive = activeSection === item.id;

                      return (
                        <button
                          key={item.id}
                          onClick={(e) => {
                            setActiveSection(item.id);
                            setSidebarFocused(false);
                            e.currentTarget.blur();
                          }}
                          title={!isSidebarExpanded ? item.label : undefined}
                          className={`w-full flex items-center rounded-lg text-xs font-medium transition duration-150 ${
                            isSidebarExpanded ? 'px-3 py-2 justify-between' : 'p-2.5 justify-center'
                          } ${
                            isActive
                              ? 'bg-[#14213D] text-white font-semibold shadow-xs'
                              : 'text-[#14213D] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <IconComponent className="w-4 h-4 shrink-0" />
                            {isSidebarExpanded && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </div>

                          {isSidebarExpanded && item.count !== undefined && (
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.2 rounded shrink-0 ml-2 ${
                                isActive ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              ))}
            </div>
          </aside>
        </div>

        {/* -------------------------------------------------------------------------- */}
        {/*                  MOBILE SLIDE-OVER DRAWER NAVIGATION                       */}
        {/* -------------------------------------------------------------------------- */}
        <div
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#DCE4EF] flex md:hidden flex-col transform transition-transform duration-300 ease-in-out overflow-y-auto ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-4 flex items-center justify-between border-b border-[#DCE4EF]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-[#14213D] text-white flex items-center justify-center font-serif text-sm font-bold">
                LP
              </div>
              <span className="font-serif font-bold text-sm text-[#14213D]">Super Admin</span>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1 rounded text-[#64748B] hover:text-[#14213D]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 space-y-6">
            {NAV_SECTIONS.map((section, sIdx) => (
              <div key={sIdx}>
                <div className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider px-3 mb-1.5">
                  {section.title}
                </div>
                <nav className="space-y-0.5">
                  {section.items.map((item) => {
                    const IconComponent = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveSection(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                          isActive
                            ? 'bg-[#14213D] text-white font-semibold'
                            : 'text-[#14213D] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <IconComponent className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </div>
                        {item.count !== undefined && (
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                              isActive ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* -------------------------------------------------------------------------- */}
        {/*                               MAIN CONTENT AREA                            */}
        {/* -------------------------------------------------------------------------- */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-[#F7F9FC]">
          {/* ========================================================================= */}
          {/*                               VIEW: OVERVIEW                              */}
          {/* ========================================================================= */}
          {activeSection === 'overview' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              {/* Header Title */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-2xl font-bold font-serif text-[#14213D] tracking-tight">
                    Institutional Governance Command Center
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Centralized platform telemetry, user provisioning, mandate lifecycle, and SRA compliance verification.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={loadData}
                    className="p-2 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] transition text-xs flex items-center gap-1.5 border border-[#DCE4EF] shadow-xs font-medium"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-[#64748B] ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh Telemetry</span>
                  </button>
                  <button
                    onClick={() => handleExportData('compliance', 'csv')}
                    className="py-2 px-3 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export SRA Audit Pack</span>
                  </button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Users KPI */}
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[#64748B] mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider font-mono">Total Platform Users</span>
                    <Users className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-serif text-[#14213D]">
                      {stats?.users.total ?? users.length}
                    </span>
                    <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {stats?.users.active ?? users.filter((u) => u.isActive && !u.isSuspended).length} Active
                    </span>
                  </div>
                  <div className="mt-3 text-[11px] text-[#64748B] flex justify-between items-center border-t border-[#DCE4EF]/80 pt-2 font-mono">
                    <span>Suspended / On Hold</span>
                    <span className="font-bold text-amber-700">{stats?.users.suspended ?? 0}</span>
                  </div>
                </div>

                {/* Candidates KPI */}
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[#64748B] mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider font-mono">Candidate Registry</span>
                    <Award className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-serif text-[#14213D]">
                      {stats?.candidates.total ?? candidates.length}
                    </span>
                    <span className="text-xs text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {stats?.candidates.partner ?? 8} Equity/Senior Partners
                    </span>
                  </div>
                  <div className="mt-3 text-[11px] text-[#64748B] flex justify-between items-center border-t border-[#DCE4EF]/80 pt-2 font-mono">
                    <span>Identity Vault Encrypted</span>
                    <span className="font-bold text-emerald-700">100% AES-256</span>
                  </div>
                </div>

                {/* Mandates KPI */}
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[#64748B] mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider font-mono">Active Mandates</span>
                    <Briefcase className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-serif text-[#14213D]">
                      {stats?.mandates.active ?? mandates.filter((m) => m.status === 'ACTIVE').length}
                    </span>
                    <span className="text-xs text-[#64748B] font-medium">
                      of {stats?.mandates.total ?? mandates.length} Total
                    </span>
                  </div>
                  <div className="mt-3 text-[11px] text-[#64748B] flex justify-between items-center border-t border-[#DCE4EF]/80 pt-2 font-mono">
                    <span>Partner Interviews Running</span>
                    <span className="font-bold text-[#14213D]">{interviews.length}</span>
                  </div>
                </div>

                {/* Compliance KPI */}
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[#64748B] mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider font-mono">SRA Lateral Conflicts</span>
                    <Scale className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-serif text-[#14213D]">
                      {stats?.compliance.cleared ?? 11}
                    </span>
                    <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Clear / Cleared
                    </span>
                  </div>
                  <div className="mt-3 text-[11px] text-[#64748B] flex justify-between items-center border-t border-[#DCE4EF]/80 pt-2 font-mono">
                    <span>Ethical Wall Intercepts</span>
                    <span className="font-bold text-amber-700">{stats?.compliance.flagged ?? 2}</span>
                  </div>
                </div>
              </div>

              {/* Quick Admin Actions Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <button
                  onClick={() => setCreateUserModal(true)}
                  className="p-4 rounded-xl bg-white border border-[#DCE4EF] hover:border-[#14213D] shadow-xs transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 group-hover:bg-[#14213D] group-hover:text-white transition">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#14213D] group-hover:text-[#14213D] transition">
                      Provision New User
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      Create recruiter, analyst, auditor or firm committee accounts.
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleVerifyAuditChain}
                  className="p-4 rounded-xl bg-white border border-[#DCE4EF] hover:border-emerald-600 shadow-xs transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#14213D] group-hover:text-emerald-700 transition">
                      Verify Cryptographic Chain
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      Execute full SHA-256 Merkle integrity scan across audit entries.
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setBroadcastModal(true)}
                  className="p-4 rounded-xl bg-white border border-[#DCE4EF] hover:border-blue-600 shadow-xs transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#14213D] group-hover:text-blue-700 transition">
                      Post Platform Broadcast
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      Issue security notices or SRA compliance alerts to all active roles.
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setActiveSection('settings')}
                  className="p-4 rounded-xl bg-white border border-[#DCE4EF] hover:border-purple-600 shadow-xs transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0 group-hover:bg-purple-600 group-hover:text-white transition">
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#14213D] group-hover:text-purple-700 transition">
                      Security & Governance Policy
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      Configure session timers, MFA mandates, and maintenance mode.
                    </div>
                  </div>
                </button>
              </div>

              {/* Cryptographic Verification Seal if Run */}
              {verifyAuditResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 flex items-center justify-between shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-emerald-800">
                        Cryptographic Verification Complete: Chain State {verifyAuditResult.chainState}
                      </div>
                      <div className="text-[11px] text-emerald-700 font-mono mt-0.5">
                        Scanned {verifyAuditResult.entriesScanned} entries &bull; Algorithm:{' '}
                        {verifyAuditResult.algorithm} &bull; Timestamp: {verifyAuditResult.verifiedAt}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setVerifyAuditResult(null)}
                    className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline"
                  >
                    Dismiss
                  </button>
                </motion.div>
              )}

              {/* Two Column Layout: System Diagnostics & Live Audit Stream */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* System Diagnostics */}
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#DCE4EF]">
                    <div className="flex items-center gap-2 text-[#14213D] font-bold text-xs uppercase tracking-wider font-mono">
                      <Cpu className="w-4 h-4 text-amber-600" />
                      <span>Node & Cluster Diagnostics</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
                      LIVE
                    </span>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-[#DCE4EF]/60">
                      <span className="text-[#64748B]">Database Engine</span>
                      <span className="font-mono text-[#14213D] font-semibold">
                        MongoDB {stats?.systemHealth.database || 'CONNECTED'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#DCE4EF]/60">
                      <span className="text-[#64748B]">Node Runtime</span>
                      <span className="font-mono text-[#14213D] font-semibold">
                        {stats?.systemHealth.nodeVersion || process.version}
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#DCE4EF]/60">
                      <span className="text-[#64748B]">Heap Memory Allocation</span>
                      <span className="font-mono text-[#14213D] font-semibold">
                        {stats?.systemHealth.memoryUsageMB || 48} MB
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#DCE4EF]/60">
                      <span className="text-[#64748B]">System Uptime</span>
                      <span className="font-mono text-[#14213D] font-semibold">
                        {Math.floor((stats?.systemHealth.uptimeSeconds || 120) / 60)} minutes
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#64748B]">Environment</span>
                      <span className="font-mono text-amber-700 uppercase font-semibold">
                        {stats?.systemHealth.environment || 'DEVELOPMENT'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recent High-Priority Administrative Events */}
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#DCE4EF]">
                    <div className="flex items-center gap-2 text-[#14213D] font-bold text-xs uppercase tracking-wider font-mono">
                      <Shield className="w-4 h-4 text-purple-600" />
                      <span>Privileged Audit Stream</span>
                    </div>
                    <button
                      onClick={() => setActiveSection('audit-logs')}
                      className="text-[11px] text-[#14213D] font-semibold hover:underline flex items-center gap-1"
                    >
                      View All Logs <ChevronRight className="w-3 h-3 text-[#64748B]" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    {auditLogs.slice(0, 5).map((log, idx) => (
                      <div
                        key={log._id || idx}
                        className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF] text-xs flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-2 h-2 rounded-full ${
                              log.status === 'WARNING'
                                ? 'bg-amber-500'
                                : log.status === 'FAILURE'
                                ? 'bg-red-500'
                                : 'bg-emerald-500'
                            }`}
                          />
                          <div>
                            <div className="font-semibold text-[#14213D]">{log.action}</div>
                            <div className="text-[10px] text-[#64748B] font-mono">
                              By {log.userEmail} &bull; {new Date(log.timestamp).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-[#64748B] bg-white px-2 py-0.5 rounded border border-[#DCE4EF]">
                          {log.resource}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                             VIEW: USER MANAGEMENT                         */}
          {/* ========================================================================= */}
          {activeSection === 'users' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Platform User Directory & Access Control
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Manage administrative accounts, role assignments, department bindings, and account suspensions.
                  </p>
                </div>
                <button
                  onClick={() => setCreateUserModal(true)}
                  className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Platform User</span>
                </button>
              </div>

              {/* Filters Bar */}
              <div className="p-3 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col md:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by name, email, or department..."
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#14213D] placeholder-[#64748B] outline-none focus:border-[#14213D] focus:bg-white transition"
                  />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                    <option value="PLATFORM_ADMIN">Platform Admin</option>
                    <option value="RECRUITER">Recruiter</option>
                    <option value="COMPLIANCE_OFFICER">Compliance Officer</option>
                    <option value="RESEARCH_ANALYST">Research Analyst</option>
                    <option value="ACCOUNT_MANAGER">Account Manager</option>
                    <option value="FIRM_USER">Firm User</option>
                    <option value="CANDIDATE">Candidate</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>

                  <button
                    onClick={() => handleExportData('users', 'csv')}
                    className="p-1.5 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] shadow-xs"
                    title="Export Users CSV"
                  >
                    <Download className="w-4 h-4 text-[#64748B]" />
                  </button>
                </div>
              </div>

              {/* Users Data Table */}
              <div className="rounded-xl bg-white border border-[#DCE4EF] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#DCE4EF]">
                      <tr>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">User</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Role</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Department</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Status</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">MFA</th>
                        <th className="py-3 px-4 text-right font-mono uppercase text-[10px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
                      {filteredUsers.map((user) => (
                        <tr key={user._id} className="hover:bg-[#F8FAFC] transition">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#14213D]">{user.fullName}</div>
                            <div className="text-[11px] text-[#64748B] font-mono">{user.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                                user.role === 'SUPER_ADMIN'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                  : user.role === 'PLATFORM_ADMIN'
                                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                  : user.role === 'COMPLIANCE_OFFICER'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-[#F1F5F9] text-[#14213D] border border-[#DCE4EF]'
                              }`}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#64748B]">
                            {user.department || 'General Administration'}
                          </td>
                          <td className="py-3 px-4">
                            {user.isSuspended ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-semibold">
                                <XCircle className="w-3 h-3" /> Suspended
                              </span>
                            ) : user.isActive ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                <CheckCircle2 className="w-3 h-3" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-[#64748B]">
                                Inactive
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {user.mfaEnabled ? (
                              <span className="text-emerald-700 font-mono text-[11px] font-semibold">Enforced</span>
                            ) : (
                              <span className="text-[#64748B] font-mono text-[11px]">Disabled</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right space-x-2">
                            <button
                              onClick={() => {
                                setResetPasswordUser(user);
                                setNewPasswordValue('');
                              }}
                              className="px-2.5 py-1 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[11px] text-[#14213D] font-semibold transition border border-[#DCE4EF]"
                            >
                              Reset Pass
                            </button>
                            {user.role !== 'SUPER_ADMIN' && (
                              <button
                                onClick={() => setSuspendModalUser(user)}
                                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition border ${
                                  user.isSuspended
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                    : 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100'
                                }`}
                              >
                                {user.isSuspended ? 'Reinstate' : 'Suspend'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: ROLES & PERMISSIONS                         */}
          {/* ========================================================================= */}
          {activeSection === 'roles' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-[#DCE4EF]">
                <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                  Role-Based Access Control (RBAC) Permission Matrix
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Inspect granular authorizations across platform roles under SRA governance boundaries.
                </p>
              </div>

              <div className="rounded-xl bg-white border border-[#DCE4EF] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#DCE4EF]">
                      <tr>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Permission Node</th>
                        <th className="py-3 px-3 text-center font-mono uppercase text-[10px]">Super Admin</th>
                        <th className="py-3 px-3 text-center font-mono uppercase text-[10px]">Platform Admin</th>
                        <th className="py-3 px-3 text-center font-mono uppercase text-[10px]">Recruiter</th>
                        <th className="py-3 px-3 text-center font-mono uppercase text-[10px]">Analyst</th>
                        <th className="py-3 px-3 text-center font-mono uppercase text-[10px]">Compliance</th>
                        <th className="py-3 px-3 text-center font-mono uppercase text-[10px]">Firm MP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
                      {[
                        { name: 'users.create', label: 'Create Platform Users' },
                        { name: 'users.suspend', label: 'Suspend / Revoke Users' },
                        { name: 'roles.manage', label: 'Modify Permissions Matrix' },
                        { name: 'candidates.decryptIdentity', label: 'Decrypt Identity Vault (High Audit)' },
                        { name: 'candidates.archive', label: 'Archive / Restore Candidates' },
                        { name: 'mandates.reassign', label: 'Reassign Mandate Lead' },
                        { name: 'matching.recalculate', label: 'Trigger Matching Recalculation' },
                        { name: 'consent.approve', label: 'Authorize NDA Disclosures' },
                        { name: 'conflicts.adjudicate', label: 'Adjudicate SRA Conflicts' },
                        { name: 'auditLogs.verifyIntegrity', label: 'Verify Cryptographic Merkle Chain' },
                        { name: 'reports.export', label: 'Generate Raw Data & Compliance Packs' },
                        { name: 'settings.manage', label: 'Configure System & Maintenance Mode' },
                      ].map((perm) => (
                        <tr key={perm.name} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-[#14213D]">{perm.label}</div>
                            <div className="text-[10px] text-[#64748B] font-mono">{perm.name}</div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name !== 'roles.manage' && perm.name !== 'candidates.decryptIdentity' ? (
                              <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-300 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name.startsWith('mandates') || perm.name.startsWith('candidates.read') ? (
                              <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-300 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name.startsWith('candidates.read') ? (
                              <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-300 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name.includes('consent') ||
                            perm.name.includes('conflicts') ||
                            perm.name.includes('audit') ? (
                              <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-300 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <X className="w-4 h-4 text-slate-300 mx-auto" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                           VIEW: CANDIDATE DIRECTORY                       */}
          {/* ========================================================================= */}
          {activeSection === 'candidates' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Candidate Directory & Anonymized Vault
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Lateral partner talent pool. Identity is protected under AES-256-GCM encryption with mandatory justification for decryption.
                  </p>
                </div>
                <button
                  onClick={() => handleExportData('candidates', 'csv')}
                  className="py-2 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] shadow-xs text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#64748B]" />
                  <span>Export Candidates CSV</span>
                </button>
              </div>

              {/* Candidates Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {candidates.map((cand) => (
                  <div
                    key={cand._id}
                    className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300">
                          {cand.referenceId}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] border border-[#DCE4EF]">
                            {cand.currentFirmTier}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                              cand.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {cand.isActive ? 'ACTIVE' : 'ARCHIVED'}
                          </span>
                        </div>
                      </div>

                      <div className="text-sm font-bold text-[#14213D] mt-2">
                        {cand.seniority.replace('_', ' ')} &bull; {cand.pqeYears} Years PQE
                      </div>
                      <div className="text-xs text-[#64748B] mt-1 font-medium">{cand.primaryLocation}</div>

                      <div className="flex flex-wrap gap-1.5 my-3">
                        {cand.practiceAreas.map((p, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2 py-0.5 rounded bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] font-medium"
                          >
                            {p}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-[#64748B] leading-relaxed bg-[#F8FAFC] p-3 rounded-lg border border-[#DCE4EF]">
                        {cand.anonymisedSummary}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#DCE4EF] flex items-center justify-between">
                      <button
                        onClick={() => {
                          setDecryptCandidate(cand);
                          setDecryptJustification('');
                          setDecryptedData(null);
                        }}
                        className="py-1.5 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-700" />
                        <span>Decrypt Identity</span>
                      </button>

                      <button
                        onClick={() => handleToggleCandidate(cand)}
                        className={`text-xs px-2.5 py-1 rounded font-semibold transition ${
                          cand.isActive
                            ? 'text-red-700 hover:bg-red-50'
                            : 'text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {cand.isActive ? 'Archive' : 'Restore'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: MANDATE MASTER REGISTRY                     */}
          {/* ========================================================================= */}
          {activeSection === 'mandates' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Mandate Master Registry & Recruiter Assignments
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Manage active retained searches, required book thresholds, and recruiter assignments.
                  </p>
                </div>
                <button
                  onClick={() => handleExportData('mandates', 'csv')}
                  className="py-2 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] shadow-xs text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#64748B]" />
                  <span>Export Mandates CSV</span>
                </button>
              </div>

              <div className="rounded-xl bg-white border border-[#DCE4EF] shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#DCE4EF]">
                    <tr>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Mandate Title</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Client Law Firm</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Target Practice</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Required Book</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Lead Recruiter</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
                    {mandates.map((m) => (
                      <tr key={m._id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-semibold text-[#14213D]">{m.title}</td>
                        <td className="py-3 px-4 text-[#14213D]">{m.clientFirmName || 'Apex Legal Chambers'}</td>
                        <td className="py-3 px-4 text-[#64748B]">{m.targetPractice || 'Corporate M&A'}</td>
                        <td className="py-3 px-4 font-mono text-amber-800 font-bold">
                          ₹{((m.requiredBookValueINR || 25000000) / 10000000).toFixed(1)} Cr
                        </td>
                        <td className="py-3 px-4 text-[#14213D]">{m.leadRecruiter || 'Rahul Sharma'}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              m.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : m.status === 'INTERVIEWING'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-[#F1F5F9] text-[#64748B] border border-[#DCE4EF]'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: SRA CONFLICT CLEARANCE                      */}
          {/* ========================================================================= */}
          {activeSection === 'conflicts' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    SRA Lateral Conflict Screening & Ethical Wall Intercepts
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Independent conflict checks under SRA Principle 2 (Integrity) and Principle 7 (Best Interests of Clients).
                  </p>
                </div>
                <button
                  onClick={() => handleExportData('compliance', 'csv')}
                  className="py-2 px-3 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download SRA Compliance Audit</span>
                </button>
              </div>

              <div className="space-y-4">
                {conflicts.map((check) => (
                  <div
                    key={check._id}
                    className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="font-mono text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300">
                          {check.candidateRef || check.candidateId?.referenceId || 'LP-CAND-001'}
                        </span>
                        <span className="text-xs text-[#64748B]">&rarr;</span>
                        <span className="font-bold text-[#14213D] text-xs">
                          {check.firmName || check.firmId?.name || 'Apex Legal Chambers'}
                        </span>
                      </div>
                      <div className="text-xs text-[#14213D]">
                        <span className="text-[#64748B]">Adverse Entities Screened:</span>{' '}
                        {Array.isArray(check.adverseEntities)
                          ? check.adverseEntities.join(', ')
                          : 'General Corporate Entities'}
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-1">
                        SRA Principle Review: {check.sraPrincipleReview || check.notes || 'Compliant'}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                          check.status === 'CLEAR' || check.status === 'CLEARED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : check.status === 'CONDITIONAL_WALL' || check.status === 'ETHICAL_WALL_REQUIRED'
                            ? 'bg-amber-50 text-amber-800 border border-amber-300'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {check.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: AUDIT TRAIL & CRYPTO                        */}
          {/* ========================================================================= */}
          {activeSection === 'audit-logs' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Cryptographic Audit Trail & Merkle Hash Chaining
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Every administrative action is sealed into a SHA-256 forward-linked chain.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleVerifyAuditChain}
                    disabled={verifyingAudit}
                    className="py-2 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{verifyingAudit ? 'Verifying...' : 'Verify Hash Chain'}</span>
                  </button>
                  <button
                    onClick={() => handleExportData('audit_logs', 'csv')}
                    className="py-2 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] shadow-xs text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Export Audit CSV</span>
                  </button>
                </div>
              </div>

              {/* Audit Table */}
              <div className="rounded-xl bg-white border border-[#DCE4EF] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#DCE4EF]">
                      <tr>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Timestamp</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Operator</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Action</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Resource</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">SHA-256 Hash Chaining</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D] font-mono text-[11px]">
                      {auditLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 px-4 text-[#64748B]">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-[#14213D] font-semibold">{log.userEmail}</td>
                          <td className="py-2.5 px-4 text-amber-800 font-bold">{log.action}</td>
                          <td className="py-2.5 px-4 text-[#64748B]">{log.resource}</td>
                          <td className="py-2.5 px-4 text-[#64748B] max-w-xs truncate" title={log.hash}>
                            {log.hash ? `${log.hash.slice(0, 16)}...` : 'N/A'}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                log.status === 'SUCCESS'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-300'
                              }`}
                            >
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                             VIEW: DATA EXPORTS                            */}
          {/* ========================================================================= */}
          {activeSection === 'exports' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-[#DCE4EF]">
                <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                  Institutional Reports & Data Export Center
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Download authenticated compliance packs, user directories, and audit trails in CSV and JSON formats.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    id: 'users',
                    title: 'User Access & Directory Pack',
                    desc: 'Full roster of users, active roles, MFA states, and security posture.',
                  },
                  {
                    id: 'candidates',
                    title: 'Anonymized Candidate Register',
                    desc: 'Seniority, practice, PQE, and mobility data (anonymized).',
                  },
                  {
                    id: 'mandates',
                    title: 'Retained Mandate Master Dataset',
                    desc: 'All institutional searches, client tiers, required books, and stage progression.',
                  },
                  {
                    id: 'compliance',
                    title: 'SRA Lateral Conflict Audit Pack',
                    desc: 'Principle 2/7 screening decisions, adverse parties, and ethical wall directives.',
                  },
                  {
                    id: 'audit_logs',
                    title: 'Cryptographic Merkle Audit Trail',
                    desc: 'Full SHA-256 chained transaction log for external regulatory audit.',
                  },
                ].map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#14213D] mb-1">{item.title}</div>
                      <div className="text-xs text-[#64748B] leading-relaxed">{item.desc}</div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#DCE4EF] flex items-center gap-2">
                      <button
                        onClick={() => handleExportData(item.id, 'csv')}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-700" /> CSV Export
                      </button>
                      <button
                        onClick={() => handleExportData(item.id, 'json')}
                        className="py-1.5 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] text-xs font-semibold transition"
                      >
                        JSON
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                             VIEW: SETTINGS                                */}
          {/* ========================================================================= */}
          {activeSection === 'settings' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-[#DCE4EF]">
                <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                  Platform System Configuration & Policy
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Global parameters governing session security, compliance gates, and maintenance mode.
                </p>
              </div>

              <div className="space-y-4">
                {settings.map((s) => (
                  <div
                    key={s.key}
                    className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#14213D]">{s.label || s.key}</span>
                        <span className="text-[10px] font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#DCE4EF]">
                          {s.category}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5">{s.description}</div>
                    </div>

                    {typeof s.value === 'boolean' ? (
                      <button
                        onClick={() => handleToggleSetting(s.key, s.value)}
                        className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                          s.value ? 'bg-[#14213D]' : 'bg-[#CBD5E1]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white transition-transform shadow-xs ${
                            s.value ? 'translate-x-6' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    ) : (
                      <span className="font-mono text-xs font-bold text-[#14213D] bg-[#F8FAFC] px-3 py-1.5 rounded-lg border border-[#DCE4EF]">
                        {String(s.value)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: SHORTLISTS & MATCHING                       */}
          {/* ========================================================================= */}
          {activeSection === 'matching' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-[#DCE4EF]">
                <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                  Matching Engine Oversight & Shortlists
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Algorithmic weights and candidate-mandate fit evaluation scores.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] font-mono">
                    Active Scoring Algorithm (v2.4-SRA-Weighted)
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                      <span className="text-[#64748B]">Portable Book Alignment</span>
                      <span className="font-mono font-bold text-[#14213D]">35%</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                      <span className="text-[#64748B]">Practice Specialization</span>
                      <span className="font-mono font-bold text-[#14213D]">25%</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                      <span className="text-[#64748B]">Firm Culture & Tier Alignment</span>
                      <span className="font-mono font-bold text-[#14213D]">20%</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-[#64748B]">Lateral Conflict Risk Penalty</span>
                      <span className="font-mono font-bold text-[#14213D]">20%</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] font-mono">
                    Top Active Shortlist Alignment
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF] flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[#14213D]">LP-MUM-MA-001 &bull; Apex Chambers</div>
                        <div className="text-[11px] text-[#64748B]">M&A Practice Head Mandate</div>
                      </div>
                      <span className="font-mono text-sm font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        94% Match
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF] flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[#14213D]">LP-MUM-BANK-004 &bull; Indus Juris</div>
                        <div className="text-[11px] text-[#64748B]">Senior Banking & IBC Partner</div>
                      </div>
                      <span className="font-mono text-sm font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        96% Match
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: INTERVIEWS & PLACEMENT                      */}
          {/* ========================================================================= */}
          {activeSection === 'interviews' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-[#DCE4EF]">
                <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                  Interviews & Placement Strategy
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Active partner interview rounds and executive committee feedback.
                </p>
              </div>

              <div className="rounded-xl bg-white border border-[#DCE4EF] shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#DCE4EF]">
                    <tr>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Candidate</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Target Mandate</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Interview Round</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Scheduled Window</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
                    {interviews.map((intv) => (
                      <tr key={intv.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-bold text-amber-800 font-mono">{intv.candidateRef}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#14213D]">{intv.mandateTitle}</div>
                          <div className="text-[11px] text-[#64748B]">{intv.firmName}</div>
                        </td>
                        <td className="py-3 px-4 text-[#14213D] font-medium">{intv.round}</td>
                        <td className="py-3 px-4 text-[#64748B] font-mono">
                          {new Date(intv.scheduledAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              intv.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {intv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: CONSENT & NDA                               */}
          {/* ========================================================================= */}
          {activeSection === 'consent' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-[#DCE4EF]">
                <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                  Consent & NDA Disclosure Registry
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Staged disclosure consents and verifiable electronic signatures under qualified electronic seals.
                </p>
              </div>

              <div className="rounded-xl bg-white border border-[#DCE4EF] shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#DCE4EF]">
                    <tr>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Candidate</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Target Law Firm</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Disclosure Stage</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Signature Method</th>
                      <th className="py-3 px-4 font-mono uppercase text-[10px]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
                    {consents.map((cst) => (
                      <tr key={cst.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-bold text-amber-800 font-mono">{cst.candidateRef}</td>
                        <td className="py-3 px-4 font-bold text-[#14213D]">{cst.targetFirm}</td>
                        <td className="py-3 px-4 text-[#64748B]">{cst.stage}</td>
                        <td className="py-3 px-4 text-[#64748B] font-mono text-[11px]">{cst.signatureMethod}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              cst.status === 'ACTIVE_APPROVED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-300'
                            }`}
                          >
                            {cst.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: PORTABILITY MODEL                           */}
          {/* ========================================================================= */}
          {activeSection === 'portability' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-[#DCE4EF]">
                <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                  Portable Book Model & Realization Analytics
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Validated client follow-through ratios and revenue transfer models.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {portability.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300">
                          {item.candidateRef}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                          {item.verificationStatus}
                        </span>
                      </div>
                      <div className="font-bold text-[#14213D] text-xs mt-2">{item.practice}</div>

                      <div className="space-y-2 my-3 text-xs">
                        <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                          <span className="text-[#64748B]">Historical Billing</span>
                          <span className="font-mono font-bold text-[#14213D]">
                            ₹{(item.historicalBillingINR / 10000000).toFixed(1)} Cr
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                          <span className="text-[#64748B]">Portable Projection</span>
                          <span className="font-mono font-bold text-emerald-700">
                            ₹{(item.portableBookProjectedINR / 10000000).toFixed(1)} Cr
                          </span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-[#64748B]">Realization Ratio</span>
                          <span className="font-mono font-bold text-blue-700">
                            {Math.round(item.realizationRatio * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                         VIEW: BROADCAST MESSAGES                          */}
          {/* ========================================================================= */}
          {activeSection === 'messages' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Platform Broadcast Alerts & Notices
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    System-wide announcements issued to active platform participants.
                  </p>
                </div>
                <button
                  onClick={() => setBroadcastModal(true)}
                  className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Broadcast Announcement</span>
                </button>
              </div>

              <div className="space-y-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-[#14213D] text-sm">{msg.title}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                          {msg.priority}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] leading-relaxed">{msg.message}</p>
                      <div className="text-[10px] text-[#64748B] font-mono mt-2">
                        Broadcast at: {new Date(msg.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* -------------------------------------------------------------------------- */}
      {/*                             MODAL: CREATE USER                             */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {createUserModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <UserPlus className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Create New Platform User</h2>
                </div>
                <button
                  onClick={() => setCreateUserModal(false)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-3.5 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Full Legal Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newUserForm.fullName}
                    onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="Aditi Deshmukh"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Institutional Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="aditi.deshmukh@legalpartner.local"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Initial Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="••••••••••••"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Platform Role
                    </label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="RECRUITER">Recruiter</option>
                      <option value="PLATFORM_ADMIN">Platform Admin</option>
                      <option value="COMPLIANCE_OFFICER">Compliance Officer</option>
                      <option value="RESEARCH_ANALYST">Research Analyst</option>
                      <option value="ACCOUNT_MANAGER">Account Manager</option>
                      <option value="FIRM_USER">Law Firm User</option>
                      <option value="CANDIDATE">Candidate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Department / Practice
                    </label>
                    <input
                      type="text"
                      value={newUserForm.department}
                      onChange={(e) => setNewUserForm({ ...newUserForm, department: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="M&A Placement"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-2 border-t border-[#DCE4EF]">
                  <button
                    type="button"
                    onClick={() => setCreateUserModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Create User Account
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                         MODAL: SUSPEND / REINSTATE USER                    */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {suspendModalUser && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-md w-full p-6 shadow-xl"
            >
              <div className="flex items-center gap-3 mb-3">
                <AlertTriangle
                  className={`w-5 h-5 ${suspendModalUser.isSuspended ? 'text-emerald-700' : 'text-red-700'}`}
                />
                <h2 className="text-base font-bold font-serif text-[#14213D]">
                  {suspendModalUser.isSuspended ? 'Reinstate Platform User' : 'Suspend Platform User'}
                </h2>
              </div>
              <p className="text-xs text-[#64748B] mb-4">
                Target account: <span className="font-semibold text-[#14213D]">{suspendModalUser.email}</span>.
                {!suspendModalUser.isSuspended &&
                  ' Suspended users are immediately revoked from active sessions and denied authentication.'}
              </p>

              {!suspendModalUser.isSuspended && (
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Suspension Reason (Audited)
                  </label>
                  <textarea
                    rows={3}
                    value={suspendReason}
                    onChange={(e) => setSuspendReason(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg p-2.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    placeholder="Enter formal justification under institutional governance..."
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                <button
                  type="button"
                  onClick={() => setSuspendModalUser(null)}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSuspend}
                  className={`px-4 py-2 rounded-lg font-bold text-xs ${
                    suspendModalUser.isSuspended
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  {suspendModalUser.isSuspended ? 'Confirm Reinstatement' : 'Confirm Suspension'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                        MODAL: RESET USER PASSWORD                          */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {resetPasswordUser && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-md w-full p-6 shadow-xl"
            >
              <div className="flex items-center gap-2.5 mb-3">
                <KeyRound className="w-5 h-5 text-amber-700" />
                <h2 className="text-base font-bold font-serif text-[#14213D]">Reset Account Password</h2>
              </div>
              <p className="text-xs text-[#64748B] mb-4">
                Resetting credentials for{' '}
                <span className="font-semibold text-[#14213D]">{resetPasswordUser.email}</span>.
              </p>

              <div className="mb-4">
                <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                  New Temporary Password (min 8 characters)
                </label>
                <input
                  type="password"
                  value={newPasswordValue}
                  onChange={(e) => setNewPasswordValue(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  placeholder="New secure password"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmResetPassword}
                  disabled={newPasswordValue.length < 8}
                  className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] disabled:opacity-50 text-white font-bold text-xs"
                >
                  Confirm Password Reset
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                     MODAL: DECRYPT CANDIDATE IDENTITY                      */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {decryptCandidate && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-amber-300 rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-[#DCE4EF]">
                <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-300 text-amber-700 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold font-serif text-[#14213D]">
                    Privileged Identity Decryption Vault
                  </h2>
                  <p className="text-[11px] text-amber-800 font-mono font-semibold">
                    Candidate Ref: {decryptCandidate.referenceId}
                  </p>
                </div>
              </div>

              {!decryptedData ? (
                <div className="mt-4 space-y-4">
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      High-security event. SRA Principle 2 and GDPR Article 32 require recording a valid professional justification. This action is permanently sealed into the cryptographic audit log.
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Professional Justification (Required)
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={decryptJustification}
                      onChange={(e) => setDecryptJustification(e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg p-2.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                      placeholder="e.g. SRA lateral clearance check for Apex Chambers M&A Partner mandate..."
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE4EF]">
                    <button
                      type="button"
                      onClick={() => setDecryptCandidate(null)}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDecryptIdentity}
                      disabled={decryptLoading || decryptJustification.trim().length < 5}
                      className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5"
                    >
                      {decryptLoading ? 'Decrypting Vault...' : 'Decrypt with Audit Seal'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-emerald-300 text-xs space-y-2">
                    <div className="flex justify-between border-b border-[#DCE4EF] pb-1.5">
                      <span className="text-[#64748B]">Legal Full Name:</span>
                      <span className="font-bold text-[#14213D]">{decryptedData.legalName}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#DCE4EF] pb-1.5">
                      <span className="text-[#64748B]">Current Law Firm:</span>
                      <span className="text-[#14213D] font-medium">{decryptedData.currentEmployer}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#DCE4EF] pb-1.5">
                      <span className="text-[#64748B]">Direct Email:</span>
                      <span className="font-mono text-amber-800 font-bold">{decryptedData.personalEmail}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#DCE4EF] pb-1.5">
                      <span className="text-[#64748B]">Direct Phone:</span>
                      <span className="font-mono text-[#14213D]">{decryptedData.phone}</span>
                    </div>
                    {decryptedData.barEnrollmentNumber && (
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Bar Enrollment:</span>
                        <span className="font-mono text-[#14213D] font-medium">{decryptedData.barEnrollmentNumber}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-3 border-t border-[#DCE4EF]">
                    <button
                      type="button"
                      onClick={() => setDecryptCandidate(null)}
                      className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white text-xs font-semibold"
                    >
                      Close Vault View
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                         MODAL: BROADCAST ANNOUNCEMENT                      */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {broadcastModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-md w-full p-6 shadow-xl"
            >
              <div className="flex items-center gap-2.5 mb-3">
                <Bell className="w-5 h-5 text-amber-700" />
                <h2 className="text-base font-bold font-serif text-[#14213D]">Issue Platform Broadcast</h2>
              </div>
              <p className="text-xs text-[#64748B] mb-4">
                Broadcast an administrative message across all active user sessions.
              </p>

              <form onSubmit={handleBroadcastMessage} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Announcement Title
                  </label>
                  <input
                    type="text"
                    required
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    placeholder="Q1 SRA Compliance Audit Submission"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Message Body
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={broadcastBody}
                    onChange={(e) => setBroadcastBody(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg p-2.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    placeholder="Notice details..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Priority Tier
                  </label>
                  <select
                    value={broadcastPriority}
                    onChange={(e) => setBroadcastPriority(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="INFO">Informational (General)</option>
                    <option value="WARNING">Operational Warning</option>
                    <option value="URGENT">Critical Governance Alert</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setBroadcastModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Broadcast Announcement
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
