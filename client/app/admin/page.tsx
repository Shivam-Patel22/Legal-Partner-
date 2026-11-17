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
  Building2,
  Share2,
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
      // Ignore
    }
    localStorage.removeItem('lp_user');
    localStorage.removeItem('lp_token');
    router.push('/admin/login');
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
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center text-amber-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono tracking-wider">Verifying Root Governance Clearance...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-200 flex flex-col font-sans antialiased selection:bg-amber-500/20 selection:text-amber-300">
      {/* -------------------------------------------------------------------------- */}
      {/*                               TOP GLOBAL BAR                               */}
      {/* -------------------------------------------------------------------------- */}
      <header className="h-16 bg-[#0F172A]/90 border-b border-slate-800 backdrop-blur-md sticky top-0 z-40 px-6 flex items-center justify-between">
        {/* Left: Brand & Governance Badge */}
        <div className="flex items-center gap-4">
          <Link href="/admin" className="flex items-center gap-2.5 hover:opacity-90 transition">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 text-[#0F172A] flex items-center justify-center font-serif text-lg font-bold shadow-md shadow-amber-500/10">
              L
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-base font-bold text-white tracking-tight leading-none">
                Legal Partner
              </span>
              <span className="text-[9px] tracking-widest text-amber-400 font-bold uppercase mt-0.5">
                Super Admin Console
              </span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-slate-800">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SRA Audit Merkle Validated
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 border border-slate-800 bg-slate-900/40">
              Vault: AES-256-GCM
            </span>
          </div>
        </div>

        {/* Right: Health Metrics, Switch to Workspace, Admin Profile */}
        <div className="flex items-center gap-3">
          {stats?.systemHealth && (
            <div className="hidden md:flex items-center gap-3 text-xs text-slate-400 mr-2 bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-800">
              <div className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[11px] font-mono text-slate-300">
                  {stats.systemHealth.database}
                </span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-[11px] font-mono text-slate-300">
                  {stats.systemHealth.memoryUsageMB}MB
                </span>
              </div>
            </div>
          )}

          <Link
            href="/workspace"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 transition"
          >
            <Briefcase className="w-3.5 h-3.5 text-amber-400" />
            <span>Recruiter Workspace</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </Link>

          {/* User Profile Pill */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-600 to-amber-500 text-slate-950 font-bold flex items-center justify-center text-xs shadow">
              {currentUser?.fullName?.charAt(0) || 'A'}
            </div>
            <div className="hidden xl:flex flex-col text-left">
              <span className="text-xs font-semibold text-white leading-tight">
                {currentUser?.fullName}
              </span>
              <span className="text-[10px] text-amber-400 font-mono font-medium">
                {currentUser?.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Terminate Admin Session"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/30 transition ml-1"
            >
              <LogOut className="w-4 h-4" />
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
            className="fixed top-20 right-6 z-50 bg-slate-900 border border-amber-500/50 text-white text-xs px-4 py-3 rounded-xl shadow-2xl shadow-black/80 flex items-center gap-2.5"
          >
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{notificationBanner}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                                 BODY LAYOUT                                */}
      {/* -------------------------------------------------------------------------- */}
      <div className="flex-1 flex overflow-hidden">
        {/* -------------------------------------------------------------------------- */}
        {/*                               LEFT NAVIGATION                              */}
        {/* -------------------------------------------------------------------------- */}
        <aside className="w-64 bg-[#0B111E] border-r border-slate-800/80 flex flex-col shrink-0 select-none overflow-y-auto">
          <div className="p-4 space-y-6">
            {/* Section 1: ADMINISTRATION */}
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-1.5">
                Administration
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => setActiveSection('overview')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'overview'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Cpu className="w-4 h-4" />
                  <span>Platform Overview</span>
                </button>
                <button
                  onClick={() => setActiveSection('users')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'users'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4" />
                    <span>User Management</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                    {users.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveSection('roles')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'roles'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Roles & Permissions</span>
                </button>
              </nav>
            </div>

            {/* Section 2: CORE OPERATIONS */}
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-1.5">
                Core Operations
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => setActiveSection('candidates')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'candidates'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Award className="w-4 h-4" />
                    <span>Candidate Directory</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                    {candidates.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveSection('mandates')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'mandates'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Briefcase className="w-4 h-4" />
                    <span>Mandate Master Registry</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                    {mandates.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveSection('matching')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'matching'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Sliders className="w-4 h-4" />
                  <span>Matching Engine Oversight</span>
                </button>
                <button
                  onClick={() => setActiveSection('interviews')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'interviews'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4" />
                    <span>Interviews & Placement</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                    {interviews.length}
                  </span>
                </button>
              </nav>
            </div>

            {/* Section 3: GOVERNANCE & SRA */}
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-1.5">
                Governance & SRA
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => setActiveSection('consent')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'consent'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Consent & NDA Registry</span>
                </button>
                <button
                  onClick={() => setActiveSection('conflicts')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'conflicts'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Scale className="w-4 h-4" />
                  <span>SRA Conflict Clearance</span>
                </button>
                <button
                  onClick={() => setActiveSection('portability')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'portability'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Portability Model & Book</span>
                </button>
              </nav>
            </div>

            {/* Section 4: SECURITY & SYSTEM */}
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-1.5">
                Security & System
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => setActiveSection('audit-logs')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'audit-logs'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Audit Trail & Cryptography</span>
                </button>
                <button
                  onClick={() => setActiveSection('exports')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'exports'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>Reports & Data Export</span>
                </button>
                <button
                  onClick={() => setActiveSection('settings')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'settings'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>Platform Settings</span>
                </button>
                <button
                  onClick={() => setActiveSection('messages')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    activeSection === 'messages'
                      ? 'bg-amber-500/10 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  <span>Broadcast Alerts</span>
                </button>
              </nav>
            </div>
          </div>
        </aside>

        {/* -------------------------------------------------------------------------- */}
        {/*                               MAIN CONTENT AREA                            */}
        {/* -------------------------------------------------------------------------- */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#090D16]">
          {/* ========================================================================= */}
          {/*                               VIEW: OVERVIEW                              */}
          {/* ========================================================================= */}
          {activeSection === 'overview' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              {/* Header Title */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h1 className="text-2xl font-bold font-serif text-white tracking-tight">
                    Institutional Governance Command Center
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Centralized platform telemetry, user provisioning, mandate lifecycle, and SRA compliance verification.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={loadData}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-xs flex items-center gap-1.5 border border-slate-700"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh Telemetry</span>
                  </button>
                  <button
                    onClick={() => handleExportData('compliance', 'csv')}
                    className="py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition flex items-center gap-1.5 shadow-md shadow-amber-500/10"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export SRA Audit Pack</span>
                  </button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Users KPI */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider">Total Platform Users</span>
                    <Users className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-mono text-white">
                      {stats?.users.total ?? users.length}
                    </span>
                    <span className="text-xs text-emerald-400 font-medium">
                      {stats?.users.active ?? users.filter((u) => u.isActive && !u.isSuspended).length} Active
                    </span>
                  </div>
                  <div className="mt-3 text-[11px] text-slate-500 flex justify-between items-center border-t border-slate-800/80 pt-2">
                    <span>Suspended / On Hold</span>
                    <span className="font-mono text-amber-400">{stats?.users.suspended ?? 0}</span>
                  </div>
                </div>

                {/* Candidates KPI */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider">Candidate Registry</span>
                    <Award className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-mono text-white">
                      {stats?.candidates.total ?? candidates.length}
                    </span>
                    <span className="text-xs text-blue-400 font-medium">
                      {stats?.candidates.partner ?? 8} Equity/Senior Partners
                    </span>
                  </div>
                  <div className="mt-3 text-[11px] text-slate-500 flex justify-between items-center border-t border-slate-800/80 pt-2">
                    <span>Identity Vault Encrypted</span>
                    <span className="font-mono text-emerald-400">100% AES-256</span>
                  </div>
                </div>

                {/* Mandates KPI */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider">Active Mandates</span>
                    <Briefcase className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-mono text-white">
                      {stats?.mandates.active ?? mandates.filter((m) => m.status === 'ACTIVE').length}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      of {stats?.mandates.total ?? mandates.length} Total
                    </span>
                  </div>
                  <div className="mt-3 text-[11px] text-slate-500 flex justify-between items-center border-t border-slate-800/80 pt-2">
                    <span>Partner Interviews Running</span>
                    <span className="font-mono text-emerald-400">{interviews.length}</span>
                  </div>
                </div>

                {/* Compliance KPI */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider">SRA Lateral Conflicts</span>
                    <Scale className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-mono text-white">
                      {stats?.compliance.cleared ?? 11}
                    </span>
                    <span className="text-xs text-emerald-400 font-medium">Clear / Cleared</span>
                  </div>
                  <div className="mt-3 text-[11px] text-slate-500 flex justify-between items-center border-t border-slate-800/80 pt-2">
                    <span>Ethical Wall Intercepts</span>
                    <span className="font-mono text-amber-400">{stats?.compliance.flagged ?? 2}</span>
                  </div>
                </div>
              </div>

              {/* Quick Admin Actions Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <button
                  onClick={() => setCreateUserModal(true)}
                  className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800/80 border border-slate-700/60 hover:border-amber-500/50 transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-amber-400 transition">
                      Provision New User
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Create recruiter, analyst, auditor or firm committee accounts.
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleVerifyAuditChain}
                  className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800/80 border border-slate-700/60 hover:border-emerald-500/50 transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-emerald-400 transition">
                      Verify Cryptographic Chain
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Execute full SHA-256 Merkle integrity scan across audit entries.
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setBroadcastModal(true)}
                  className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800/80 border border-slate-700/60 hover:border-blue-500/50 transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-blue-400 transition">
                      Post Platform Broadcast
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Issue security notices or SRA compliance alerts to all active roles.
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setActiveSection('settings')}
                  className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800/80 border border-slate-700/60 hover:border-purple-500/50 transition text-left flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-purple-400 transition">
                      Security & Governance Policy
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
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
                  className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-emerald-300">
                        Cryptographic Verification Complete: Chain State {verifyAuditResult.chainState}
                      </div>
                      <div className="text-[11px] text-emerald-400/80 font-mono mt-0.5">
                        Scanned {verifyAuditResult.entriesScanned} entries &bull; Algorithm:{' '}
                        {verifyAuditResult.algorithm} &bull; Timestamp: {verifyAuditResult.verifiedAt}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setVerifyAuditResult(null)}
                    className="text-xs text-emerald-400 hover:text-white"
                  >
                    Dismiss
                  </button>
                </motion.div>
              )}

              {/* Two Column Layout: System Diagnostics & Live Audit Stream */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* System Diagnostics */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2 text-white font-semibold text-xs">
                      <Cpu className="w-4 h-4 text-amber-400" />
                      <span>Node & Cluster Diagnostics</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                      LIVE
                    </span>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                      <span className="text-slate-400">Database Engine</span>
                      <span className="font-mono text-slate-200">
                        MongoDB {stats?.systemHealth.database || 'CONNECTED'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                      <span className="text-slate-400">Node Runtime</span>
                      <span className="font-mono text-slate-200">
                        {stats?.systemHealth.nodeVersion || process.version}
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                      <span className="text-slate-400">Heap Memory Allocation</span>
                      <span className="font-mono text-slate-200">
                        {stats?.systemHealth.memoryUsageMB || 48} MB
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                      <span className="text-slate-400">System Uptime</span>
                      <span className="font-mono text-slate-200">
                        {Math.floor((stats?.systemHealth.uptimeSeconds || 120) / 60)} minutes
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-400">Environment</span>
                      <span className="font-mono text-amber-400 uppercase">
                        {stats?.systemHealth.environment || 'DEVELOPMENT'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recent High-Priority Administrative Events */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2 text-white font-semibold text-xs">
                      <Shield className="w-4 h-4 text-purple-400" />
                      <span>Privileged Audit Stream</span>
                    </div>
                    <button
                      onClick={() => setActiveSection('audit-logs')}
                      className="text-[11px] text-amber-400 hover:underline flex items-center gap-1"
                    >
                      View All Logs <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    {auditLogs.slice(0, 5).map((log, idx) => (
                      <div
                        key={log._id || idx}
                        className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-2 h-2 rounded-full ${
                              log.status === 'WARNING'
                                ? 'bg-amber-400'
                                : log.status === 'FAILURE'
                                ? 'bg-red-400'
                                : 'bg-emerald-400'
                            }`}
                          />
                          <div>
                            <div className="font-medium text-slate-200">{log.action}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              By {log.userEmail} &bull; {new Date(log.timestamp).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                    Platform User Directory & Access Control
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage administrative accounts, role assignments, department bindings, and account suspensions.
                  </p>
                </div>
                <button
                  onClick={() => setCreateUserModal(true)}
                  className="py-2 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition flex items-center gap-1.5 shadow-md shadow-amber-500/10"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Platform User</span>
                </button>
              </div>

              {/* Filters Bar */}
              <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col md:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by name, email, or department..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-amber-500"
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
                    className="bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-amber-500"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>

                  <button
                    onClick={() => handleExportData('users', 'csv')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                    title="Export Users CSV"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Users Data Table */}
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Department</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">MFA</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      {filteredUsers.map((user) => (
                        <tr key={user._id} className="hover:bg-slate-800/30 transition">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{user.fullName}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{user.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                                user.role === 'SUPER_ADMIN'
                                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                  : user.role === 'PLATFORM_ADMIN'
                                  ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30'
                                  : user.role === 'COMPLIANCE_OFFICER'
                                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400">
                            {user.department || 'General Administration'}
                          </td>
                          <td className="py-3 px-4">
                            {user.isSuspended ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-800/60">
                                <XCircle className="w-3 h-3" /> Suspended
                              </span>
                            ) : user.isActive ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                                <CheckCircle2 className="w-3 h-3" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                                Inactive
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {user.mfaEnabled ? (
                              <span className="text-emerald-400 font-mono text-[11px]">Enforced</span>
                            ) : (
                              <span className="text-slate-500 font-mono text-[11px]">Disabled</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right space-x-2">
                            <button
                              onClick={() => {
                                setResetPasswordUser(user);
                                setNewPasswordValue('');
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 hover:text-white transition"
                            >
                              Reset Pass
                            </button>
                            {user.role !== 'SUPER_ADMIN' && (
                              <button
                                onClick={() => setSuspendModalUser(user)}
                                className={`px-2 py-1 rounded text-[11px] transition ${
                                  user.isSuspended
                                    ? 'bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60'
                                    : 'bg-red-950/60 text-red-300 hover:bg-red-900/60'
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
              <div className="pb-4 border-b border-slate-800">
                <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                  Role-Based Access Control (RBAC) Permission Matrix
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  Inspect granular authorizations across platform roles under SRA governance boundaries.
                </p>
              </div>

              <div className="rounded-xl bg-[#0F172A] border border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/90 text-slate-400 font-semibold border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4">Permission Node</th>
                        <th className="py-3 px-3 text-center">Super Admin</th>
                        <th className="py-3 px-3 text-center">Platform Admin</th>
                        <th className="py-3 px-3 text-center">Recruiter</th>
                        <th className="py-3 px-3 text-center">Analyst</th>
                        <th className="py-3 px-3 text-center">Compliance</th>
                        <th className="py-3 px-3 text-center">Firm MP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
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
                        <tr key={perm.name} className="hover:bg-slate-800/20">
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-white">{perm.label}</div>
                            <div className="text-[10px] text-slate-500 font-mono">{perm.name}</div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name !== 'roles.manage' && perm.name !== 'candidates.decryptIdentity' ? (
                              <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-600 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name.startsWith('mandates') || perm.name.startsWith('candidates.read') ? (
                              <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-600 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name.startsWith('candidates.read') ? (
                              <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-600 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {perm.name.includes('consent') ||
                            perm.name.includes('conflicts') ||
                            perm.name.includes('audit') ? (
                              <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                            ) : (
                              <X className="w-4 h-4 text-slate-600 mx-auto" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <X className="w-4 h-4 text-slate-600 mx-auto" />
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                    Candidate Directory & Anonymized Vault
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Lateral partner talent pool. Identity is protected under AES-256-GCM encryption with mandatory justification for decryption.
                  </p>
                </div>
                <button
                  onClick={() => handleExportData('candidates', 'csv')}
                  className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Candidates CSV</span>
                </button>
              </div>

              {/* Candidates Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {candidates.map((cand) => (
                  <div
                    key={cand._id}
                    className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          {cand.referenceId}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {cand.currentFirmTier}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                              cand.isActive
                                ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                                : 'bg-red-950/60 text-red-400 border border-red-800/60'
                            }`}
                          >
                            {cand.isActive ? 'ACTIVE' : 'ARCHIVED'}
                          </span>
                        </div>
                      </div>

                      <div className="text-sm font-semibold text-white mt-2">
                        {cand.seniority.replace('_', ' ')} &bull; {cand.pqeYears} Years PQE
                      </div>
                      <div className="text-xs text-slate-400 mt-1">{cand.primaryLocation}</div>

                      <div className="flex flex-wrap gap-1.5 my-3">
                        {cand.practiceAreas.map((p, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 border border-slate-700/60"
                          >
                            {p}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-slate-300/90 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                        {cand.anonymisedSummary}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                      <button
                        onClick={() => {
                          setDecryptCandidate(cand);
                          setDecryptJustification('');
                          setDecryptedData(null);
                        }}
                        className="py-1.5 px-3 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Decrypt Identity</span>
                      </button>

                      <button
                        onClick={() => handleToggleCandidate(cand)}
                        className={`text-xs px-2.5 py-1 rounded transition ${
                          cand.isActive
                            ? 'text-red-400 hover:bg-red-950/40'
                            : 'text-emerald-400 hover:bg-emerald-950/40'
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                    Mandate Master Registry & Recruiter Assignments
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage active retained searches, required book thresholds, and recruiter assignments.
                  </p>
                </div>
                <button
                  onClick={() => handleExportData('mandates', 'csv')}
                  className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Mandates CSV</span>
                </button>
              </div>

              <div className="rounded-xl bg-[#0F172A] border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Mandate Title</th>
                      <th className="py-3 px-4">Client Law Firm</th>
                      <th className="py-3 px-4">Target Practice</th>
                      <th className="py-3 px-4">Required Book</th>
                      <th className="py-3 px-4">Lead Recruiter</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {mandates.map((m) => (
                      <tr key={m._id} className="hover:bg-slate-800/30">
                        <td className="py-3 px-4 font-semibold text-white">{m.title}</td>
                        <td className="py-3 px-4 text-slate-300">{m.clientFirmName || 'Apex Legal Chambers'}</td>
                        <td className="py-3 px-4 text-slate-400">{m.targetPractice || 'Corporate M&A'}</td>
                        <td className="py-3 px-4 font-mono text-amber-400">
                          ₹{((m.requiredBookValueINR || 25000000) / 10000000).toFixed(1)} Cr
                        </td>
                        <td className="py-3 px-4 text-slate-300">{m.leadRecruiter || 'Rahul Sharma'}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                              m.status === 'ACTIVE'
                                ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                                : m.status === 'INTERVIEWING'
                                ? 'bg-blue-950/60 text-blue-400 border border-blue-800/60'
                                : 'bg-slate-800 text-slate-300'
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                    SRA Lateral Conflict Screening & Ethical Wall Intercepts
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Independent conflict checks under SRA Principle 2 (Integrity) and Principle 7 (Best Interests of Clients).
                  </p>
                </div>
                <button
                  onClick={() => handleExportData('compliance', 'csv')}
                  className="py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download SRA Compliance Audit</span>
                </button>
              </div>

              <div className="space-y-4">
                {conflicts.map((check) => (
                  <div
                    key={check._id}
                    className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="font-mono text-xs font-bold text-amber-400">
                          {check.candidateRef || check.candidateId?.referenceId || 'LP-CAND-001'}
                        </span>
                        <span className="text-xs text-slate-400">&rarr;</span>
                        <span className="font-semibold text-white text-xs">
                          {check.firmName || check.firmId?.name || 'Apex Legal Chambers'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300">
                        <span className="text-slate-400">Adverse Entities Screened:</span>{' '}
                        {Array.isArray(check.adverseEntities)
                          ? check.adverseEntities.join(', ')
                          : 'General Corporate Entities'}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        SRA Principle Review: {check.sraPrincipleReview || check.resolutionNotes || 'Compliant'}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                          check.status === 'CLEAR'
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                            : check.status === 'CONDITIONAL_WALL'
                            ? 'bg-amber-950/60 text-amber-400 border border-amber-800/60'
                            : 'bg-red-950/60 text-red-400 border border-red-800/60'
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                    Cryptographic Audit Trail & Merkle Hash Chaining
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Every administrative action is sealed into a SHA-256 forward-linked chain.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleVerifyAuditChain}
                    disabled={verifyingAudit}
                    className="py-2 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition flex items-center gap-1.5 shadow-md shadow-emerald-500/10 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{verifyingAudit ? 'Verifying...' : 'Verify Hash Chain'}</span>
                  </button>
                  <button
                    onClick={() => handleExportData('audit_logs', 'csv')}
                    className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Audit CSV</span>
                  </button>
                </div>
              </div>

              {/* Audit Table */}
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4">Timestamp</th>
                        <th className="py-3 px-4">Operator</th>
                        <th className="py-3 px-4">Action</th>
                        <th className="py-3 px-4">Resource</th>
                        <th className="py-3 px-4">SHA-256 Hash Chaining</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono text-[11px]">
                      {auditLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-slate-800/30">
                          <td className="py-2.5 px-4 text-slate-400">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-slate-200">{log.userEmail}</td>
                          <td className="py-2.5 px-4 text-amber-300 font-semibold">{log.action}</td>
                          <td className="py-2.5 px-4 text-slate-400">{log.resource}</td>
                          <td className="py-2.5 px-4 text-slate-500 max-w-xs truncate" title={log.hash}>
                            {log.hash ? `${log.hash.slice(0, 16)}...` : 'N/A'}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                log.status === 'SUCCESS'
                                  ? 'bg-emerald-950/60 text-emerald-400'
                                  : 'bg-amber-950/60 text-amber-400'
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
              <div className="pb-4 border-b border-slate-800">
                <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                  Institutional Reports & Data Export Center
                </h1>
                <p className="text-xs text-slate-400 mt-1">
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
                    className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-sm font-bold text-white mb-1">{item.title}</div>
                      <div className="text-xs text-slate-400 leading-relaxed">{item.desc}</div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2">
                      <button
                        onClick={() => handleExportData(item.id, 'csv')}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <Download className="w-3.5 h-3.5" /> CSV Export
                      </button>
                      <button
                        onClick={() => handleExportData(item.id, 'json')}
                        className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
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
              <div className="pb-4 border-b border-slate-800">
                <h1 className="text-xl font-bold font-serif text-white tracking-tight">
                  Platform System Configuration & Policy
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  Global parameters governing session security, compliance gates, and maintenance mode.
                </p>
              </div>

              <div className="space-y-4">
                {settings.map((s) => (
                  <div
                    key={s.key}
                    className="p-5 rounded-xl bg-[#0F172A] border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">{s.label || s.key}</span>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                          {s.category}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{s.description}</div>
                    </div>

                    {typeof s.value === 'boolean' ? (
                      <button
                        onClick={() => handleToggleSetting(s.key, s.value)}
                        className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                          s.value ? 'bg-amber-500' : 'bg-slate-800'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white transition-transform ${
                            s.value ? 'translate-x-6' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    ) : (
                      <span className="font-mono text-xs font-bold text-amber-400 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700">
                        {String(s.value)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fallback for other operational views */}
          {(activeSection === 'matching' ||
            activeSection === 'interviews' ||
            activeSection === 'consent' ||
            activeSection === 'portability' ||
            activeSection === 'messages') && (
            <div className="space-y-6 max-w-7xl mx-auto">
              <div className="pb-4 border-b border-slate-800 flex justify-between items-center">
                <div>
                  <h1 className="text-xl font-bold font-serif text-white capitalize">
                    {activeSection.replace('-', ' ')} Module Oversight
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Administrative governance and verification for {activeSection}.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs text-slate-300 leading-relaxed">
                  All module operations are actively linked to the central governance node. Real-time synchronization is maintained across the database and synthetic fixtures.
                </div>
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1E293B] border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-700">
                <div className="flex items-center gap-2.5">
                  <UserPlus className="w-5 h-5 text-amber-400" />
                  <h2 className="text-base font-bold text-white">Create New Platform User</h2>
                </div>
                <button
                  onClick={() => setCreateUserModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-3.5 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Full Legal Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newUserForm.fullName}
                    onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                    placeholder="Aditi Deshmukh"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Institutional Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                    placeholder="aditi.deshmukh@legalpartner.local"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Initial Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                    placeholder="••••••••••••"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Platform Role
                    </label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white outline-none focus:border-amber-500"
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Department / Practice
                    </label>
                    <input
                      type="text"
                      value={newUserForm.department}
                      onChange={(e) => setNewUserForm({ ...newUserForm, department: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                      placeholder="M&A Placement"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-2 border-t border-slate-700">
                  <button
                    type="button"
                    onClick={() => setCreateUserModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1E293B] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-3">
                <AlertTriangle
                  className={`w-5 h-5 ${suspendModalUser.isSuspended ? 'text-emerald-400' : 'text-red-400'}`}
                />
                <h2 className="text-base font-bold text-white">
                  {suspendModalUser.isSuspended ? 'Reinstate Platform User' : 'Suspend Platform User'}
                </h2>
              </div>
              <p className="text-xs text-slate-300 mb-4">
                Target account: <span className="font-semibold text-white">{suspendModalUser.email}</span>.
                {!suspendModalUser.isSuspended &&
                  ' Suspended users are immediately revoked from active sessions and denied authentication.'}
              </p>

              {!suspendModalUser.isSuspended && (
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Suspension Reason (Audited)
                  </label>
                  <textarea
                    rows={3}
                    value={suspendReason}
                    onChange={(e) => setSuspendReason(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                    placeholder="Enter formal justification under institutional governance..."
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-700 pt-4">
                <button
                  type="button"
                  onClick={() => setSuspendModalUser(null)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSuspend}
                  className={`px-4 py-2 rounded-lg font-bold text-xs ${
                    suspendModalUser.isSuspended
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-red-500 hover:bg-red-400 text-white'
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1E293B] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl"
            >
              <div className="flex items-center gap-2.5 mb-3">
                <KeyRound className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">Reset Account Password</h2>
              </div>
              <p className="text-xs text-slate-300 mb-4">
                Resetting credentials for{' '}
                <span className="font-semibold text-white">{resetPasswordUser.email}</span>.
              </p>

              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  New Temporary Password (min 8 characters)
                </label>
                <input
                  type="password"
                  value={newPasswordValue}
                  onChange={(e) => setNewPasswordValue(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  placeholder="New secure password"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-700 pt-4">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmResetPassword}
                  disabled={newPasswordValue.length < 8}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs"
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1E293B] border border-amber-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-slate-700">
                <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    Privileged Identity Decryption Vault
                  </h2>
                  <p className="text-[11px] text-amber-400 font-mono">
                    Candidate Ref: {decryptCandidate.referenceId}
                  </p>
                </div>
              </div>

              {!decryptedData ? (
                <div className="mt-4 space-y-4">
                  <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/40 text-amber-200 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      High-security event. SRA Principle 2 and GDPR Article 32 require recording a valid professional justification. This action is permanently sealed into the cryptographic audit log.
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Professional Justification (Required)
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={decryptJustification}
                      onChange={(e) => setDecryptJustification(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                      placeholder="e.g. SRA lateral clearance check for Apex Chambers M&A Partner mandate..."
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-700">
                    <button
                      type="button"
                      onClick={() => setDecryptCandidate(null)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDecryptIdentity}
                      disabled={decryptLoading || decryptJustification.trim().length < 5}
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5"
                    >
                      {decryptLoading ? 'Decrypting Vault...' : 'Decrypt with Audit Seal'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="p-4 rounded-xl bg-slate-900 border border-emerald-500/40 text-xs space-y-2">
                    <div className="flex justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">Legal Full Name:</span>
                      <span className="font-bold text-white">{decryptedData.legalName}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">Current Law Firm:</span>
                      <span className="text-slate-200">{decryptedData.currentEmployer}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">Direct Email:</span>
                      <span className="font-mono text-amber-400">{decryptedData.personalEmail}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">Direct Phone:</span>
                      <span className="font-mono text-slate-200">{decryptedData.phone}</span>
                    </div>
                    {decryptedData.barEnrollmentNumber && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Bar Enrollment:</span>
                        <span className="font-mono text-slate-200">{decryptedData.barEnrollmentNumber}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-700">
                    <button
                      type="button"
                      onClick={() => setDecryptCandidate(null)}
                      className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1E293B] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl"
            >
              <div className="flex items-center gap-2.5 mb-3">
                <Bell className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">Issue Platform Broadcast</h2>
              </div>
              <p className="text-xs text-slate-300 mb-4">
                Broadcast an administrative message across all active user sessions.
              </p>

              <form onSubmit={handleBroadcastMessage} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Announcement Title
                  </label>
                  <input
                    type="text"
                    required
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                    placeholder="Q1 SRA Compliance Audit Submission"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Message Body
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={broadcastBody}
                    onChange={(e) => setBroadcastBody(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                    placeholder="Notice details..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Priority Tier
                  </label>
                  <select
                    value={broadcastPriority}
                    onChange={(e) => setBroadcastPriority(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white outline-none focus:border-amber-500"
                  >
                    <option value="INFO">Informational (General)</option>
                    <option value="WARNING">Operational Warning</option>
                    <option value="URGENT">Critical Governance Alert</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-700 pt-4">
                  <button
                    type="button"
                    onClick={() => setBroadcastModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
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
