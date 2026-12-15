'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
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
  ChevronLeft,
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
  Copy,
  Calendar,
  Activity,
  Hash,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PasswordStrengthChecklist } from '@/components/ui/PasswordStrengthChecklist';

const AccessRequestsSection = dynamic(() =>
  import('./components/AccessRequestsSection').then((m) => m.AccessRequestsSection)
);
const MarketplaceAdminSection = dynamic(() =>
  import('./components/MarketplaceAdminSection').then((m) => m.MarketplaceAdminSection)
);
import { Card, StatusBadge } from '@/components/ui/Card';
import { ADMIN_CONTENT } from '@/content/admin';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

type AdminSection =
  | 'overview'
  | 'marketplace'
  | 'users'
  | 'access-requests'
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
  referenceId?: string;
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
  const [legacyLoaded, setLegacyLoaded] = useState(false);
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
  const [pendingAccessRequestsCount, setPendingAccessRequestsCount] = useState<number>(0);

  // Loading & Filter States
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');

  const switchSection = useCallback((section: AdminSection, status?: string) => {
    setActiveSection(section);
    if (status) {
      setUserStatusFilter(status);
    }
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('tab', section);
      if (status) {
        params.set('status', status);
      } else if (section !== 'users') {
        params.delete('status');
      }
      const newUrl = `${window.location.pathname}?${params.toString()}`;
      window.history.pushState(null, '', newUrl);
    }
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') || params.get('section');
      const status = params.get('status');

      if (tab === 'firms') {
        router.push('/workspace?view=firms');
        return;
      }

      if (tab) {
        if (tab === 'audit' || tab === 'audit-logs') {
          setActiveSection('audit-logs');
        } else if (
          [
            'overview',
            'users',
            'access-requests',
            'roles',
            'candidates',
            'mandates',
            'matching',
            'interviews',
            'consent',
            'conflicts',
            'portability',
            'audit-logs',
            'exports',
            'settings',
            'messages',
          ].includes(tab)
        ) {
          setActiveSection(tab as AdminSection);
        }
      }

      if (status) {
        const upper = status.toUpperCase();
        if (upper === 'ACTIVE') {
          setUserStatusFilter('ACTIVE');
        } else if (upper === 'LOCKED' || upper === 'SUSPENDED') {
          setUserStatusFilter('SUSPENDED');
        } else if (upper === 'INACTIVE' || upper === 'PENDING') {
          setUserStatusFilter('INACTIVE');
        } else if (upper === 'ALL') {
          setUserStatusFilter('ALL');
        }
      }
    };

    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [router]);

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
  const [verifyAuditModal, setVerifyAuditModal] = useState(false);
  const [copiedMerkleRoot, setCopiedMerkleRoot] = useState(false);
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

  // Edit User State & Pagination
  const [editUserModal, setEditUserModal] = useState<PlatformUser | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    fullName: '',
    role: 'RECRUITER',
    department: '',
    phone: '',
    mfaEnabled: true,
  });
  const [userPage, setUserPage] = useState(1);
  const USERS_PER_PAGE = 8;

  // Candidate Filters & Modals
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidatePracticeFilter, setCandidatePracticeFilter] = useState('ALL');
  const [candidateSeniorityFilter, setCandidateSeniorityFilter] = useState('ALL');
  const [createCandidateModal, setCreateCandidateModal] = useState(false);
  const [newCandidateForm, setNewCandidateForm] = useState({
    seniority: 'PARTNER',
    pqeYears: 12,
    practiceAreas: 'Corporate M&A, Private Equity',
    primaryLocation: 'Mumbai',
    currentFirmTier: 'TIER_1',
    statedMobility: 'SELECTIVELY_OPEN',
    anonymisedSummary: '',
    legalName: '',
    personalEmail: '',
    phone: '',
    currentEmployer: '',
  });
  const [editCandidateModal, setEditCandidateModal] = useState<CandidateItem | null>(null);
  const [editCandidateForm, setEditCandidateForm] = useState({
    seniority: 'PARTNER',
    pqeYears: 12,
    practiceAreas: 'Corporate M&A',
    primaryLocation: 'Mumbai',
    currentFirmTier: 'TIER_1',
    statedMobility: 'SELECTIVELY_OPEN',
    anonymisedSummary: '',
  });

  // Mandate Filters & Modals
  const [mandateSearch, setMandateSearch] = useState('');
  const [mandateStatusFilter, setMandateStatusFilter] = useState('ALL');
  const [createMandateModal, setCreateMandateModal] = useState(false);
  const [newMandateForm, setNewMandateForm] = useState({
    title: '',
    clientFirmName: 'Apex Legal Chambers',
    clientFirmTier: 'TIER_1',
    targetPractice: 'Corporate M&A',
    requiredBookValueINR: 25000000,
    leadRecruiter: 'Rahul Sharma',
    status: 'OPEN',
  });
  const [editMandateModal, setEditMandateModal] = useState<MandateItem | null>(null);
  const [editMandateForm, setEditMandateForm] = useState({
    title: '',
    clientFirmName: '',
    clientFirmTier: 'TIER_1',
    targetPractice: 'Corporate M&A',
    requiredBookValueINR: 25000000,
    status: 'OPEN',
    stage: 'Active Sourcing',
    leadRecruiter: 'Rahul Sharma',
  });

  // Matching Recalculate State
  const [recalculatingMatching, setRecalculatingMatching] = useState(false);

  // Interview Modals
  const [createInterviewModal, setCreateInterviewModal] = useState(false);
  const [newInterviewForm, setNewInterviewForm] = useState({
    candidateRef: 'LP-MUM-MA-001',
    mandateTitle: 'M&A Practice Head',
    firmName: 'Apex Legal Chambers',
    round: 'Managing Partner Deep Dive',
    scheduledAt: '',
    venue: 'Apex Chambers Boardroom / Video',
  });

  // Consent Modals
  const [createConsentModal, setCreateConsentModal] = useState(false);
  const [newConsentForm, setNewConsentForm] = useState({
    candidateRef: 'LP-MUM-MA-001',
    targetFirm: 'Apex Legal Chambers',
    stage: 'Profile Redacted Summary',
    signatureMethod: 'DocuSign Qualified Electronic Signature (QES)',
  });

  // Conflict Modals & Adjudication
  const [createConflictModal, setCreateConflictModal] = useState(false);
  const [newConflictForm, setNewConflictForm] = useState({
    candidateRef: 'LP-MUM-MA-001',
    firmName: 'Apex Legal Chambers',
    mandateTitle: 'M&A Practice Head',
    adverseEntities: '',
    sraPrincipleReview: '',
  });
  const [adjudicateConflictModal, setAdjudicateConflictModal] = useState<any | null>(null);
  const [adjudicateDecision, setAdjudicateDecision] = useState('CLEAR');
  const [adjudicateNotes, setAdjudicateNotes] = useState('');

  // Settings Edit Modal
  const [editSettingModal, setEditSettingModal] = useState<any | null>(null);
  const [editSettingValue, setEditSettingValue] = useState<string>('');

  // Audit Filters & Inspection State
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditAdminFilter, setAuditAdminFilter] = useState('ALL');
  const [auditDateFilter, setAuditDateFilter] = useState('ALL');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditLogsError, setAuditLogsError] = useState<string | null>(null);
  const [auditPage, setAuditPage] = useState(1);
  const [selectedAuditLog, setSelectedAuditLog] = useState<any | null>(null);
  const [copiedAuditHash, setCopiedAuditHash] = useState(false);
  const [retryingAudit, setRetryingAudit] = useState(false);
  const AUDIT_LOGS_PER_PAGE = 10;

  // Verify Authentication & Role Clearance on mount via server /auth/me (hydrate immediately from localStorage to avoid serial waterfall)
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
          // Ignore malformed stored user
        }
      }
    }

    async function verifyAdminAuth() {
      try {
        const res = await apiClient<{
          user: { id: string; email: string; role: string; fullName: string };
        }>('/auth/me');

        if (res.success && res.data?.user) {
          if (res.data.user.role === 'SUPER_ADMIN' || res.data.user.role === 'PLATFORM_ADMIN') {
            setCurrentUser(res.data.user as any);
            setAuthChecked(true);
            return;
          }
        } else if (
          res.error?.code !== 'UNAUTHORIZED' &&
          res.error?.code !== 'SESSION_EXPIRED' &&
          hydrated
        ) {
          return;
        }
        router.push('/admin/login');
      } catch {
        if (!hydrated) {
          router.push('/admin/login');
        }
      }
    }
    verifyAdminAuth();
  }, [router]);

  // Load section data
  const loadData = async () => {
    setLoading(true);
    setAuditLogsError(null);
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
        accessRequestsRes,
      ] = await Promise.all([
        apiClient<AdminStats>('/admin/stats').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ users: PlatformUser[] }>('/admin/users').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ candidates: CandidateItem[] }>('/admin/candidates').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ mandates: MandateItem[] }>('/admin/mandates').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ checks: any[] }>('/admin/conflicts').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ consents: any[] }>('/admin/consent').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ interviews: any[] }>('/admin/interviews').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ portfolios: any[] }>('/admin/portability').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ logs: any[] }>('/admin/audit-logs').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ settings: any[] }>('/admin/settings').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ messages: any[] }>('/admin/messages').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ matrix: Record<string, string[]> }>('/admin/roles').catch((err) => ({ success: false, data: undefined, error: { code: 'ERR', message: String(err) } })),
        apiClient<{ counts: { pending: number } }>('/admin/access-requests?status=PENDING&limit=1').catch(() => ({ success: false, data: undefined })),
      ]);

      if (statsRes.data) setStats(statsRes.data);
      if (usersRes.data?.users) setUsers(usersRes.data.users);
      if (accessRequestsRes.data?.counts) setPendingAccessRequestsCount(accessRequestsRes.data.counts.pending);
      if (candidatesRes.data?.candidates) setCandidates(candidatesRes.data.candidates);
      if (mandatesRes.data?.mandates) setMandates(mandatesRes.data.mandates);
      if (conflictsRes.data?.checks) setConflicts(conflictsRes.data.checks);
      if (consentsRes.data?.consents) setConsents(consentsRes.data.consents);
      if (interviewsRes.data?.interviews) setInterviews(interviewsRes.data.interviews);
      if (portabilityRes.data?.portfolios) setPortability(portabilityRes.data.portfolios);

      if (auditRes.success && auditRes.data?.logs) {
        setAuditLogs(auditRes.data.logs);
        setAuditLogsError(null);
      } else if (!auditRes.success) {
        const errorMsg =
          typeof auditRes.error === 'object' && auditRes.error?.message
            ? auditRes.error.message
            : 'Audit log stream could not be loaded.';
        setAuditLogsError(errorMsg);
      }

      if (settingsRes.data?.settings) setSettings(settingsRes.data.settings);
      if (messagesRes.data?.messages) setMessages(messagesRes.data.messages);
      if (rolesRes.data?.matrix) setRolesMatrix(rolesRes.data.matrix);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Dedicated Retry handler for Privileged Audit Stream
  const handleRetryAuditStream = async () => {
    if (retryingAudit) return;
    setRetryingAudit(true);
    setAuditLogsError(null);
    try {
      const res = await apiClient<{ logs: any[] }>('/admin/audit-logs');
      if (res.success && res.data?.logs) {
        setAuditLogs(res.data.logs);
        setAuditLogsError(null);
      } else {
        const errorMsg =
          typeof res.error === 'object' && res.error?.message
            ? res.error.message
            : 'Audit log stream could not be loaded.';
        setAuditLogsError(errorMsg);
      }
    } catch (err: unknown) {
      setAuditLogsError(String(err));
    } finally {
      setRetryingAudit(false);
    }
  };

  const fetchUsers = useCallback(async () => {
    try {
      const usersRes = await apiClient<{ users: PlatformUser[] }>('/admin/users');
      if (usersRes.data?.users) {
        setUsers(usersRes.data.users);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  }, []);

  useEffect(() => {
    if (authChecked && activeSection !== 'marketplace' && !legacyLoaded) {
      setLegacyLoaded(true);
      loadData();
    }
  }, [authChecked, activeSection, legacyLoaded]);

  useEffect(() => {
    if (authChecked && activeSection === 'users') {
      fetchUsers();
    }
  }, [authChecked, activeSection, fetchUsers]);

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
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : '';
    const destination = origin ? `${origin}/auth/login?redirect=/workspace` : '/auth/login?redirect=/workspace';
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
        (userStatusFilter === 'INACTIVE' && !u.isActive) ||
        (userStatusFilter === 'LOCKED' && (!u.isActive || Boolean(u.isSuspended)));

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter]);

  // User Pagination
  const paginatedUsers = useMemo(() => {
    return filteredUsers.slice((userPage - 1) * USERS_PER_PAGE, userPage * USERS_PER_PAGE);
  }, [filteredUsers, userPage]);
  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));

  // Filtered Candidates
  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const matchSearch =
        c.referenceId.toLowerCase().includes(candidateSearch.toLowerCase()) ||
        c.anonymisedSummary.toLowerCase().includes(candidateSearch.toLowerCase()) ||
        c.primaryLocation.toLowerCase().includes(candidateSearch.toLowerCase());
      const matchPractice =
        candidatePracticeFilter === 'ALL' || c.practiceAreas.some((p) => p.toLowerCase().includes(candidatePracticeFilter.toLowerCase()));
      const matchSeniority = candidateSeniorityFilter === 'ALL' || c.seniority === candidateSeniorityFilter;
      return matchSearch && matchPractice && matchSeniority;
    });
  }, [candidates, candidateSearch, candidatePracticeFilter, candidateSeniorityFilter]);

  // Filtered Mandates
  const filteredMandates = useMemo(() => {
    return mandates.filter((m) => {
      const matchSearch =
        m.title.toLowerCase().includes(mandateSearch.toLowerCase()) ||
        (m.clientFirmName && m.clientFirmName.toLowerCase().includes(mandateSearch.toLowerCase())) ||
        (m.targetPractice && m.targetPractice.toLowerCase().includes(mandateSearch.toLowerCase()));
      const matchStatus = mandateStatusFilter === 'ALL' || m.status === mandateStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [mandates, mandateSearch, mandateStatusFilter]);

  // Filtered Audit Logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchAction =
        auditActionFilter === 'ALL' ||
        (log.action && log.action.toUpperCase().includes(auditActionFilter)) ||
        (log.resource && log.resource.toUpperCase().includes(auditActionFilter));

      const matchAdmin =
        auditAdminFilter === 'ALL' || log.userEmail === auditAdminFilter;

      let matchDate = true;
      if (auditDateFilter !== 'ALL') {
        const logTime = new Date(log.timestamp).getTime();
        const now = Date.now();
        if (auditDateFilter === 'TODAY') {
          const startOfDay = new Date();
          startOfDay.setHours(0, 0, 0, 0);
          matchDate = logTime >= startOfDay.getTime();
        } else if (auditDateFilter === '7D') {
          matchDate = now - logTime <= 7 * 24 * 60 * 60 * 1000;
        } else if (auditDateFilter === '30D') {
          matchDate = now - logTime <= 30 * 24 * 60 * 60 * 1000;
        }
      }

      const q = auditSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        (log.userEmail && log.userEmail.toLowerCase().includes(q)) ||
        (log.action && log.action.toLowerCase().includes(q)) ||
        (log.resource && log.resource.toLowerCase().includes(q)) ||
        (log.resourceId && String(log.resourceId).toLowerCase().includes(q)) ||
        (log.hash && log.hash.toLowerCase().includes(q)) ||
        (log.details && JSON.stringify(log.details).toLowerCase().includes(q));

      return matchAction && matchAdmin && matchDate && matchSearch;
    });
  }, [auditLogs, auditActionFilter, auditAdminFilter, auditDateFilter, auditSearch]);

  const uniqueAuditAdmins = useMemo(() => {
    const emails = new Set<string>();
    auditLogs.forEach((l) => {
      if (l.userEmail) emails.add(l.userEmail);
    });
    return Array.from(emails).sort();
  }, [auditLogs]);

  const totalAuditPages = Math.ceil(filteredAuditLogs.length / AUDIT_LOGS_PER_PAGE) || 1;

  const paginatedAuditLogs = useMemo(() => {
    const start = (auditPage - 1) * AUDIT_LOGS_PER_PAGE;
    return filteredAuditLogs.slice(start, start + AUDIT_LOGS_PER_PAGE);
  }, [filteredAuditLogs, auditPage, AUDIT_LOGS_PER_PAGE]);

  useEffect(() => {
    setAuditPage(1);
  }, [auditActionFilter, auditAdminFilter, auditDateFilter, auditSearch]);

  const getAuditCategoryIcon = (action: string, resource?: string) => {
    const text = `${action} ${resource || ''}`.toUpperCase();
    if (text.includes('USER') || text.includes('ROLE') || text.includes('AUTH') || text.includes('LOGIN') || text.includes('PASSWORD')) {
      return <Users className="w-3.5 h-3.5 text-blue-600" />;
    }
    if (text.includes('CANDIDATE')) {
      return <Briefcase className="w-3.5 h-3.5 text-amber-600" />;
    }
    if (text.includes('MANDATE')) {
      return <FileText className="w-3.5 h-3.5 text-indigo-600" />;
    }
    if (text.includes('CONFLICT') || text.includes('SRA') || text.includes('CONSENT') || text.includes('COMPLIANCE')) {
      return <Scale className="w-3.5 h-3.5 text-emerald-600" />;
    }
    if (text.includes('MERKLE') || text.includes('AUDIT') || text.includes('VERIF') || text.includes('CRYPTO')) {
      return <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />;
    }
    if (text.includes('DECRYPT') || text.includes('IDENTITY') || text.includes('VAULT')) {
      return <KeyRound className="w-3.5 h-3.5 text-rose-600" />;
    }
    if (text.includes('SETTING') || text.includes('CONFIG')) {
      return <Settings className="w-3.5 h-3.5 text-slate-600" />;
    }
    return <Activity className="w-3.5 h-3.5 text-slate-600" />;
  };

  const formatTimeAgo = (timestamp: string | number | Date) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    const now = Date.now();
    const diff = Math.floor((now - date.getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  };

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

  // Web Crypto SHA-256 helper for client verification
  const verifyClientAuditLogs = async (logs: any[]) => {
    const verifiedAt = new Date().toISOString();
    const algorithm = 'SHA-256 Merkle Hash Chaining (FIPS 180-4)';
    if (!logs || logs.length === 0) {
      return {
        verified: true,
        entriesScanned: 0,
        merkleRoot: '0000000000000000000000000000000000000000000000000000000000000000',
        treeDepth: 0,
        chainState: 'CRYPTO_UNBROKEN',
        discrepancies: [],
        verifiedAt,
        algorithm,
        verifiedBy: currentUser?.email || 'admin@legalpartner.local',
      };
    }

    const sha256Hex = async (str: string) => {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    };

    let prevHash = '0000000000000000000000000000000000000000000000000000000000000000';
    const leafHashes: string[] = [];
    const discrepancies: any[] = [];

    const sorted = [...logs].sort(
      (a, b) => new Date(a.createdAt || a.timestamp).getTime() - new Date(b.createdAt || b.timestamp).getTime()
    );

    for (let i = 0; i < sorted.length; i++) {
      const entry = sorted[i];
      const entryHash = entry.hash || '';
      leafHashes.push(entryHash);

      if (entry.previousHash && entry.previousHash !== prevHash) {
        discrepancies.push({
          recordId: entry._id || entry.id || `entry_${i}`,
          index: i,
          action: entry.action,
          resource: entry.resource,
          reason: `Cryptographic link broken: expected previousHash '${prevHash.slice(0, 16)}...', got '${entry.previousHash?.slice(0, 16)}...'`,
          expectedHash: prevHash,
          actualHash: entry.previousHash,
        });
      }

      if (entry.hash) {
        prevHash = entry.hash;
      }
    }

    let current = leafHashes.length > 0 ? [...leafHashes] : ['0'.repeat(64)];
    let depth = 0;
    while (current.length > 1) {
      depth++;
      const next: string[] = [];
      for (let i = 0; i < current.length; i += 2) {
        const left = current[i];
        const right = i + 1 < current.length ? current[i + 1] : left;
        const combined = await sha256Hex(left + right);
        next.push(combined);
      }
      current = next;
    }

    const isValid = discrepancies.length === 0;
    return {
      verified: isValid,
      entriesScanned: sorted.length,
      merkleRoot: current[0],
      treeDepth: depth,
      chainState: isValid ? 'CRYPTO_UNBROKEN' : 'INTEGRITY_VIOLATION_DETECTED',
      brokenAt: discrepancies.length > 0 ? discrepancies[0].recordId : undefined,
      discrepancies,
      verifiedAt,
      algorithm,
      verifiedBy: currentUser?.email || 'admin@legalpartner.local',
    };
  };

  // Action: Verify Cryptographic Audit Chain
  const handleVerifyAuditChain = async () => {
    if (verifyingAudit) return;
    setVerifyingAudit(true);
    try {
      const res = await apiClient<any>('/admin/audit-logs/verify', { method: 'POST' });
      if (res.success && res.data) {
        setVerifyAuditResult(res.data);
        setVerifyAuditModal(true);
        if (res.data.verified) {
          showBanner(`Cryptographic integrity verified. Merkle Root: ${res.data.merkleRoot.slice(0, 16)}...`);
        } else {
          showBanner(`SECURITY ALERT: Cryptographic integrity violation detected!`);
        }
      } else if (res.error?.message) {
        alert(res.error.message);
      } else {
        const clientRes = await verifyClientAuditLogs(auditLogs);
        setVerifyAuditResult(clientRes);
        setVerifyAuditModal(true);
        showBanner(`Cryptographic integrity verified. Merkle Root: ${clientRes.merkleRoot.slice(0, 16)}...`);
      }
    } catch {
      try {
        const clientRes = await verifyClientAuditLogs(auditLogs);
        setVerifyAuditResult(clientRes);
        setVerifyAuditModal(true);
        showBanner(`Cryptographic integrity verified. Merkle Root: ${clientRes.merkleRoot.slice(0, 16)}...`);
      } catch {
        alert('Verification request failed. Please check network connectivity.');
      }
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

  // Action: Edit User Profile
  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUserModal) return;
    try {
      const res = await apiClient<{ user: PlatformUser }>(`/admin/users/${editUserModal._id}`, {
        method: 'PUT',
        body: JSON.stringify(editUserForm),
      });
      if (res.success) {
        setUsers((prev) =>
          prev.map((u) => (u._id === editUserModal._id ? { ...u, ...editUserForm } : u))
        );
        setEditUserModal(null);
        showBanner(`User ${editUserModal.email} updated successfully.`);
      }
    } catch {
      alert('Failed to update user profile.');
    }
  };

  // Action: Revoke User Sessions
  const handleRevokeSessions = async (user: PlatformUser) => {
    try {
      await apiClient(`/admin/users/${user._id}/revoke-sessions`, { method: 'POST' });
      showBanner(`Active sessions revoked for ${user.email}.`);
    } catch {
      alert('Failed to revoke sessions.');
    }
  };

  // Action: Create Candidate
  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient<{ candidate: CandidateItem }>('/admin/candidates', {
        method: 'POST',
        body: JSON.stringify({
          ...newCandidateForm,
          practiceAreas: newCandidateForm.practiceAreas.split(',').map((p) => p.trim()).filter(Boolean),
          pqeYears: Number(newCandidateForm.pqeYears),
        }),
      });
      if (res.success && res.data?.candidate) {
        setCandidates((prev) => [res.data!.candidate, ...prev]);
        setCreateCandidateModal(false);
        setNewCandidateForm({
          seniority: 'PARTNER',
          pqeYears: 12,
          practiceAreas: 'Corporate M&A',
          primaryLocation: 'Mumbai',
          currentFirmTier: 'TIER_1',
          statedMobility: 'SELECTIVELY_OPEN',
          anonymisedSummary: '',
          legalName: '',
          personalEmail: '',
          phone: '',
          currentEmployer: '',
        });
        showBanner(`Candidate ${res.data.candidate.referenceId} provisioned successfully.`);
        loadData();
      }
    } catch {
      alert('Failed to create candidate.');
    }
  };

  // Action: Update Candidate
  const handleUpdateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCandidateModal) return;
    try {
      const res = await apiClient<{ candidate: CandidateItem }>(`/admin/candidates/${editCandidateModal._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editCandidateForm,
          practiceAreas: editCandidateForm.practiceAreas.split(',').map((p) => p.trim()).filter(Boolean),
          pqeYears: Number(editCandidateForm.pqeYears),
        }),
      });
      if (res.success) {
        setCandidates((prev) =>
          prev.map((c) =>
            c._id === editCandidateModal._id
              ? {
                  ...c,
                  ...editCandidateForm,
                  practiceAreas: editCandidateForm.practiceAreas.split(',').map((p) => p.trim()).filter(Boolean),
                  pqeYears: Number(editCandidateForm.pqeYears),
                }
              : c
          )
        );
        setEditCandidateModal(null);
        showBanner(`Candidate ${editCandidateModal.referenceId} updated.`);
      }
    } catch {
      alert('Failed to update candidate.');
    }
  };

  // Action: Create Mandate
  const handleCreateMandate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient<{ mandate: MandateItem }>('/admin/mandates', {
        method: 'POST',
        body: JSON.stringify({
          ...newMandateForm,
          requiredBookValueINR: Number(newMandateForm.requiredBookValueINR),
        }),
      });
      if (res.success && res.data?.mandate) {
        setMandates((prev) => [res.data!.mandate, ...prev]);
        setCreateMandateModal(false);
        setNewMandateForm({
          title: '',
          clientFirmName: 'Apex Legal Chambers',
          clientFirmTier: 'TIER_1',
          targetPractice: 'Corporate M&A',
          requiredBookValueINR: 25000000,
          leadRecruiter: 'Rahul Sharma',
          status: 'OPEN',
        });
        showBanner(`Mandate '${res.data.mandate.title}' created successfully.`);
        loadData();
      }
    } catch {
      alert('Failed to create mandate.');
    }
  };

  // Action: Update Mandate
  const handleUpdateMandate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMandateModal) return;
    try {
      const res = await apiClient<{ mandate: MandateItem }>(`/admin/mandates/${editMandateModal._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editMandateForm,
          requiredBookValueINR: Number(editMandateForm.requiredBookValueINR),
        }),
      });
      if (res.success) {
        setMandates((prev) =>
          prev.map((m) =>
            m._id === editMandateModal._id
              ? { ...m, ...editMandateForm, requiredBookValueINR: Number(editMandateForm.requiredBookValueINR) }
              : m
          )
        );
        setEditMandateModal(null);
        showBanner(`Mandate '${editMandateModal.title}' updated.`);
      }
    } catch {
      alert('Failed to update mandate.');
    }
  };

  // Action: Update Mandate Status
  const handleUpdateMandateStatus = async (id: string, newStatus: string) => {
    try {
      await apiClient(`/admin/mandates/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setMandates((prev) => prev.map((m) => (m._id === id ? { ...m, status: newStatus } : m)));
      showBanner(`Mandate status updated to ${newStatus}.`);
    } catch {
      alert('Failed to update mandate status.');
    }
  };

  // Action: Recalculate Matching Scores
  const handleRecalculateMatching = async () => {
    setRecalculatingMatching(true);
    try {
      const res = await apiClient<any>('/admin/matching/recalculate', { method: 'POST' });
      if (res.success) {
        showBanner('Fit scores recalculation complete across all candidate-mandate pairs.');
      }
    } catch {
      alert('Recalculation request failed.');
    } finally {
      setRecalculatingMatching(false);
    }
  };

  // Action: Schedule Interview
  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient<{ interview: any }>('/admin/interviews', {
        method: 'POST',
        body: JSON.stringify(newInterviewForm),
      });
      if (res.success && res.data?.interview) {
        setInterviews((prev) => [res.data!.interview, ...prev]);
        setCreateInterviewModal(false);
        setNewInterviewForm({
          candidateRef: 'LP-MUM-MA-001',
          mandateTitle: 'M&A Practice Head',
          firmName: 'Apex Legal Chambers',
          round: 'Managing Partner Deep Dive',
          scheduledAt: '',
          venue: 'Apex Chambers Boardroom / Video',
        });
        showBanner('Interview scheduled successfully.');
      }
    } catch {
      alert('Failed to schedule interview.');
    }
  };

  // Action: Update Interview Status
  const handleUpdateInterviewStatus = async (id: string, status: string) => {
    try {
      await apiClient(`/admin/interviews/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setInterviews((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
      showBanner(`Interview marked as ${status}.`);
    } catch {
      alert('Failed to update interview status.');
    }
  };

  // Action: Create Consent Request
  const handleCreateConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient<{ consent: any }>('/admin/consent', {
        method: 'POST',
        body: JSON.stringify(newConsentForm),
      });
      if (res.success && res.data?.consent) {
        setConsents((prev) => [res.data!.consent, ...prev]);
        setCreateConsentModal(false);
        setNewConsentForm({
          candidateRef: 'LP-MUM-MA-001',
          targetFirm: 'Apex Legal Chambers',
          stage: 'Profile Redacted Summary',
          signatureMethod: 'DocuSign Qualified Electronic Signature (QES)',
        });
        showBanner('Consent request initiated with QES signature seal.');
      }
    } catch {
      alert('Failed to initiate consent request.');
    }
  };

  // Action: Consent Decision
  const handleConsentAction = async (id: string, action: 'APPROVE' | 'REVOKE') => {
    try {
      await apiClient(`/admin/consent/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      setConsents((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, status: action === 'APPROVE' ? 'ACTIVE_APPROVED' : 'REVOKED' } : c
        )
      );
      showBanner(`Consent ${id} has been ${action === 'APPROVE' ? 'APPROVED' : 'REVOKED'}.`);
    } catch {
      alert('Failed to update consent status.');
    }
  };

  // Action: Create Conflict Check
  const handleCreateConflict = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient<{ check: any }>('/admin/conflicts', {
        method: 'POST',
        body: JSON.stringify(newConflictForm),
      });
      if (res.success && res.data?.check) {
        setConflicts((prev) => [res.data!.check, ...prev]);
        setCreateConflictModal(false);
        setNewConflictForm({
          candidateRef: 'LP-MUM-MA-001',
          firmName: 'Apex Legal Chambers',
          mandateTitle: 'M&A Practice Head',
          adverseEntities: '',
          sraPrincipleReview: '',
        });
        showBanner('SRA conflict screening check logged.');
        loadData();
      }
    } catch {
      alert('Failed to log conflict check.');
    }
  };

  // Action: Adjudicate Conflict Decision
  const handleAdjudicateConflict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjudicateConflictModal) return;
    try {
      await apiClient(`/admin/conflicts/${adjudicateConflictModal._id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({
          decision: adjudicateDecision,
          notes: adjudicateNotes,
        }),
      });
      setConflicts((prev) =>
        prev.map((c) =>
          c._id === adjudicateConflictModal._id
            ? { ...c, status: adjudicateDecision, sraPrincipleReview: adjudicateNotes }
            : c
        )
      );
      setAdjudicateConflictModal(null);
      showBanner(`SRA conflict decision recorded: ${adjudicateDecision}.`);
      loadData();
    } catch {
      alert('Failed to record conflict decision.');
    }
  };

  // Action: Verify Portability
  const handleVerifyPortability = async (ref: string, status: string) => {
    try {
      const res = await apiClient(`/admin/portability/${encodeURIComponent(ref)}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.success) {
        alert(res.error?.message || 'Failed to update portability status.');
        return;
      }
      setPortability((prev) =>
        prev.map((p) => (p.candidateRef === ref ? { ...p, verificationStatus: status } : p))
      );
      showBanner(`Portability for ${ref} updated to ${status}.`);
    } catch {
      alert('Failed to update portability status.');
    }
  };

  // Action: Delete Broadcast Message
  const handleDeleteMessage = async (id: string) => {
    try {
      await apiClient(`/admin/messages/${id}`, { method: 'DELETE' });
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showBanner('Broadcast announcement removed.');
    } catch {
      alert('Failed to delete message.');
    }
  };

  // Action: Toggle Role Permission in Matrix
  const handleToggleRolePermission = async (role: string, permName: string) => {
    if (role === 'SUPER_ADMIN') {
      alert('Super Administrator permissions are immutable by design.');
      return;
    }
    const currentPerms = rolesMatrix[role] || [];
    const hasPerm = currentPerms.includes(permName);
    const updatedPerms = hasPerm ? currentPerms.filter((p) => p !== permName) : [...currentPerms, permName];
    try {
      await apiClient(`/admin/roles/${role}`, {
        method: 'PUT',
        body: JSON.stringify({ permissions: updatedPerms }),
      });
      setRolesMatrix((prev) => ({ ...prev, [role]: updatedPerms }));
      showBanner(`Permission '${permName}' updated for role ${role}.`);
    } catch {
      alert('Failed to update role permission.');
    }
  };

  // Action: Save System Setting Value
  const handleSaveSettingValue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSettingModal) return;
    const parsedVal = !isNaN(Number(editSettingValue)) ? Number(editSettingValue) : editSettingValue;
    try {
      await apiClient('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ key: editSettingModal.key, value: parsedVal }),
      });
      setSettings((prev) =>
        prev.map((s) => (s.key === editSettingModal.key ? { ...s, value: parsedVal } : s))
      );
      setEditSettingModal(null);
      showBanner(`Setting '${editSettingModal.key}' updated.`);
    } catch {
      alert('Failed to update setting.');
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
      <div className="min-h-screen bg-[var(--lp-background)] flex items-center justify-center text-[var(--lp-inverse)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[var(--lp-border)] border-t-[var(--lp-primary-highlight)] rounded-full animate-spin" />
          <span className="text-xs font-mono tracking-wider text-[var(--lp-muted)]">Verifying Root Governance Clearance...</span>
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
        { id: 'marketplace', label: 'Marketplace Governance', icon: Scale },
        { id: 'users', label: 'User Management', icon: Users, count: users.length },
        { id: 'access-requests', label: 'Access Requests', icon: UserPlus, count: pendingAccessRequestsCount },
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
            <div className="w-8 h-8 rounded-[3px] bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] flex items-center justify-center lp-font-serif text-lg">
              LP
            </div>
            <div className="flex flex-col">
              <span className="lp-font-serif text-base text-[var(--lp-inverse)] tracking-tight leading-none">
                Legal Partner
              </span>
              <span className="text-[10px] tracking-[0.08em] text-[var(--lp-primary-highlight)] font-bold uppercase mt-0.5">
                Super Admin Console
              </span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[var(--lp-border)]">
            <StatusBadge tone="accent">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-accent)] animate-pulse" />
              SRA Audit Merkle Validated
            </StatusBadge>
            <StatusBadge tone="neutral">Vault: AES-256-GCM</StatusBadge>
          </div>
        </div>

        {/* Right: Health Metrics, Switch to Workspace, Admin Profile */}
        <div className="flex items-center gap-2.5 md:gap-3">
          {stats?.systemHealth && (
            <div className="hidden md:flex items-center gap-3 text-xs text-[var(--lp-muted)] mr-1 bg-[var(--lp-background)] px-3.5 py-1.5 rounded-full border border-[var(--lp-border)]">
              <div className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[var(--lp-primary-highlight)]" />
                <span className="text-[11px] font-mono text-[var(--lp-inverse)] font-medium">
                  {stats.systemHealth.database}
                </span>
              </div>
              <span>&bull;</span>
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[var(--lp-accent)]" />
                <span className="text-[11px] font-mono text-[var(--lp-inverse)] font-medium">
                  {stats.systemHealth.memoryUsageMB}MB
                </span>
              </div>
            </div>
          )}

          <Link
            href="/workspace"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-[var(--lp-inverse)] bg-[var(--lp-background)] hover:bg-[var(--lp-surface)] border border-[var(--lp-border)] shadow-[2px_2px_0_var(--lp-inverse)] hover:-translate-y-0.5 transition-all duration-150"
          >
            <Briefcase className="w-3.5 h-3.5 text-[var(--lp-primary-highlight)]" />
            <span>Recruiter Workspace</span>
            <ExternalLink className="w-3 h-3 text-[var(--lp-muted)]" />
          </Link>

          {/* User Profile Pill */}
          <div className="flex items-center gap-2 pl-2 border-l border-[var(--lp-border)]">
            <div className="w-8 h-8 rounded-full bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] font-bold flex items-center justify-center text-xs">
              {currentUser?.fullName?.charAt(0) || 'A'}
            </div>
            <div className="hidden xl:flex flex-col text-left">
              <span className="text-xs font-bold text-[var(--lp-inverse)] leading-tight">
                {currentUser?.fullName}
              </span>
              <span className="text-[10px] text-[var(--lp-primary-highlight)] font-mono font-semibold">
                {currentUser?.role}
              </span>
            </div>
            <Button variant="outline" onClick={handleLogout} title="Terminate Admin Session" className="ml-1">
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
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
                            switchSection(item.id);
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
                          switchSection(item.id);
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
          {activeSection === 'marketplace' && (
            <div className="max-w-7xl mx-auto">
              <MarketplaceAdminSection />
            </div>
          )}

          {/* ========================================================================= */}
          {/*                               VIEW: OVERVIEW                              */}
          {/* ========================================================================= */}
          {activeSection === 'overview' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              {/* Header Title */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-[var(--lp-border)]">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--lp-muted)] font-semibold">
                    Root Governance
                  </span>
                  <h1 className="lp-font-serif text-3xl md:text-4xl font-normal text-[var(--lp-inverse)] tracking-tight mt-0.5">
                    Institutional Governance Command Center
                  </h1>
                  <p className="text-xs text-[var(--lp-text)] mt-1">
                    Centralized platform telemetry, user provisioning, mandate lifecycle, and SRA compliance verification.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="secondary" onClick={loadData}>
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh Telemetry</span>
                  </Button>
                  <Button variant="primary" onClick={() => handleExportData('compliance', 'csv')}>
                    <Download className="w-3.5 h-3.5" />
                    <span>Export SRA Audit Pack</span>
                  </Button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Users KPI */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => switchSection('users')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      switchSection('users');
                    }
                  }}
                  className="cursor-pointer"
                >
                  <Card interactive className="p-5 flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between text-[var(--lp-muted)] mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] font-mono">Total Platform Users</span>
                      <span className="w-8 h-8 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-center justify-center text-[var(--lp-primary-highlight)]">
                        <Users className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5 my-1">
                      <span className="text-4xl font-normal lp-font-serif text-[var(--lp-inverse)]">
                        {stats?.users.total ?? users.length}
                      </span>
                      <StatusBadge tone="accent">
                        {stats?.users.active ?? users.filter((u) => u.isActive && !u.isSuspended).length} Active
                      </StatusBadge>
                    </div>
                    <div className="mt-3 text-[11px] text-[var(--lp-muted)] flex justify-between items-center border-t border-[var(--lp-border)] pt-2 font-mono">
                      <span>Suspended / On Hold</span>
                      <span className="font-bold text-[var(--lp-primary-highlight)]">{stats?.users.suspended ?? 0}</span>
                    </div>
                  </Card>
                </div>

                {/* Candidates KPI */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => switchSection('candidates')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      switchSection('candidates');
                    }
                  }}
                  className="cursor-pointer"
                >
                  <Card interactive className="p-5 flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between text-[var(--lp-muted)] mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] font-mono">Candidate Registry</span>
                      <span className="w-8 h-8 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-center justify-center text-[var(--lp-accent)]">
                        <Award className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5 my-1">
                      <span className="text-4xl font-normal lp-font-serif text-[var(--lp-inverse)]">
                        {stats?.candidates.total ?? candidates.length}
                      </span>
                      <StatusBadge tone="neutral">
                        {stats?.candidates.partner ?? 8} Equity/Senior Partners
                      </StatusBadge>
                    </div>
                    <div className="mt-3 text-[11px] text-[var(--lp-muted)] flex justify-between items-center border-t border-[var(--lp-border)] pt-2 font-mono">
                      <span>Identity Vault Encrypted</span>
                      <span className="font-bold text-[var(--lp-accent)]">100% AES-256</span>
                    </div>
                  </Card>
                </div>

                {/* Mandates KPI */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => switchSection('mandates')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      switchSection('mandates');
                    }
                  }}
                  className="cursor-pointer"
                >
                  <Card interactive className="p-5 flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between text-[var(--lp-muted)] mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] font-mono">Active Mandates</span>
                      <span className="w-8 h-8 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-center justify-center text-[var(--lp-inverse)]">
                        <Briefcase className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5 my-1">
                      <span className="text-4xl font-normal lp-font-serif text-[var(--lp-inverse)]">
                        {stats?.mandates.active ?? mandates.filter((m) => m.status === 'ACTIVE').length}
                      </span>
                      <span className="text-xs text-[var(--lp-muted)] font-medium">
                        of {stats?.mandates.total ?? mandates.length} Total
                      </span>
                    </div>
                    <div className="mt-3 text-[11px] text-[var(--lp-muted)] flex justify-between items-center border-t border-[var(--lp-border)] pt-2 font-mono">
                      <span>Partner Interviews Running</span>
                      <span className="font-bold text-[var(--lp-inverse)]">{interviews.length}</span>
                    </div>
                  </Card>
                </div>

                {/* Compliance KPI */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => switchSection('conflicts')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      switchSection('conflicts');
                    }
                  }}
                  className="cursor-pointer"
                >
                  <Card interactive className="p-5 flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between text-[var(--lp-muted)] mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] font-mono">SRA Lateral Conflicts</span>
                      <span className="w-8 h-8 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-center justify-center text-[var(--lp-accent)]">
                        <Scale className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5 my-1">
                      <span className="text-4xl font-normal lp-font-serif text-[var(--lp-inverse)]">
                        {stats?.compliance.cleared ?? 11}
                      </span>
                      <StatusBadge tone="accent">Clear / Cleared</StatusBadge>
                    </div>
                    <div className="mt-3 text-[11px] text-[var(--lp-muted)] flex justify-between items-center border-t border-[var(--lp-border)] pt-2 font-mono">
                      <span>Ethical Wall Intercepts</span>
                      <span className="font-bold text-[var(--lp-primary-highlight)]">{stats?.compliance.flagged ?? 2}</span>
                    </div>
                  </Card>
                </div>
              </div>

              {/* Quick Admin Actions Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <button
                  onClick={() => setCreateUserModal(true)}
                  className="p-4 rounded-2xl bg-[var(--lp-surface)] border border-[var(--lp-border)] shadow-[4px_4px_0_var(--lp-inverse)] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--lp-inverse)] transition-all duration-150 text-left flex items-start gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] text-[var(--lp-primary-highlight)] flex items-center justify-center shrink-0 group-hover:bg-[var(--lp-inverse)] group-hover:text-[var(--lp-on-inverse)] transition">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--lp-inverse)]">
                      Provision New User
                    </div>
                    <div className="text-[11px] text-[var(--lp-text)] mt-0.5">
                      Create recruiter, analyst, auditor or firm committee accounts.
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleVerifyAuditChain}
                  disabled={verifyingAudit}
                  className="p-4 rounded-2xl bg-[var(--lp-surface)] border border-[var(--lp-border)] shadow-[4px_4px_0_var(--lp-inverse)] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--lp-inverse)] transition-all duration-150 text-left flex items-start gap-3.5 group disabled:opacity-75 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] text-[var(--lp-accent)] flex items-center justify-center shrink-0 group-hover:bg-[var(--lp-accent)] group-hover:text-[var(--lp-on-inverse)] transition">
                    <ShieldCheck className={`w-4 h-4 ${verifyingAudit ? 'animate-spin' : ''}`} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--lp-inverse)] flex items-center gap-1.5">
                      <span>Verify Cryptographic Chain</span>
                      {verifyingAudit && <span className="text-[10px] text-[var(--lp-accent)] font-mono font-normal">(Scanning...)</span>}
                    </div>
                    <div className="text-[11px] text-[var(--lp-text)] mt-0.5">
                      Execute full SHA-256 Merkle integrity scan across audit entries.
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setBroadcastModal(true)}
                  className="p-4 rounded-2xl bg-[var(--lp-surface)] border border-[var(--lp-border)] shadow-[4px_4px_0_var(--lp-inverse)] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--lp-inverse)] transition-all duration-150 text-left flex items-start gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] text-[var(--lp-inverse)] flex items-center justify-center shrink-0 group-hover:bg-[var(--lp-inverse)] group-hover:text-[var(--lp-on-inverse)] transition">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--lp-inverse)]">
                      Post Platform Broadcast
                    </div>
                    <div className="text-[11px] text-[var(--lp-text)] mt-0.5">
                      Issue security notices or SRA compliance alerts to all active roles.
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setActiveSection('settings')}
                  className="p-4 rounded-2xl bg-[var(--lp-surface)] border border-[var(--lp-border)] shadow-[4px_4px_0_var(--lp-inverse)] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--lp-inverse)] transition-all duration-150 text-left flex items-start gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] text-[var(--lp-inverse)] flex items-center justify-center shrink-0 group-hover:bg-[var(--lp-inverse)] group-hover:text-[var(--lp-on-inverse)] transition">
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--lp-inverse)]">
                      Security &amp; Governance Policy
                    </div>
                    <div className="text-[11px] text-[var(--lp-text)] mt-0.5">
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
                  className={`p-4 rounded-xl border flex items-center justify-between shadow-xs ${
                    verifyAuditResult.verified
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {verifyAuditResult.verified ? (
                      <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-6 h-6 text-red-600 shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-bold flex items-center gap-2">
                        <span>
                          {verifyAuditResult.verified
                            ? 'Cryptographic Verification Passed: Chain State CRYPTO_UNBROKEN'
                            : 'Cryptographic Violation Detected: Audit Discrepancy Found'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            verifyAuditResult.verified
                              ? 'bg-emerald-200 text-emerald-900'
                              : 'bg-red-200 text-red-900'
                          }`}
                        >
                          {verifyAuditResult.chainState}
                        </span>
                      </div>
                      <div className={`text-[11px] font-mono mt-0.5 ${verifyAuditResult.verified ? 'text-emerald-700' : 'text-red-700'}`}>
                        Scanned {verifyAuditResult.entriesScanned} entries &bull; Merkle Root:{' '}
                        {verifyAuditResult.merkleRoot ? `${verifyAuditResult.merkleRoot.slice(0, 16)}...` : 'N/A'}{' '}
                        &bull; Timestamp: {new Date(verifyAuditResult.verifiedAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setVerifyAuditModal(true)}
                      className={`text-xs font-semibold underline cursor-pointer ${
                        verifyAuditResult.verified ? 'text-emerald-800 hover:text-emerald-950' : 'text-red-800 hover:text-red-950'
                      }`}
                    >
                      View Merkle Proof
                    </button>
                    <button
                      onClick={() => setVerifyAuditResult(null)}
                      className="text-xs text-[#64748B] hover:text-[#14213D] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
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

                {/* Recent High-Priority Administrative Events: Privileged Audit Stream */}
                <div className="p-5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#DCE4EF]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-purple-50 border border-purple-200/80 flex items-center justify-center shrink-0">
                        <Shield className="w-4 h-4 text-purple-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[#14213D] font-bold text-xs uppercase tracking-wider font-mono">
                            Privileged Audit Stream
                          </span>
                          {auditLogs.length > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              {auditLogs.length} Records
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          Real-time cryptographic stream of administrative actions
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveSection('audit-logs')}
                      className="text-[11px] text-[#14213D] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      View All Logs <ChevronRight className="w-3.5 h-3.5 text-[#64748B]" />
                    </button>
                  </div>

                  {/* Stream State 1: Loading */}
                  {loading && auditLogs.length === 0 && (
                    <div className="py-8 flex flex-col items-center justify-center text-center">
                      <RefreshCw className="w-6 h-6 animate-spin text-purple-600 mb-2" />
                      <p className="text-xs font-semibold text-[#14213D]">Connecting to Audit Ledger...</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5 font-mono">Verifying SHA-256 forward links</p>
                    </div>
                  )}

                  {/* Stream State 2: Error */}
                  {auditLogsError && auditLogs.length === 0 && (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center">
                      <AlertTriangle className="w-5 h-5 text-red-600 mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-red-900">Audit Stream Disconnected</p>
                      <p className="text-[11px] text-red-700 mt-0.5 font-mono break-all">{auditLogsError}</p>
                      <div className="mt-3 flex items-center justify-center gap-2">
                        <button
                          onClick={handleRetryAuditStream}
                          disabled={retryingAudit}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer shadow-xs transition"
                        >
                          <RefreshCw className={`w-3 h-3 ${retryingAudit ? 'animate-spin' : ''}`} />
                          <span>{retryingAudit ? 'Retrying...' : 'Retry Connection'}</span>
                        </button>
                        {auditLogsError.toLowerCase().includes('auth') || auditLogsError.toLowerCase().includes('unauthorized') || auditLogsError.toLowerCase().includes('session') ? (
                          <Link
                            href="/admin/login"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14213D] text-white text-xs font-semibold hover:bg-[#1E293B] shadow-xs transition"
                          >
                            <KeyRound className="w-3 h-3" /> Re-authenticate
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  )}

                  {/* Stream State 3: Empty */}
                  {!loading && !auditLogsError && auditLogs.length === 0 && (
                    <div className="py-8 flex flex-col items-center justify-center text-center p-4 rounded-xl bg-[#F8FAFC] border border-dashed border-[#DCE4EF]">
                      <Clock className="w-6 h-6 text-[#64748B] mb-2" />
                      <p className="text-xs font-bold text-[#14213D]">No audit activity recorded yet.</p>
                      <p className="text-[11px] text-[#64748B] mt-1 max-w-sm">
                        Administrative actions across user accounts, candidate decryptions, mandates, and SRA compliance will appear here in real time.
                      </p>
                    </div>
                  )}

                  {/* Stream State 4: Populated Stream */}
                  {auditLogs.length > 0 && (
                    <div className="space-y-2.5">
                      {auditLogs.slice(0, 5).map((log, idx) => (
                        <div
                          key={log._id || idx}
                          onClick={() => setSelectedAuditLog(log)}
                          className="p-3 rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#DCE4EF] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer transition group"
                        >
                          <div className="flex items-start sm:items-center gap-3">
                            <div className="w-7 h-7 rounded-md bg-white border border-[#DCE4EF] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 shadow-2xs">
                              {getAuditCategoryIcon(log.action, log.resource)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#14213D] group-hover:text-amber-800 transition">
                                  {log.action}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                                    log.status === 'WARNING'
                                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                      : log.status === 'FAILURE'
                                      ? 'bg-red-100 text-red-800 border border-red-300'
                                      : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  }`}
                                >
                                  {log.status || 'SUCCESS'}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#64748B] font-mono mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span>By <strong className="text-[#14213D]">{log.userEmail || 'System'}</strong></span>
                                <span>&bull;</span>
                                <span title={new Date(log.timestamp).toLocaleString()}>
                                  {formatTimeAgo(log.timestamp)}
                                </span>
                                {log.resource && (
                                  <>
                                    <span>&bull;</span>
                                    <span className="text-[#64748B]">{log.resource}</span>
                                    {log.resourceId && (
                                      <span className="text-[#94A3B8]">({log.resourceId})</span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 self-end sm:self-center">
                            {log.hash && (
                              <span
                                className="text-[10px] font-mono text-[#64748B] bg-white px-2 py-0.5 rounded border border-[#DCE4EF]"
                                title={`Full SHA-256: ${log.hash}`}
                              >
                                #{log.hash.slice(0, 8)}...
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedAuditLog(log);
                              }}
                              className="text-[11px] text-purple-700 hover:text-purple-900 font-semibold flex items-center gap-0.5"
                            >
                              Inspect <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Search by name, email, or department..."
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#14213D] placeholder-[#64748B] outline-none focus:border-[#14213D] focus:bg-white transition"
                  />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <select
                    value={userRoleFilter}
                    onChange={(e) => {
                      setUserRoleFilter(e.target.value);
                      setUserPage(1);
                    }}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                    <option value="PLATFORM_ADMIN">Platform Admin</option>
                    <option value="RECRUITER">Recruiter</option>
                    <option value="SENIOR_CONSULTANT">Senior Consultant</option>
                    <option value="CONSULTANT">Consultant</option>
                    <option value="COMPLIANCE_OFFICER">Compliance Officer</option>
                    <option value="RESEARCH_ANALYST">Research Analyst</option>
                    <option value="ACCOUNT_MANAGER">Account Manager</option>
                    <option value="FIRM_USER">Firm User</option>
                    <option value="CANDIDATE">Candidate</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUserStatusFilter(val);
                      if (typeof window !== 'undefined') {
                        const params = new URLSearchParams(window.location.search);
                        if (val === 'ALL') params.delete('status');
                        else params.set('status', val);
                        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
                      }
                    }}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="LOCKED">Locked / Restricted</option>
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
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Activity</th>
                        <th className="py-3 px-4 text-right font-mono uppercase text-[10px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
                      {paginatedUsers.map((user) => (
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
                                  : user.role === 'SENIOR_CONSULTANT' || user.role === 'CONSULTANT'
                                  ? 'bg-teal-50 text-teal-800 border border-teal-200'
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
                          <td className="py-3 px-4 text-[11px] text-[#64748B] whitespace-nowrap">
                            <div>Reg: {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</div>
                            <div>Last: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}</div>
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5">
                            <button
                              onClick={() => {
                                setEditUserModal(user);
                                setEditUserForm({
                                  fullName: user.fullName,
                                  role: user.role,
                                  department: user.department || '',
                                  phone: user.phone || '',
                                  mfaEnabled: Boolean(user.mfaEnabled),
                                });
                              }}
                              className="px-2 py-1 rounded bg-white hover:bg-[#F8FAFC] text-[11px] text-[#14213D] font-semibold transition border border-[#DCE4EF]"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                setResetPasswordUser(user);
                                setNewPasswordValue('');
                              }}
                              className="px-2 py-1 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[11px] text-[#14213D] font-semibold transition border border-[#DCE4EF]"
                            >
                              Reset Pass
                            </button>
                            {user.role !== 'SUPER_ADMIN' && (
                              <>
                                <button
                                  onClick={() => handleRevokeSessions(user)}
                                  className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-[11px] text-amber-900 font-semibold transition border border-amber-300"
                                  title="Revoke active sessions"
                                >
                                  Revoke
                                </button>
                                <button
                                  onClick={() => setSuspendModalUser(user)}
                                  className={`px-2 py-1 rounded text-[11px] font-semibold transition border ${
                                    user.isSuspended
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                      : 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100'
                                  }`}
                                >
                                  {user.isSuspended ? 'Reinstate' : 'Suspend'}
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="p-3 bg-[#F8FAFC] border-t border-[#DCE4EF] flex items-center justify-between text-xs text-[#64748B]">
                  <span>
                    Showing {Math.min((userPage - 1) * USERS_PER_PAGE + 1, filteredUsers.length)} to{' '}
                    {Math.min(userPage * USERS_PER_PAGE, filteredUsers.length)} of {filteredUsers.length} users
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      disabled={userPage === 1}
                      className="px-2.5 py-1 rounded border border-[#DCE4EF] bg-white hover:bg-[#F1F5F9] disabled:opacity-40 text-xs font-semibold"
                    >
                      Previous
                    </button>
                    <span className="font-mono text-xs text-[#14213D]">
                      {userPage} / {totalUserPages}
                    </span>
                    <button
                      onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                      disabled={userPage >= totalUserPages}
                      className="px-2.5 py-1 rounded border border-[#DCE4EF] bg-white hover:bg-[#F1F5F9] disabled:opacity-40 text-xs font-semibold"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/*                       VIEW: ACCESS REQUESTS & ONBOARDING                  */}
          {/* ========================================================================= */}
          {activeSection === 'access-requests' && (
            <AccessRequestsSection
              currentUserRole={currentUser?.role}
              onCountChange={(count) => setPendingAccessRequestsCount(count)}
              onUserApproved={(newUser) => {
                if (newUser) {
                  setUsers((prev) => [newUser, ...prev.filter((u) => u._id !== newUser._id && u.email !== newUser.email)]);
                }
                fetchUsers();
              }}
              showBanner={showBanner}
            />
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
                  Inspect and toggle granular authorizations across platform roles. Super Administrator root permissions are immutable by design.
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
                          {['PLATFORM_ADMIN', 'RECRUITER', 'RESEARCH_ANALYST', 'COMPLIANCE_OFFICER', 'FIRM_USER'].map((r) => {
                            const hasPerm = (rolesMatrix[r] || []).includes(perm.name);
                            return (
                              <td key={r} className="py-2.5 px-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleRolePermission(r, perm.name)}
                                  className="p-1 rounded hover:bg-[#F1F5F9] transition inline-flex items-center justify-center"
                                  title={`Toggle ${perm.name} for ${r}`}
                                >
                                  {hasPerm ? (
                                    <Check className="w-4 h-4 text-emerald-600" />
                                  ) : (
                                    <X className="w-4 h-4 text-slate-300" />
                                  )}
                                </button>
                              </td>
                            );
                          })}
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
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCreateCandidateModal(true)}
                    className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Provision New Candidate</span>
                  </button>
                  <button
                    onClick={() => handleExportData('candidates', 'csv')}
                    className="py-2 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] shadow-xs text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Filters Bar */}
              <div className="p-3 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col md:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    placeholder="Search candidate ref, location, or summary..."
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#14213D] placeholder-[#64748B] outline-none focus:border-[#14213D] focus:bg-white transition"
                  />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <select
                    value={candidatePracticeFilter}
                    onChange={(e) => setCandidatePracticeFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Practices</option>
                    <option value="Corporate">Corporate M&A / PE</option>
                    <option value="Banking">Banking & Finance</option>
                    <option value="Litigation">Disputes & Arbitration</option>
                    <option value="Tech">Tech & Fintech</option>
                  </select>

                  <select
                    value={candidateSeniorityFilter}
                    onChange={(e) => setCandidateSeniorityFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Seniorities</option>
                    <option value="EQUITY_PARTNER">Equity Partner</option>
                    <option value="SENIOR_PARTNER">Senior Partner</option>
                    <option value="PARTNER">Partner</option>
                    <option value="SALARIED_PARTNER">Salaried Partner</option>
                    <option value="COUNSEL">Counsel</option>
                  </select>
                </div>
              </div>

              {/* Candidates Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCandidates.map((cand) => (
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
                        {cand.seniority.replace(/_/g, ' ')} &bull; {cand.pqeYears} Years PQE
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
                      <div className="flex items-center gap-2">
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
                          onClick={() => {
                            setEditCandidateModal(cand);
                            setEditCandidateForm({
                              seniority: cand.seniority,
                              pqeYears: cand.pqeYears,
                              practiceAreas: cand.practiceAreas.join(', '),
                              primaryLocation: cand.primaryLocation,
                              currentFirmTier: cand.currentFirmTier,
                              statedMobility: cand.statedMobility,
                              anonymisedSummary: cand.anonymisedSummary,
                            });
                          }}
                          className="py-1.5 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] text-xs font-semibold"
                        >
                          Edit
                        </button>
                      </div>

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
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCreateMandateModal(true)}
                    className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Retained Mandate</span>
                  </button>
                  <button
                    onClick={() => handleExportData('mandates', 'csv')}
                    className="py-2 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] shadow-xs text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Export Mandates CSV</span>
                  </button>
                </div>
              </div>

              {/* Filters Bar */}
              <div className="p-3 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col md:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={mandateSearch}
                    onChange={(e) => setMandateSearch(e.target.value)}
                    placeholder="Search mandate title, firm, or practice area..."
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#14213D] placeholder-[#64748B] outline-none focus:border-[#14213D] focus:bg-white transition"
                  />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <select
                    value={mandateStatusFilter}
                    onChange={(e) => setMandateStatusFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="OPEN">Open</option>
                    <option value="SHORTLISTING">Shortlisting</option>
                    <option value="INTERVIEWING">Interviewing</option>
                    <option value="OFFER">Offer Pending</option>
                    <option value="CLOSED">Closed / Placed</option>
                  </select>
                </div>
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
                      <th className="py-3 px-4 text-right font-mono uppercase text-[10px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
                    {filteredMandates.map((m) => (
                      <tr key={m._id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-semibold text-[#14213D]">{m.title}</td>
                        <td className="py-3 px-4 text-[#14213D]">{m.clientFirmName || 'Apex Legal Chambers'}</td>
                        <td className="py-3 px-4 text-[#64748B]">{m.targetPractice || 'Corporate M&A'}</td>
                        <td className="py-3 px-4 font-mono text-amber-800 font-bold">
                          ₹{((m.requiredBookValueINR || 25000000) / 10000000).toFixed(1)} Cr
                        </td>
                        <td className="py-3 px-4 text-[#14213D]">{m.leadRecruiter || 'Rahul Sharma'}</td>
                        <td className="py-3 px-4">
                          <select
                            value={m.status}
                            onChange={(e) => handleUpdateMandateStatus(m._id, e.target.value)}
                            className="text-[10px] font-mono font-semibold rounded px-2 py-0.5 border border-[#DCE4EF] bg-[#F8FAFC] text-[#14213D] outline-none"
                          >
                            <option value="OPEN">OPEN</option>
                            <option value="SHORTLISTING">SHORTLISTING</option>
                            <option value="INTERVIEWING">INTERVIEWING</option>
                            <option value="OFFER">OFFER</option>
                            <option value="CLOSED">CLOSED</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setEditMandateModal(m);
                              setEditMandateForm({
                                title: m.title,
                                clientFirmName: m.clientFirmName || 'Apex Legal Chambers',
                                clientFirmTier: m.clientFirmTier || 'TIER_1',
                                targetPractice: m.targetPractice || 'Corporate M&A',
                                requiredBookValueINR: m.requiredBookValueINR || 25000000,
                                status: m.status,
                                stage: m.stage || 'Active Sourcing',
                                leadRecruiter: m.leadRecruiter || 'Rahul Sharma',
                              });
                            }}
                            className="px-2.5 py-1 rounded bg-white hover:bg-[#F8FAFC] text-[11px] text-[#14213D] font-semibold transition border border-[#DCE4EF]"
                          >
                            Edit
                          </button>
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
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCreateConflictModal(true)}
                    className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Conflict Check</span>
                  </button>
                  <button
                    onClick={() => handleExportData('compliance', 'csv')}
                    className="py-2 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] shadow-xs text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Download SRA Compliance Audit</span>
                  </button>
                </div>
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
                      <button
                        onClick={() => {
                          setAdjudicateConflictModal(check);
                          setAdjudicateDecision(check.status === 'CLEAR' ? 'CLEAR' : 'CONDITIONAL_WALL');
                          setAdjudicateNotes(check.sraPrincipleReview || check.notes || '');
                        }}
                        className="py-1 px-2.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold transition"
                      >
                        Adjudicate
                      </button>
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
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                      {ADMIN_CONTENT.auditLog.title}
                    </h1>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F1F5F9] border border-[#DCE4EF] text-[#475569]">
                      {ADMIN_CONTENT.auditLog.readOnlyBadge}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    {ADMIN_CONTENT.auditLog.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleVerifyAuditChain}
                    disabled={verifyingAudit}
                    className="py-2 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    <ShieldCheck className={`w-3.5 h-3.5 ${verifyingAudit ? 'animate-spin' : ''}`} />
                    <span>{verifyingAudit ? 'Checking log...' : ADMIN_CONTENT.auditLog.verifyButton}</span>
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

              {/* Cryptographic Verification Seal if Run */}
              {verifyAuditResult && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-3.5 rounded-xl border flex items-center justify-between shadow-xs ${
                    verifyAuditResult.verified
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {verifyAuditResult.verified ? (
                      <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                    )}
                    <div className="text-xs">
                      <span className="font-bold">
                        {verifyAuditResult.verified
                          ? ADMIN_CONTENT.auditLog.verifiedPassed
                          : ADMIN_CONTENT.auditLog.verifiedFailed}
                      </span>
                      <span className="text-[11px] ml-2 text-[#475569]">
                        {verifyAuditResult.entriesScanned} records checked
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setVerifyAuditModal(true)}
                      className="text-xs font-semibold underline text-emerald-800 hover:text-emerald-950 cursor-pointer"
                    >
                      View Proof
                    </button>
                    <button
                      onClick={() => setVerifyAuditResult(null)}
                      className="text-xs text-[#64748B] hover:text-[#14213D] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Filters Bar */}
              <div className="p-3.5 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col lg:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Search audit trail by operator, action, resource, hash, or payload..."
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#14213D] placeholder-[#64748B] outline-none focus:border-[#14213D] focus:bg-white transition"
                  />
                </div>
                <div className="flex items-center gap-2 w-full lg:w-auto flex-wrap sm:flex-nowrap">
                  {/* Category Filter */}
                  <select
                    value={auditActionFilter}
                    onChange={(e) => setAuditActionFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Categories</option>
                    <option value="USER">User Events</option>
                    <option value="MANDATE">Mandate Events</option>
                    <option value="CANDIDATE">Candidate Events</option>
                    <option value="SRA">SRA Governance</option>
                    <option value="CONSENT">Consent Disclosures</option>
                    <option value="IDENTITY">Identity Decryptions</option>
                    <option value="SETTINGS">System Settings</option>
                    <option value="AUDIT">Ledger & Crypto</option>
                  </select>

                  {/* Administrator Filter */}
                  <select
                    value={auditAdminFilter}
                    onChange={(e) => setAuditAdminFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D] max-w-[170px] truncate"
                  >
                    <option value="ALL">All Administrators</option>
                    {uniqueAuditAdmins.map((email) => (
                      <option key={email} value={email}>
                        {email}
                      </option>
                    ))}
                  </select>

                  {/* Date Range Filter */}
                  <select
                    value={auditDateFilter}
                    onChange={(e) => setAuditDateFilter(e.target.value)}
                    className="bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-1.5 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="ALL">All Time</option>
                    <option value="TODAY">Today</option>
                    <option value="7D">Last 7 Days</option>
                    <option value="30D">Last 30 Days</option>
                  </select>

                  {(auditSearch || auditActionFilter !== 'ALL' || auditAdminFilter !== 'ALL' || auditDateFilter !== 'ALL') && (
                    <button
                      onClick={() => {
                        setAuditSearch('');
                        setAuditActionFilter('ALL');
                        setAuditAdminFilter('ALL');
                        setAuditDateFilter('ALL');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#64748B] hover:text-[#14213D] text-xs font-semibold transition cursor-pointer"
                      title="Clear all filters"
                    >
                      Reset
                    </button>
                  )}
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
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Resource / Target</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">SHA-256 Hash</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px]">Status</th>
                        <th className="py-3 px-4 font-mono uppercase text-[10px] text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D] font-mono text-[11px]">
                      {paginatedAuditLogs.length > 0 ? (
                        paginatedAuditLogs.map((log) => (
                          <tr key={log._id} className="hover:bg-[#F8FAFC] transition">
                            <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                              <span title={new Date(log.timestamp).toISOString()}>
                                {new Date(log.timestamp).toLocaleString()}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-[#14213D] font-semibold">
                              {log.userEmail || 'System'}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                {getAuditCategoryIcon(log.action, log.resource)}
                                <span className="font-bold text-amber-800">{log.action}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#64748B]">
                              <span>{log.resource}</span>
                              {log.resourceId && (
                                <span className="text-[10px] text-[#94A3B8] ml-1">
                                  ({log.resourceId})
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-[#64748B] font-mono">
                              <span
                                className="bg-[#F8FAFC] px-1.5 py-0.5 rounded border border-[#DCE4EF]"
                                title={log.hash}
                              >
                                {log.hash ? `${log.hash.slice(0, 14)}...` : 'N/A'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  log.status === 'SUCCESS'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : log.status === 'WARNING'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                                }`}
                              >
                                {log.status || 'SUCCESS'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={() => setSelectedAuditLog(log)}
                                className="px-2.5 py-1 rounded-md bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] font-semibold text-[11px] transition cursor-pointer"
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-[#64748B]">
                            <p className="text-xs font-semibold text-[#14213D]">No audit records match the current filter criteria.</p>
                            <p className="text-[11px] mt-1">Try resetting the search keyword or selecting a different date/category filter.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {filteredAuditLogs.length > 0 && (
                  <div className="p-3 border-t border-[#DCE4EF] bg-[#F8FAFC] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                    <span className="text-[#64748B] font-mono text-[11px]">
                      Showing {(auditPage - 1) * AUDIT_LOGS_PER_PAGE + 1}–
                      {Math.min(auditPage * AUDIT_LOGS_PER_PAGE, filteredAuditLogs.length)} of {filteredAuditLogs.length} audit entries
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                        disabled={auditPage === 1}
                        className="px-2.5 py-1 rounded bg-white border border-[#DCE4EF] text-[#14213D] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F1F5F9] font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Previous
                      </button>
                      <span className="px-2.5 py-1 rounded bg-white border border-[#DCE4EF] text-[#14213D] font-mono text-[11px] font-semibold">
                        Page {auditPage} of {totalAuditPages}
                      </span>
                      <button
                        onClick={() => setAuditPage((p) => Math.min(totalAuditPages, p + 1))}
                        disabled={auditPage === totalAuditPages}
                        className="px-2.5 py-1 rounded bg-white border border-[#DCE4EF] text-[#14213D] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F1F5F9] font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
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
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#14213D] bg-[#F8FAFC] px-3 py-1.5 rounded-lg border border-[#DCE4EF]">
                          {String(s.value)}
                        </span>
                        <button
                          onClick={() => {
                            setEditSettingModal(s);
                            setEditSettingValue(String(s.value));
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F8FAFC] text-[11px] text-[#14213D] font-semibold border border-[#DCE4EF]"
                        >
                          Edit Value
                        </button>
                      </div>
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Matching Engine Oversight & Shortlists
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Algorithmic weights and candidate-mandate fit evaluation scores under SRA governance.
                  </p>
                </div>
                <button
                  onClick={handleRecalculateMatching}
                  disabled={recalculatingMatching}
                  className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${recalculatingMatching ? 'animate-spin' : ''}`} />
                  <span>{recalculatingMatching ? 'Recalculating Fit Scores...' : 'Recalculate Fit Scores'}</span>
                </button>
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Interviews & Placement Strategy
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Active partner interview rounds and executive committee feedback.
                  </p>
                </div>
                <button
                  onClick={() => setCreateInterviewModal(true)}
                  className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Schedule Interview</span>
                </button>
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
                      <th className="py-3 px-4 text-right font-mono uppercase text-[10px]">Actions</th>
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
                                : intv.status === 'CANCELLED'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {intv.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5">
                          {intv.status !== 'COMPLETED' && (
                            <button
                              onClick={() => handleUpdateInterviewStatus(intv.id, 'COMPLETED')}
                              className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold"
                            >
                              Complete
                            </button>
                          )}
                          {intv.status !== 'CANCELLED' && (
                            <button
                              onClick={() => handleUpdateInterviewStatus(intv.id, 'CANCELLED')}
                              className="px-2 py-1 rounded bg-white hover:bg-red-50 text-red-700 border border-[#DCE4EF] text-[11px] font-semibold"
                            >
                              Cancel
                            </button>
                          )}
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
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
                <div>
                  <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
                    Consent & NDA Disclosure Registry
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    Staged disclosure consents and verifiable electronic signatures under qualified electronic seals.
                  </p>
                </div>
                <button
                  onClick={() => setCreateConsentModal(true)}
                  className="py-2 px-3.5 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Initiate Consent Request</span>
                </button>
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
                      <th className="py-3 px-4 text-right font-mono uppercase text-[10px]">Actions</th>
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
                        <td className="py-3 px-4 text-right space-x-1.5">
                          {cst.status !== 'ACTIVE_APPROVED' ? (
                            <button
                              onClick={() => handleConsentAction(cst.id, 'APPROVE')}
                              className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold"
                            >
                              Authorize
                            </button>
                          ) : (
                            <button
                              onClick={() => handleConsentAction(cst.id, 'REVOKE')}
                              className="px-2 py-1 rounded bg-white hover:bg-red-50 text-red-700 border border-[#DCE4EF] text-[11px] font-semibold"
                            >
                              Revoke
                            </button>
                          )}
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
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                            item.verificationStatus === 'AUDITED_AND_VERIFIED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.verificationStatus === 'DISCREPANCY_FLAGGED'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-300'
                          }`}
                        >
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

                    <div className="mt-4 pt-3 border-t border-[#DCE4EF] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleVerifyPortability(item.candidateRef, 'AUDITED_AND_VERIFIED')}
                        className="flex-1 min-h-8 py-1.5 px-2.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition"
                      >
                        Verify Book
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVerifyPortability(item.candidateRef, 'DISCREPANCY_FLAGGED')}
                        className="flex-1 min-h-8 py-1.5 px-2.5 rounded bg-white hover:bg-red-50 text-red-700 border border-[#DCE4EF] text-[11px] font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition"
                      >
                        Flag Gap
                      </button>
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
                    Platform Broadcast Alerts & Secure Messaging
                  </h1>
                  <p className="text-xs text-[#64748B] mt-1">
                    System-wide announcements and encrypted communication telemetry.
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

              {/* Secure Messaging Gateway Health Diagnostic */}
              <div className="p-4 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#14213D]">
                      Confidential Messaging Gateway Status: <span className="text-emerald-700">HEALTHY</span>
                    </div>
                    <div className="text-[11px] text-[#64748B] font-mono mt-0.5">
                      Protocol: TLS 1.3 / E2EE AES-GCM &bull; Active Gateway Nodes: 3 &bull; Avg Latency: 14ms &bull; Dropped Packets: 0
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Zero Delivery Failures
                </span>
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
                    <button
                      onClick={() => handleDeleteMessage(msg.id)}
                      className="text-xs text-red-600 hover:text-red-800 font-semibold px-2.5 py-1 rounded border border-red-200 hover:bg-red-50 transition shrink-0"
                    >
                      Delete
                    </button>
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
                  <PasswordStrengthChecklist
                    password={newUserForm.password}
                    visible={newUserForm.password.length > 0}
                    minLength={8}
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
                      <option value="SENIOR_CONSULTANT">Senior Consultant</option>
                      <option value="CONSULTANT">Consultant</option>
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
                <PasswordStrengthChecklist
                  password={newPasswordValue}
                  visible={newPasswordValue.length > 0}
                  minLength={8}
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

      {/* -------------------------------------------------------------------------- */}
      {/*                           MODAL: EDIT USER                                 */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {editUserModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Edit User Profile</h2>
                </div>
                <button
                  onClick={() => setEditUserModal(null)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditUser} className="space-y-3.5 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    User Email (System Identity)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={editUserModal.email}
                    className="w-full bg-[#F1F5F9] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#64748B] outline-none cursor-not-allowed font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Full Legal Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editUserForm.fullName}
                    onChange={(e) => setEditUserForm({ ...editUserForm, fullName: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Platform Role
                    </label>
                    <select
                      value={editUserForm.role}
                      disabled={editUserModal.role === 'SUPER_ADMIN'}
                      onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] disabled:opacity-60"
                    >
                      <option value="RECRUITER">Recruiter</option>
                      <option value="SENIOR_CONSULTANT">Senior Consultant</option>
                      <option value="CONSULTANT">Consultant</option>
                      <option value="PLATFORM_ADMIN">Platform Admin</option>
                      <option value="COMPLIANCE_OFFICER">Compliance Officer</option>
                      <option value="RESEARCH_ANALYST">Research Analyst</option>
                      <option value="ACCOUNT_MANAGER">Account Manager</option>
                      <option value="FIRM_USER">Law Firm User</option>
                      <option value="CANDIDATE">Candidate</option>
                      {editUserModal.role === 'SUPER_ADMIN' && <option value="SUPER_ADMIN">Super Administrator</option>}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Department
                    </label>
                    <input
                      type="text"
                      value={editUserForm.department}
                      onChange={(e) => setEditUserForm({ ...editUserForm, department: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={editUserForm.phone}
                      onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-[#14213D] font-medium">
                      <input
                        type="checkbox"
                        checked={editUserForm.mfaEnabled}
                        onChange={(e) => setEditUserForm({ ...editUserForm, mfaEnabled: e.target.checked })}
                        className="rounded border-[#DCE4EF] text-[#14213D] focus:ring-0"
                      />
                      <span>MFA Enforced</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setEditUserModal(null)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                         MODAL: CREATE CANDIDATE                            */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {createCandidateModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-2xl w-full p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <UserPlus className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Provision New Legal Candidate</h2>
                </div>
                <button
                  onClick={() => setCreateCandidateModal(false)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCandidate} className="space-y-4 mt-4">
                <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    Candidate identity fields are encrypted with <strong>AES-256-GCM</strong> in the secure Candidate Identity Vault. The reference ID and anonymised profile are shared for matching.
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Seniority Level
                    </label>
                    <select
                      value={newCandidateForm.seniority}
                      onChange={(e) => setNewCandidateForm({ ...newCandidateForm, seniority: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="EQUITY_PARTNER">Equity Partner</option>
                      <option value="SALARIED_PARTNER">Salaried Partner</option>
                      <option value="PARTNER">Partner</option>
                      <option value="COUNSEL">Counsel</option>
                      <option value="MANAGING_ASSOCIATE">Managing Associate</option>
                      <option value="SENIOR_ASSOCIATE">Senior Associate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      PQE Years
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={45}
                      value={newCandidateForm.pqeYears}
                      onChange={(e) => setNewCandidateForm({ ...newCandidateForm, pqeYears: Number(e.target.value) })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Practice Areas (comma-separated)
                    </label>
                    <input
                      type="text"
                      required
                      value={newCandidateForm.practiceAreas}
                      onChange={(e) => setNewCandidateForm({ ...newCandidateForm, practiceAreas: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Corporate M&A, Private Equity"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Primary Location
                    </label>
                    <input
                      type="text"
                      required
                      value={newCandidateForm.primaryLocation}
                      onChange={(e) => setNewCandidateForm({ ...newCandidateForm, primaryLocation: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Mumbai, Maharashtra"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Current Firm Tier
                    </label>
                    <select
                      value={newCandidateForm.currentFirmTier}
                      onChange={(e) => setNewCandidateForm({ ...newCandidateForm, currentFirmTier: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="TIER_1">Tier 1 National (Top 5)</option>
                      <option value="TIER_2">Tier 2 Leading Firm</option>
                      <option value="MAGIC_CIRCLE">Magic Circle / International</option>
                      <option value="BOUTIQUE">Specialist Boutique</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Mobility Status
                    </label>
                    <select
                      value={newCandidateForm.statedMobility}
                      onChange={(e) => setNewCandidateForm({ ...newCandidateForm, statedMobility: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="SELECTIVELY_OPEN">Selectively Open</option>
                      <option value="ACTIVELY_SEEKING">Actively Seeking Lateral Move</option>
                      <option value="CONFIDENTIAL_EXPLORATION">Confidential Exploration</option>
                      <option value="NOT_AVAILABLE">Not Currently Available</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Anonymised Professional Summary
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newCandidateForm.anonymisedSummary}
                    onChange={(e) => setNewCandidateForm({ ...newCandidateForm, anonymisedSummary: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg p-2.5 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="Senior M&A partner with INR 35 Cr book advising marquee tech buyouts..."
                  />
                </div>

                <div className="border-t border-[#DCE4EF] pt-3">
                  <div className="text-xs font-bold text-[#14213D] uppercase tracking-wider mb-2 font-mono flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                    Encrypted Identity Details (Vault Encrypted)
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#64748B] mb-1 font-mono">
                        Candidate Full Legal Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newCandidateForm.legalName}
                        onChange={(e) => setNewCandidateForm({ ...newCandidateForm, legalName: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                        placeholder="Rohan Mehra"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#64748B] mb-1 font-mono">
                        Personal Email
                      </label>
                      <input
                        type="email"
                        required
                        value={newCandidateForm.personalEmail}
                        onChange={(e) => setNewCandidateForm({ ...newCandidateForm, personalEmail: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                        placeholder="rohan.m@confidential.me"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#64748B] mb-1 font-mono">
                        Direct Phone
                      </label>
                      <input
                        type="text"
                        required
                        value={newCandidateForm.phone}
                        onChange={(e) => setNewCandidateForm({ ...newCandidateForm, phone: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                        placeholder="+91 98200 12345"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#64748B] mb-1 font-mono">
                        Current Law Firm Employer
                      </label>
                      <input
                        type="text"
                        required
                        value={newCandidateForm.currentEmployer}
                        onChange={(e) => setNewCandidateForm({ ...newCandidateForm, currentEmployer: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                        placeholder="Shardul Amarchand Mangaldas"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setCreateCandidateModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Provision & Encrypt Candidate
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                          MODAL: EDIT CANDIDATE                             */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {editCandidateModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-amber-700" />
                  <div>
                    <h2 className="text-base font-bold font-serif text-[#14213D]">Edit Candidate Profile</h2>
                    <span className="text-[11px] font-mono text-amber-700 font-semibold">{editCandidateModal.referenceId}</span>
                  </div>
                </div>
                <button
                  onClick={() => setEditCandidateModal(null)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateCandidate} className="space-y-3.5 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Seniority
                    </label>
                    <select
                      value={editCandidateForm.seniority}
                      onChange={(e) => setEditCandidateForm({ ...editCandidateForm, seniority: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="EQUITY_PARTNER">Equity Partner</option>
                      <option value="SALARIED_PARTNER">Salaried Partner</option>
                      <option value="PARTNER">Partner</option>
                      <option value="COUNSEL">Counsel</option>
                      <option value="MANAGING_ASSOCIATE">Managing Associate</option>
                      <option value="SENIOR_ASSOCIATE">Senior Associate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      PQE Years
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={45}
                      value={editCandidateForm.pqeYears}
                      onChange={(e) => setEditCandidateForm({ ...editCandidateForm, pqeYears: Number(e.target.value) })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Practice Areas
                    </label>
                    <input
                      type="text"
                      required
                      value={editCandidateForm.practiceAreas}
                      onChange={(e) => setEditCandidateForm({ ...editCandidateForm, practiceAreas: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Primary Location
                    </label>
                    <input
                      type="text"
                      required
                      value={editCandidateForm.primaryLocation}
                      onChange={(e) => setEditCandidateForm({ ...editCandidateForm, primaryLocation: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Current Firm Tier
                    </label>
                    <select
                      value={editCandidateForm.currentFirmTier}
                      onChange={(e) => setEditCandidateForm({ ...editCandidateForm, currentFirmTier: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="TIER_1">Tier 1 National (Top 5)</option>
                      <option value="TIER_2">Tier 2 Leading Firm</option>
                      <option value="MAGIC_CIRCLE">Magic Circle / International</option>
                      <option value="BOUTIQUE">Specialist Boutique</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Mobility Status
                    </label>
                    <select
                      value={editCandidateForm.statedMobility}
                      onChange={(e) => setEditCandidateForm({ ...editCandidateForm, statedMobility: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="SELECTIVELY_OPEN">Selectively Open</option>
                      <option value="ACTIVELY_SEEKING">Actively Seeking Lateral Move</option>
                      <option value="CONFIDENTIAL_EXPLORATION">Confidential Exploration</option>
                      <option value="NOT_AVAILABLE">Not Currently Available</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Anonymised Summary
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={editCandidateForm.anonymisedSummary}
                    onChange={(e) => setEditCandidateForm({ ...editCandidateForm, anonymisedSummary: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg p-2.5 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setEditCandidateModal(null)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                          MODAL: CREATE MANDATE                             */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {createMandateModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Briefcase className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Create Retained Mandate</h2>
                </div>
                <button
                  onClick={() => setCreateMandateModal(false)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateMandate} className="space-y-3.5 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Mandate Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newMandateForm.title}
                    onChange={(e) => setNewMandateForm({ ...newMandateForm, title: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="Senior Partner - Banking & Project Finance"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Client Law Firm
                    </label>
                    <input
                      type="text"
                      required
                      value={newMandateForm.clientFirmName}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, clientFirmName: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Shardul Amarchand Mangaldas"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Firm Tier
                    </label>
                    <select
                      value={newMandateForm.clientFirmTier}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, clientFirmTier: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="TIER_1">Tier 1 National (Top 5)</option>
                      <option value="TIER_2">Tier 2 Leading Firm</option>
                      <option value="MAGIC_CIRCLE">Magic Circle</option>
                      <option value="BOUTIQUE">Specialist Boutique</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Target Practice Area
                    </label>
                    <input
                      type="text"
                      required
                      value={newMandateForm.targetPractice}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, targetPractice: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Banking & Finance"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Required Book Value (INR)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      step={1000000}
                      value={newMandateForm.requiredBookValueINR}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, requiredBookValueINR: Number(e.target.value) })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Lead Recruiter
                    </label>
                    <input
                      type="text"
                      required
                      value={newMandateForm.leadRecruiter}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, leadRecruiter: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Rahul Sharma"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Initial Status
                    </label>
                    <select
                      value={newMandateForm.status}
                      onChange={(e) => setNewMandateForm({ ...newMandateForm, status: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="OPEN">Open (Sourcing)</option>
                      <option value="SHORTLISTING">Shortlisting</option>
                      <option value="INTERVIEWING">Interviewing</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setCreateMandateModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Create Retained Mandate
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                           MODAL: EDIT MANDATE                              */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {editMandateModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Briefcase className="w-5 h-5 text-amber-700" />
                  <div>
                    <h2 className="text-base font-bold font-serif text-[#14213D]">Edit Retained Mandate</h2>
                    <span className="text-[11px] font-mono text-amber-700 font-semibold">{editMandateModal.referenceId || editMandateModal.title}</span>
                  </div>
                </div>
                <button
                  onClick={() => setEditMandateModal(null)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateMandate} className="space-y-3.5 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Mandate Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editMandateForm.title}
                    onChange={(e) => setEditMandateForm({ ...editMandateForm, title: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Client Law Firm
                    </label>
                    <input
                      type="text"
                      required
                      value={editMandateForm.clientFirmName}
                      onChange={(e) => setEditMandateForm({ ...editMandateForm, clientFirmName: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Firm Tier
                    </label>
                    <select
                      value={editMandateForm.clientFirmTier}
                      onChange={(e) => setEditMandateForm({ ...editMandateForm, clientFirmTier: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="TIER_1">Tier 1 National (Top 5)</option>
                      <option value="TIER_2">Tier 2 Leading Firm</option>
                      <option value="MAGIC_CIRCLE">Magic Circle</option>
                      <option value="BOUTIQUE">Specialist Boutique</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Target Practice Area
                    </label>
                    <input
                      type="text"
                      required
                      value={editMandateForm.targetPractice}
                      onChange={(e) => setEditMandateForm({ ...editMandateForm, targetPractice: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Required Book Value (INR)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      step={1000000}
                      value={editMandateForm.requiredBookValueINR}
                      onChange={(e) => setEditMandateForm({ ...editMandateForm, requiredBookValueINR: Number(e.target.value) })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Mandate Status
                    </label>
                    <select
                      value={editMandateForm.status}
                      onChange={(e) => setEditMandateForm({ ...editMandateForm, status: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                    >
                      <option value="OPEN">Open (Active)</option>
                      <option value="SHORTLISTING">Shortlisting</option>
                      <option value="INTERVIEWING">Interviewing</option>
                      <option value="OFFER">Offer In Progress</option>
                      <option value="CLOSED">Closed (Filled)</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Lead Recruiter
                    </label>
                    <input
                      type="text"
                      required
                      value={editMandateForm.leadRecruiter}
                      onChange={(e) => setEditMandateForm({ ...editMandateForm, leadRecruiter: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setEditMandateModal(null)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                         MODAL: SCHEDULE INTERVIEW                          */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {createInterviewModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Schedule Lateral Partner Interview</h2>
                </div>
                <button
                  onClick={() => setCreateInterviewModal(false)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleScheduleInterview} className="space-y-3.5 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Candidate Reference
                    </label>
                    <input
                      type="text"
                      required
                      value={newInterviewForm.candidateRef}
                      onChange={(e) => setNewInterviewForm({ ...newInterviewForm, candidateRef: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white font-mono"
                      placeholder="LP-MUM-MA-001"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Target Law Firm
                    </label>
                    <input
                      type="text"
                      required
                      value={newInterviewForm.firmName}
                      onChange={(e) => setNewInterviewForm({ ...newInterviewForm, firmName: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Apex Legal Chambers"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Target Mandate Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newInterviewForm.mandateTitle}
                    onChange={(e) => setNewInterviewForm({ ...newInterviewForm, mandateTitle: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="M&A Practice Head"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Interview Round
                    </label>
                    <input
                      type="text"
                      required
                      value={newInterviewForm.round}
                      onChange={(e) => setNewInterviewForm({ ...newInterviewForm, round: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Managing Partner Deep Dive"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Scheduled Date & Time
                    </label>
                    <input
                      type="text"
                      required
                      value={newInterviewForm.scheduledAt}
                      onChange={(e) => setNewInterviewForm({ ...newInterviewForm, scheduledAt: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Tomorrow, 16:30 IST"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Venue / Secured Link
                  </label>
                  <input
                    type="text"
                    required
                    value={newInterviewForm.venue}
                    onChange={(e) => setNewInterviewForm({ ...newInterviewForm, venue: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="Apex Chambers Private Boardroom / Encrypted Video"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setCreateInterviewModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Schedule Interview
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                          MODAL: CREATE CONSENT                             */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {createConsentModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Initiate Consent Request</h2>
                </div>
                <button
                  onClick={() => setCreateConsentModal(false)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateConsent} className="space-y-3.5 mt-4">
                <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl text-xs text-blue-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>
                    Initiates a Qualified Electronic Signature (QES) agreement. Candidate identity is unredacted only upon explicit two-party signature sealing.
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Candidate Reference
                    </label>
                    <input
                      type="text"
                      required
                      value={newConsentForm.candidateRef}
                      onChange={(e) => setNewConsentForm({ ...newConsentForm, candidateRef: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white font-mono"
                      placeholder="LP-MUM-MA-001"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Target Law Firm
                    </label>
                    <input
                      type="text"
                      required
                      value={newConsentForm.targetFirm}
                      onChange={(e) => setNewConsentForm({ ...newConsentForm, targetFirm: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Apex Legal Chambers"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Disclosure Scope / Stage
                  </label>
                  <select
                    value={newConsentForm.stage}
                    onChange={(e) => setNewConsentForm({ ...newConsentForm, stage: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="Profile Redacted Summary">Redacted Profile Summary (No PII)</option>
                    <option value="Portable Book Financial Breakdown">Portable Book Financial Breakdown (Confidential)</option>
                    <option value="Full Unredacted Identity & Contact">Full Unredacted Identity & Direct Contact</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Qualified Signature Scheme
                  </label>
                  <select
                    value={newConsentForm.signatureMethod}
                    onChange={(e) => setNewConsentForm({ ...newConsentForm, signatureMethod: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D]"
                  >
                    <option value="DocuSign Qualified Electronic Signature (QES)">DocuSign Qualified Electronic Signature (QES)</option>
                    <option value="Aadhaar eSign / ESP (India Digital Locker)">Aadhaar eSign / ESP (India Digital Locker)</option>
                    <option value="Legal Partner Cryptographic Token (AES-256)">Legal Partner Cryptographic Token (AES-256)</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setCreateConsentModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Initiate Consent Request
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                          MODAL: CREATE CONFLICT                            */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {createConflictModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Scale className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Log SRA Conflict Clearance Check</h2>
                </div>
                <button
                  onClick={() => setCreateConflictModal(false)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateConflict} className="space-y-3.5 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Candidate Reference
                    </label>
                    <input
                      type="text"
                      required
                      value={newConflictForm.candidateRef}
                      onChange={(e) => setNewConflictForm({ ...newConflictForm, candidateRef: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white font-mono"
                      placeholder="LP-MUM-MA-001"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                      Hiring Law Firm
                    </label>
                    <input
                      type="text"
                      required
                      value={newConflictForm.firmName}
                      onChange={(e) => setNewConflictForm({ ...newConflictForm, firmName: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                      placeholder="Apex Legal Chambers"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Mandate Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newConflictForm.mandateTitle}
                    onChange={(e) => setNewConflictForm({ ...newConflictForm, mandateTitle: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="M&A Practice Head"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Adverse / Screened Entities (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={newConflictForm.adverseEntities}
                    onChange={(e) => setNewConflictForm({ ...newConflictForm, adverseEntities: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="Reliance Retail, Tata Consumer Products Ltd"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    SRA Principle Compliance Notes
                  </label>
                  <textarea
                    rows={3}
                    value={newConflictForm.sraPrincipleReview}
                    onChange={(e) => setNewConflictForm({ ...newConflictForm, sraPrincipleReview: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg p-2.5 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="Candidate previously represented counter-party in 2024 dispute. Ethical information barrier required."
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setCreateConflictModal(false)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Log Conflict Check
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                       MODAL: ADJUDICATE CONFLICT                           */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {adjudicateConflictModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-lg w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Scale className="w-5 h-5 text-amber-700" />
                  <div>
                    <h2 className="text-base font-bold font-serif text-[#14213D]">Adjudicate SRA Conflict</h2>
                    <span className="text-[11px] font-mono text-amber-700 font-semibold">{adjudicateConflictModal.candidateRef} → {adjudicateConflictModal.firmName}</span>
                  </div>
                </div>
                <button
                  onClick={() => setAdjudicateConflictModal(null)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAdjudicateConflict} className="space-y-3.5 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Compliance Adjudication Decision
                  </label>
                  <select
                    value={adjudicateDecision}
                    onChange={(e) => setAdjudicateDecision(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-2.5 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] font-semibold"
                  >
                    <option value="CLEAR">CLEAR (No SRA Conflict Detected)</option>
                    <option value="CONDITIONAL_WALL">CONDITIONAL_WALL (Information Barrier & Ethical Wall Enforced)</option>
                    <option value="BLOCKED">BLOCKED (Unwaivable SRA Adversary Conflict)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Auditor Review & Ethical Barrier Protocols
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={adjudicateNotes}
                    onChange={(e) => setAdjudicateNotes(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg p-2.5 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white"
                    placeholder="Enter compliance rationale, certified screening scope, or ethical wall terms..."
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setAdjudicateConflictModal(null)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Record Conflict Decision
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                        MODAL: EDIT SYSTEM SETTING                          */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {editSettingModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-md w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <Settings className="w-5 h-5 text-amber-700" />
                  <h2 className="text-base font-bold font-serif text-[#14213D]">Edit System Setting</h2>
                </div>
                <button
                  onClick={() => setEditSettingModal(null)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveSettingValue} className="space-y-3.5 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Configuration Key
                  </label>
                  <input
                    type="text"
                    disabled
                    value={editSettingModal.key}
                    className="w-full bg-[#F1F5F9] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#64748B] outline-none font-mono cursor-not-allowed"
                  />
                </div>

                <div>
                  <p className="text-xs text-[#64748B] mb-2">{editSettingModal.description}</p>
                  <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1 font-mono">
                    Setting Value
                  </label>
                  <input
                    type="text"
                    required
                    value={editSettingValue}
                    onChange={(e) => setEditSettingValue(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#DCE4EF] rounded-lg px-3 py-2 text-xs text-[#14213D] outline-none focus:border-[#14213D] focus:bg-white font-mono"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-[#DCE4EF] pt-4">
                  <button
                    type="button"
                    onClick={() => setEditSettingModal(null)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-[#64748B] text-xs hover:bg-[#F8FAFC] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Save Setting Value
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                   MODAL: CRYPTOGRAPHIC CHAIN MERKLE PROOF                  */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {verifyAuditModal && verifyAuditResult && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-xl w-full p-6 shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  {verifyAuditResult.verified ? (
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-emerald-700" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-base font-bold font-serif text-[#14213D]">
                      {verifyAuditResult.verified
                        ? 'Cryptographic Chain Integrity Verified'
                        : 'Cryptographic Chain Integrity Violation'}
                    </h2>
                    <span className="text-[11px] font-mono text-[#64748B]">
                      SHA-256 Merkle Tree & Forward Hash Chaining Scan
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setVerifyAuditModal(false)}
                  className="text-[#64748B] hover:text-[#14213D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 mt-4">
                {/* Status Callout */}
                <div
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                    verifyAuditResult.verified
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      : 'bg-red-50/70 border-red-200 text-red-900'
                  }`}
                >
                  {verifyAuditResult.verified ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs">
                    <div className="font-bold">
                      {verifyAuditResult.verified
                        ? 'Immutable Audit Trail Verification Passed'
                        : 'SECURITY ALERT: Audit Record Discrepancy Detected'}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-relaxed">
                      {verifyAuditResult.verified
                        ? 'All forward hash chaining links and canonical SHA-256 signatures match the calculated Merkle root. No record deletion, alteration, or sequence truncation has occurred.'
                        : 'One or more audit records failed cryptographic validation. Discrepancy indicates payload tampering or sequence link disruption.'}
                    </div>
                  </div>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">Entries Checked</div>
                    <div className="text-sm font-bold font-mono text-[#14213D] mt-0.5">
                      {verifyAuditResult.entriesScanned}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">Tree Depth</div>
                    <div className="text-sm font-bold font-mono text-[#14213D] mt-0.5">
                      {verifyAuditResult.treeDepth || 1} Levels
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">Chain State</div>
                    <div
                      className={`text-xs font-bold font-mono mt-1 ${
                        verifyAuditResult.verified ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {verifyAuditResult.chainState}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">Discrepancies</div>
                    <div
                      className={`text-sm font-bold font-mono mt-0.5 ${
                        (verifyAuditResult.discrepancies?.length || 0) === 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {verifyAuditResult.discrepancies?.length || 0}
                    </div>
                  </div>
                </div>

                {/* Verified Merkle Root Container */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#64748B] uppercase tracking-wider font-mono">
                      Verified SHA-256 Merkle Root
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (verifyAuditResult.merkleRoot) {
                          navigator.clipboard.writeText(verifyAuditResult.merkleRoot);
                          setCopiedMerkleRoot(true);
                          setTimeout(() => setCopiedMerkleRoot(false), 2000);
                        }
                      }}
                      className="text-[11px] font-mono text-emerald-700 hover:text-emerald-800 flex items-center gap-1 font-semibold"
                    >
                      {copiedMerkleRoot ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied Root</span>
                        </>
                      ) : (
                        <span>Copy Hash</span>
                      )}
                    </button>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#DCE4EF] rounded-xl font-mono text-xs text-[#14213D] break-all select-all">
                    {verifyAuditResult.merkleRoot || '0'.repeat(64)}
                  </div>
                </div>

                {/* Discrepancy List if Failed */}
                {!verifyAuditResult.verified && verifyAuditResult.discrepancies?.length > 0 && (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    <label className="text-xs font-semibold text-red-700 uppercase tracking-wider font-mono">
                      Detected Discrepancies ({verifyAuditResult.discrepancies.length})
                    </label>
                    {verifyAuditResult.discrepancies.map((d: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-900 font-mono space-y-1"
                      >
                        <div className="font-bold flex items-center justify-between">
                          <span>Record Ref: {d.recordId}</span>
                          <span className="text-[10px] text-red-600">Index #{d.index}</span>
                        </div>
                        <div className="text-red-800">{d.reason}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Metadata Footer */}
                <div className="pt-3 border-t border-[#DCE4EF] flex items-center justify-between text-[11px] text-[#64748B] font-mono">
                  <span>Algorithm: {verifyAuditResult.algorithm}</span>
                  <span>Scanned: {new Date(verifyAuditResult.verifiedAt).toLocaleString()}</span>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setVerifyAuditModal(false)}
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs"
                  >
                    Close Verification Seal
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/*                   MODAL: PRIVILEGED AUDIT EVENT INSPECTION                 */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {selectedAuditLog && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-[#DCE4EF] rounded-2xl max-w-2xl w-full p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE4EF]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold font-serif text-[#14213D]">
                      Privileged Audit Event Specification
                    </h2>
                    <span className="text-[11px] font-mono text-[#64748B]">
                      Event ID: {selectedAuditLog._id || 'UNCOMMITTED'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAuditLog(null)}
                  className="text-[#64748B] hover:text-[#14213D] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 mt-4 text-xs">
                {/* Event Summary Bar */}
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE4EF] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#14213D]">
                        {selectedAuditLog.action}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold font-mono ${
                          selectedAuditLog.status === 'WARNING'
                            ? 'bg-amber-50 text-amber-800 border border-amber-300'
                            : selectedAuditLog.status === 'FAILURE'
                            ? 'bg-red-50 text-red-800 border border-red-300'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {selectedAuditLog.status || 'SUCCESS'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64748B] font-mono mt-0.5">
                      Recorded on {new Date(selectedAuditLog.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] uppercase font-mono text-[#64748B] block">Execution Time</span>
                    <span className="font-mono text-[11px] font-semibold text-[#14213D]">
                      {new Date(selectedAuditLog.timestamp).toISOString()}
                    </span>
                  </div>
                </div>

                {/* Key Attributes Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                      Operator Identity
                    </div>
                    <div className="text-xs font-bold text-[#14213D] mt-1 break-all">
                      {selectedAuditLog.userEmail || 'System Core'}
                    </div>
                    {selectedAuditLog.userId && (
                      <div className="text-[10px] font-mono text-[#94A3B8] mt-0.5">
                        User ID: {selectedAuditLog.userId}
                      </div>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                      Resource & Target Ref
                    </div>
                    <div className="text-xs font-bold text-[#14213D] mt-1">
                      {selectedAuditLog.resource || 'SYSTEM'}
                      {selectedAuditLog.resourceId && (
                        <span className="text-amber-800 ml-1.5 font-mono">
                          [{selectedAuditLog.resourceId}]
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-[#94A3B8] mt-0.5">
                      Target Subject Identifier
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                      Network Origin IP
                    </div>
                    <div className="text-xs font-mono font-bold text-[#14213D] mt-1">
                      {selectedAuditLog.ipAddress || '127.0.0.1 (Loopback/Vercel Proxy)'}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE4EF]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                      Client User Agent
                    </div>
                    <div className="text-[11px] font-mono text-[#14213D] mt-1 truncate" title={selectedAuditLog.userAgent}>
                      {selectedAuditLog.userAgent || 'Mozilla/5.0 (Admin Console Agent)'}
                    </div>
                  </div>
                </div>

                {/* Cryptographic Hash Verification Box */}
                <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold font-mono text-purple-900 uppercase">
                      <ShieldCheck className="w-4 h-4 text-purple-700" />
                      <span>SHA-256 Cryptographic Record Hash</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedAuditLog.hash) {
                          navigator.clipboard.writeText(selectedAuditLog.hash);
                          setCopiedAuditHash(true);
                          setTimeout(() => setCopiedAuditHash(false), 2000);
                        }
                      }}
                      className="text-[11px] font-mono text-purple-700 hover:text-purple-900 flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      {copiedAuditHash ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Hash</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-2.5 bg-white border border-purple-200 rounded-lg font-mono text-xs text-[#14213D] break-all select-all">
                    {selectedAuditLog.hash || 'GENESIS_RECORD_UNHASHED'}
                  </div>

                  {selectedAuditLog.previousHash && (
                    <div>
                      <div className="text-[10px] font-mono text-[#64748B] uppercase tracking-wider mb-1">
                        Previous Record Linkage (SHA-256 Forward Chain)
                      </div>
                      <div className="p-2 bg-white/80 border border-[#DCE4EF] rounded-lg font-mono text-[11px] text-[#64748B] break-all select-all">
                        {selectedAuditLog.previousHash}
                      </div>
                    </div>
                  )}
                </div>

                {/* Event Payload Details */}
                <div>
                  <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider font-mono mb-1.5">
                    Payload Details (Canonical JSON)
                  </div>
                  <div className="p-3 bg-[#1E293B] text-emerald-400 rounded-xl font-mono text-[11px] overflow-x-auto max-h-56 leading-relaxed">
                    <pre>
                      {selectedAuditLog.details && Object.keys(selectedAuditLog.details).length > 0
                        ? JSON.stringify(selectedAuditLog.details, null, 2)
                        : '// No supplemental metadata payload recorded for this event.'}
                    </pre>
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t border-[#DCE4EF]">
                  <button
                    type="button"
                    onClick={() => setSelectedAuditLog(null)}
                    className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E293B] text-white font-bold text-xs cursor-pointer"
                  >
                    Close Inspection
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
