'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { apiClient } from '@/lib/api';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

export type PlatformRole =
  | 'PLATFORM_ADMIN'
  | 'SUPER_ADMIN'
  | 'CUSTOMER'
  | 'PROVIDER'
  | 'PROVIDER_ADMIN'
  | 'PROVIDER_MEMBER'
  | 'RECRUITER'
  | 'SENIOR_CONSULTANT'
  | 'CONSULTANT'
  | 'RESEARCH_ANALYST'
  | 'ACCOUNT_MANAGER'
  | 'FIRM_USER'
  | 'CANDIDATE'
  | 'COMPLIANCE_OFFICER'
  | 'LEGAL_CONSULTANT';

export interface UserSession {
  id: string;
  email: string;
  role: PlatformRole;
  fullName: string;
  firmId?: string;
  firmName?: string;
}

export type WorkspaceView =
  | 'overview'
  | 'firms'
  | 'candidates'
  | 'candidate-profile'
  | 'mandates'
  | 'matching'
  | 'interviews'
  | 'consent-nda'
  | 'conflicts'
  | 'portability'
  | 'analytics'
  | 'messages'
  | 'audit-logs'
  | 'settings';

interface MandateItem {
  ref: string;
  practice: string;
  sub: string;
  tier: string;
  book: string;
  candidatesCount: number;
  stage: string;
  stageIcon: string;
  status: string;
  statusClass: string;
  dot: string;
}

interface DashboardTask {
  id: string;
  title: string;
  category: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  deadline: string;
  completed: boolean;
  relatedRef?: string;
}

interface PipelineCandidate {
  id: string;
  ref: string;
  practice: string;
  seniority: string;
  tier?: string;
  placedFirm?: string;
  placedDate?: string;
  daysInStage?: number;
}

interface DashboardData {
  role: PlatformRole;
  user?: {
    id: string;
    fullName: string;
    email: string;
    role: PlatformRole;
    firmName: string;
    department: string;
  };
  overview?: {
    activeMandates: number;
    assignedCandidates: number;
    activeShortlists: number;
    pendingReviews: number;
    upcomingInterviews: number;
    pendingFollowUps: number;
    completedPlacements: number;
  };
  pipeline?: {
    newlyAssigned: { count: number; candidates: PipelineCandidate[] };
    discovery: { count: number; candidates: PipelineCandidate[] };
    anonymisedEvaluation: { count: number; candidates: PipelineCandidate[] };
    shortlisted: { count: number; candidates: PipelineCandidate[] };
    interviewStage: { count: number; candidates: PipelineCandidate[] };
    offerStage: { count: number; candidates: PipelineCandidate[] };
    completedPlacements: { count: number; candidates: PipelineCandidate[] };
  };
  tasks?: DashboardTask[];
  recentActivity?: Array<{
    id: string;
    type: string;
    title: string;
    timestamp: string;
    entityRef?: string;
    badge: string;
  }>;
  portfolio?: {
    assignedMandates: number;
    activeCandidatePipeline: number;
    shortlistsUnderReview: number;
    upcomingInterviews: number;
    pendingApprovals: number;
    completedPlacements: number;
  };
  teamOverview?: {
    teamMandatesCount: number;
    teamPipelineCount: number;
    interviewConversionRate: string;
    recruiterWorkloads: Array<{
      recruiterName: string;
      title: string;
      activeMandates: number;
      activeCandidates: number;
      capacity: string;
      status: string;
    }>;
    teamMandateProgress: Array<{
      ref: string;
      title: string;
      recruiter: string;
      stage: string;
      health: string;
      conversion: string;
    }>;
  };
  reviewApprovalCentre?: Array<{
    id: string;
    type: string;
    candidateRef: string;
    mandateRef: string;
    submittedBy: string;
    submittedDate: string;
    status: string;
    summary: string;
  }>;
  performanceInsights?: {
    quarterlyPlacements: number;
    targetProgress: string;
    avgCycleDays: number;
    candidateConversionRate: string;
    retentionRate365: string;
    topPractice: string;
  };
  workspace?: {
    assignedCandidates: number;
    assignedMandates: number;
    activeShortlists: number;
    pendingAssessments: number;
    upcomingInterviews: number;
    pendingFollowUps: number;
  };
  dailyTasks?: DashboardTask[];
  activity?: Array<{
    id: string;
    title: string;
    time: string;
    badge: string;
  }>;
  adminSummary?: {
    totalUsers: number;
    activeMandates: number;
    activeCandidates: number;
    systemHealth: string;
    merkleChainVerified: boolean;
    adminConsoleUrl: string;
  };

  // Super Admin
  governanceSummary?: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalFirms: number;
    activeMandates: number;
    totalCandidates: number;
    completedPlacements: number;
    platformHealth: string;
    auditIntegrityVerified: boolean;
    activeSessions: number;
    encryptionStatus: string;
  };
  securityAlerts?: Array<{ id: string; severity: string; type: string; message: string; timestamp: string }>;
  recentActivities?: Array<{ id: string; action: string; userEmail: string; timestamp: string; status: string; resource: string }>;
  shortcuts?: Array<{ title: string; desc: string; link: string; badge: string }>;

  // Platform Admin
  platformSummary?: {
    totalUsers: number;
    newUsersThisMonth: number;
    activeAccounts: number;
    inactiveAccounts: number;
    firmRegistrations: number;
    activeMandates: number;
    completedMandates: number;
    candidateRegistrations: number;
    systemStatus: string;
  };
  pendingActions?: Array<{ id: string; title: string; type: string; priority: string; date: string }>;
  recentAdminActivities?: Array<{ id: string; type: string; title: string; timestamp: string; badge: string }>;
  quickActions?: Array<{ title: string; desc: string; link: string; icon: string }>;

  // Research Analyst
  researchMetrics?: {
    totalFirmsResearched: number;
    firmsAwaitingResearch: number;
    candidateTalentPoolMapped: number;
    marketMappingCoveragePct: number;
    totalTaxonomyPracticeAreas: number;
  };
  practiceAreaDistribution?: Array<{ practice: string; count: number; sharePct: number }>;
  sectorInsights?: Array<{ sector: string; candidateCount: number; firmDemand: string }>;
  geographicCoverage?: Array<{ region: string; firmCount: number; talentDensity: string }>;
  pendingResearchTasks?: Array<{ id: string; title: string; priority: string; targetEntity: string; deadline: string; completed: boolean }>;
  recentResearchUpdates?: Array<{ id: string; title: string; type: string; timestamp: string; badge: string }>;

  // Account Manager
  relationshipMetrics?: {
    managedFirmsCount: number;
    activeClientMandatesCount: number;
    pendingMilestonesCount: number;
    clientRetentionRatePct: number;
    completedPlacementsCount: number;
  };
  clientAccounts?: Array<{ id: string; firmName: string; tier: string; activeMandates: number; placedPartners: number; healthStatus: string; compensationModel: string }>;
  postPlacementMilestones?: Array<{ id: string; candidateRef: string; firmName: string; milestone: string; status: string; scheduledDate: string; runRate: string }>;
  upcomingMeetings?: Array<{ id: string; firmName: string; title: string; date: string; attendees: string }>;
  pendingFollowUps?: Array<{ id: string; firmName: string; reason: string; priority: string; dueDate: string }>;

  // Firm User
  firmProfile?: {
    name: string;
    tier: string;
    headquarters: string;
    practiceStrengths: string[];
    compensationModel: string;
  };
  hiringMetrics?: {
    activeMandatesCount: number;
    candidatesUnderReviewCount: number;
    scheduledInterviewsCount: number;
    shortlistsCount: number;
  };
  myActiveMandates?: Array<{ id: string; referenceCode: string; title: string; practiceArea: string; location: string; targetSeniority: string; stage: string; candidatesCount: number }>;
  candidateShortlists?: Array<{
    candidateRef: string;
    seniority: string;
    practiceAreas: string[];
    pqeYears: number;
    currentFirmTier: string;
    statedMobility: string;
    anonymisedSummary: string;
    mandateTitle: string;
    committeeStage: string;
    matchScore: string;
  }>;
  stagedDisclosureStatus?: {
    stage1AnonymisedProfiles: number;
    stage2BilateralNDAsActive: number;
    stage3MutualDisclosures: number;
  };
  committeeActivities?: Array<{ id: string; title: string; time: string; badge: string }>;

  // Candidate
  myProfile?: {
    referenceId: string;
    seniority: string;
    pqeYears: number;
    practiceAreas: string[];
    sectors: string[];
    primaryLocation: string;
    secondaryLocations: string[];
    currentFirmTier: string;
    mobility: string;
    anonymisedSummary: string;
  };
  portalMetrics?: {
    profileCompletenessPct: number;
    profileViewsCount: number;
    activeOpportunitiesCount: number;
    ndaProtected: boolean;
  };
  profileVisibility?: {
    isAnonymous: boolean;
    restrictedFirms: string[];
    autoConsentRequired: boolean;
  };
  pendingConsentRequests?: Array<{ id: string; firmTier: string; practiceArea: string; purpose: string; requestedAt: string; status: string }>;
  profileAccessEvents?: Array<{ id: string; viewingFirmTier: string; practiceAreaViewed: string; context: string; viewedAt: string }>;
  recentUpdates?: Array<{ id: string; title: string; time: string; badge: string }>;

  // Compliance Officer
  complianceMetrics?: {
    totalConsentRecords: number;
    activeConsents: number;
    totalConflictChecks: number;
    pendingConflictChecks: number;
    clearedConflictChecks: number;
    potentialAdverseConflicts: number;
    ethicalWallsRequired: number;
    merkleChainVerified: boolean;
    dpdpBreachIncidentsActive: number;
  };
  conflictChecksRegister?: Array<{
    id: string;
    referenceCode: string;
    mandateId: string;
    candidateRef: string;
    practiceArea: string;
    adverseParties: string[];
    status: string;
    screeningScope: string;
    ethicalWallRequired: boolean;
    loggedByName: string;
    loggedAt: string;
  }>;
  activeEthicalWalls?: Array<{ id: string; referenceCode: string; practiceArea: string; protocol: string; status: string; ringFencedMatters: string[] }>;
  dpdpGovernance?: {
    totalPrincipals: number;
    activeRetentionSchedules: number;
    sweepsConducted: number;
    breach72hCountdown: string;
  };
  recentComplianceReviews?: Array<{ id: string; title: string; time: string; status: string; reviewer: string }>;
  complianceDeadlines?: Array<{ id: string; title: string; category: string; dueDate: string; urgency: string }>;
}

interface RoleDashboardProps {
  activeRole: PlatformRole;
  user: UserSession | null;
  mandates: MandateItem[];
  mandatesTotal?: number;
  onNavigateView: (view: WorkspaceView) => void;
  onOpenMandateModal: () => void;
  onOpenConflictModal: () => void;
  onExportAuditPack: () => void;
  exportingAuditPack: boolean;
}

export function RoleDashboard({
  activeRole,
  user,
  mandates,
  mandatesTotal,
  onNavigateView,
  onOpenMandateModal,
  onOpenConflictModal,
  onExportAuditPack,
  exportingAuditPack,
}: RoleDashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  // Active pipeline stage filter (for Recruiter)
  const [selectedPipelineStage, setSelectedPipelineStage] = useState<
    | 'newlyAssigned'
    | 'discovery'
    | 'anonymisedEvaluation'
    | 'shortlisted'
    | 'interviewStage'
    | 'offerStage'
    | 'completedPlacements'
  >('anonymisedEvaluation');

  // Task check state tracking
  const [tasksState, setTasksState] = useState<Record<string, boolean>>({});
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);

  // Approval state tracking (for Senior Consultant)
  const [approvedIds, setApprovedIds] = useState<Set<string>>(new Set());

  // Personalization preferences
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState({
    showMetrics: true,
    showPipeline: true,
    showTasks: true,
    showRecentActivity: true,
    showTeamOverview: true,
    showReviewCentre: true,
    showPerformance: true,
    showMandatesTable: true,
  });

  // Load preferences from localStorage per user ID
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = `lp_dashboard_prefs_${user?.id || 'default'}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        setPrefs((prev) => ({ ...prev, ...JSON.parse(stored) }));
      } catch {
        // ignore
      }
    }
  }, [user?.id]);

  const updatePref = (key: keyof typeof prefs, val: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: val };
      if (typeof window !== 'undefined') {
        localStorage.setItem(`lp_dashboard_prefs_${user?.id || 'default'}`, JSON.stringify(next));
      }
      return next;
    });
  };

  // Fetch real dashboard data from backend
  const fetchDashboard = useCallback(async () => {
    setError(null);
    try {
      const query = activeRole ? `?viewAs=${activeRole}` : '';
      const res = await apiClient<DashboardData>(`/workspace/dashboard${query}`);
      if (res.success && res.data) {
        setData(res.data);
        // Initialize tasks state
        const initialTasks: Record<string, boolean> = {};
        if (res.data.tasks) {
          res.data.tasks.forEach((t) => {
            initialTasks[t.id] = t.completed;
          });
        }
        if (res.data.dailyTasks) {
          res.data.dailyTasks.forEach((t) => {
            initialTasks[t.id] = t.completed;
          });
        }
        setTasksState(initialTasks);
      } else {
        setError(res.error?.message || 'Failed to load dashboard metrics from backend.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to connect to dashboard API.';
      setError(message);
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  }, [activeRole]);

  useEffect(() => {
    setLoading(true);
    fetchDashboard();
  }, [fetchDashboard, activeRole]);

  const handleRetry = () => {
    setRetrying(true);
    fetchDashboard();
  };

  // Toggle task completion
  const handleToggleTask = async (taskId: string, currentCompleted: boolean) => {
    const nextCompleted = !currentCompleted;
    setTogglingTaskId(taskId);
    setTasksState((prev) => ({ ...prev, [taskId]: nextCompleted }));

    try {
      await apiClient(`/workspace/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: nextCompleted }),
      });
    } catch {
      // Revert on error
      setTasksState((prev) => ({ ...prev, [taskId]: currentCompleted }));
    } finally {
      setTogglingTaskId(null);
    }
  };

  // Senior Consultant quick approve
  const handleApprove = (id: string) => {
    setApprovedIds((prev) => new Set(prev).add(id));
  };

  // Personalized greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  }, []);

  // Role subtitle
  const roleSubtitle = useMemo(() => {
    switch (activeRole) {
      case 'SUPER_ADMIN':
        return 'Platform governance, security audit oversight, and system health monitoring.';
      case 'PLATFORM_ADMIN':
        return 'Platform administration, user provisioning, and institutional onboarding.';
      case 'RECRUITER':
        return 'Personal placement pipeline, active shortlists, and priority tasks.';
      case 'SENIOR_CONSULTANT':
        return 'Operational oversight, team workload balance, and review & approval center.';
      case 'CONSULTANT':
        return 'Personal productivity workspace, candidate reviews, and daily coordination.';
      case 'RESEARCH_ANALYST':
        return 'Market intelligence, practice taxonomy, and law firm talent mapping.';
      case 'ACCOUNT_MANAGER':
        return 'Law firm client relationships, placement health, and post-placement milestones.';
      case 'FIRM_USER':
        return 'Confidential hiring committee portal, anonymised shortlists, and interview reviews.';
      case 'CANDIDATE':
        return 'Confidential partner portal, representation preferences, and disclosure authorization.';
      case 'COMPLIANCE_OFFICER':
        return 'Regulatory compliance, lateral conflict clearance, and immutable audit integrity.';
      default:
        return 'Confidential lateral placement operations and advisory workspace.';
    }
  }, [activeRole]);

  return (
    <div className="flex flex-col w-full">
      {/* ---------------------------------------------------------------------- */}
      {/* 1. PERSONALIZED COMMAND & ACTION BAR                                  */}
      {/* ---------------------------------------------------------------------- */}
      <div className="w-full bg-white px-3 sm:px-6 md:px-8 py-3.5 sm:py-4 border-b border-[#E2E8F0] shadow-2xs">
        <div className="max-w-[1600px] mx-auto flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-col min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
              <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">
                {user?.firmName || 'Apex Legal Advisory'}
              </span>
              <span className="text-[#CBD5E1] font-mono">/</span>
              <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-mono text-[#14213D] font-bold">
                {activeRole.replace('_', ' ')}
              </span>
              <span className="text-[#CBD5E1] font-mono">&bull;</span>
              <span className="text-[11px] text-[#64748B] font-medium">{formattedDate}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1">
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#14213D] tracking-tight leading-tight break-words">
                {greeting}, {user?.fullName || 'Placement Lead'}
              </h1>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F1F5F9] text-[#14213D] text-xs font-semibold whitespace-nowrap border border-[#E2E8F0] shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                <span>Live Session</span>
              </div>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">{roleSubtitle}</p>
          </div>

          {/* Quick Action Controls & Personalization */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:flex-wrap gap-2 sm:gap-2.5 w-full 2xl:w-auto 2xl:self-center shrink-0">
            {/* Personalization Toggle Button */}
            <button
              onClick={() => setPrefsOpen(!prefsOpen)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-white hover:bg-[#F8FAFC] text-[#334155] text-xs font-medium transition border border-[#E2E8F0] shadow-2xs cursor-pointer w-full sm:w-auto text-center"
              title="Customize dashboard cards and widgets"
            >
              <svg className="w-3.5 h-3.5 text-[#64748B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              <span>Customize</span>
            </button>

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              onClick={onExportAuditPack}
              disabled={exportingAuditPack}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition shadow-2xs border border-[#E2E8F0]/80 disabled:opacity-75 cursor-pointer w-full sm:w-auto text-center"
            >
              <span className="text-emerald-700">&check;</span>
              <span>{exportingAuditPack ? 'Exporting SRA Audit Pack...' : 'Export SRA Audit Pack'}</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              onClick={onOpenConflictModal}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition shadow-2xs border border-[#E2E8F0]/80 cursor-pointer w-full sm:w-auto text-center"
            >
              <svg className="w-3.5 h-3.5 text-[#14213D] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
              </svg>
              <span>Log Lateral Conflict Check</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              onClick={onOpenMandateModal}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition shadow-2xs w-full sm:w-auto text-center cursor-pointer"
            >
              <span className="text-[#FF6B5B] font-bold">+</span>
              <span>New Confidential Mandate</span>
            </motion.button>
          </div>
        </div>

        {/* Personalization Dropdown Tray */}
        <AnimatePresence>
          {prefsOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="max-w-[1600px] mx-auto mt-3 pt-3 border-t border-[#E2E8F0] overflow-hidden"
            >
              <div className="bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0] flex flex-wrap items-center gap-4 text-xs">
                <span className="font-semibold text-[#14213D]">Toggle Visible Modules:</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.showMetrics}
                    onChange={(e) => updatePref('showMetrics', e.target.checked)}
                    className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                  />
                  <span>Overview Metrics</span>
                </label>
                {activeRole === 'RECRUITER' && (
                  <>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showPipeline}
                        onChange={(e) => updatePref('showPipeline', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>Recruitment Pipeline</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showTasks}
                        onChange={(e) => updatePref('showTasks', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>My Tasks</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showRecentActivity}
                        onChange={(e) => updatePref('showRecentActivity', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>Recent Activity</span>
                    </label>
                  </>
                )}
                {activeRole === 'SENIOR_CONSULTANT' && (
                  <>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showTeamOverview}
                        onChange={(e) => updatePref('showTeamOverview', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>Team Overview & Workloads</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showReviewCentre}
                        onChange={(e) => updatePref('showReviewCentre', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>Review & Approval Centre</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showPerformance}
                        onChange={(e) => updatePref('showPerformance', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>Performance Insights</span>
                    </label>
                  </>
                )}
                {activeRole === 'CONSULTANT' && (
                  <>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showTasks}
                        onChange={(e) => updatePref('showTasks', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>Daily Tasks</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.showRecentActivity}
                        onChange={(e) => updatePref('showRecentActivity', e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <span>Activity Log</span>
                    </label>
                  </>
                )}
                {['RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT', 'PLATFORM_ADMIN', 'SUPER_ADMIN'].includes(activeRole) && (
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefs.showMandatesTable}
                      onChange={(e) => updatePref('showMandatesTable', e.target.checked)}
                      className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                    />
                    <span>Mandates Pipeline Table</span>
                  </label>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ---------------------------------------------------------------------- */}
      {/* 2. MAIN DASHBOARD CONTENT AREA                                         */}
      {/* ---------------------------------------------------------------------- */}
      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 md:px-8 py-4 sm:py-6 flex flex-col gap-4 sm:gap-6 min-w-0">
        {/* Error Container with Dedicated Retry */}
        {error && (
          <div className="w-full bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-red-900">
            <div className="flex items-start gap-2.5">
              <span className="font-bold text-red-700 text-sm mt-0.5">!</span>
              <div>
                <p className="text-xs font-semibold">Dashboard Connection Issue</p>
                <p className="text-[11px] text-red-700">{error}</p>
              </div>
            </div>
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium transition cursor-pointer self-start sm:self-auto disabled:opacity-50"
            >
              {retrying ? 'Retrying...' : 'Retry Connection'}
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && !data && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3.5 animate-pulse">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] min-h-[96px] flex flex-col justify-between">
                <div className="h-2.5 bg-[#E2E8F0] rounded w-2/3" />
                <div className="h-6 bg-[#CBD5E1] rounded w-1/3 my-2" />
                <div className="h-2 bg-[#E2E8F0] rounded w-full" />
              </div>
            ))}
          </div>
        )}

        {/* -------------------------------------------------------------------- */}
        {/* ADMIN SHORTCUT BANNER (FOR PLATFORM_ADMIN OR SUPER_ADMIN)            */}
        {/* -------------------------------------------------------------------- */}
        {(user?.role === 'PLATFORM_ADMIN' || user?.role === 'SUPER_ADMIN' || activeRole === 'PLATFORM_ADMIN' || activeRole === 'SUPER_ADMIN') && (
          <div className="w-full bg-[#14213D] text-white rounded-lg p-4 sm:p-5 border border-[#233554] shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-white/10 rounded text-amber-300 shrink-0">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-400 text-[#14213D] font-mono">
                    ADMINISTRATIVE CONSOLE ACTIVE
                  </span>
                  <span className="text-xs text-white/70 font-mono">Merkle SHA-256 Verified</span>
                </div>
                <h3 className="font-serif text-lg font-bold text-white mt-1">
                  Institutional Governance &amp; Security Command Center
                </h3>
                <p className="text-xs text-white/80 max-w-2xl mt-0.5">
                  You are authenticated with privileged platform permissions. Access all 14 governance modules, user provisioning, cryptographic audit streams, and SRA ethics enforcement in the dedicated Admin Panel.
                </p>
              </div>
            </div>
            <Link
              href="/admin"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-white text-[#14213D] font-bold text-xs hover:bg-[#F8FAFC] transition shadow-xs whitespace-nowrap self-start md:self-center cursor-pointer"
            >
              <span>Open Super Admin Console</span>
              <span>&rarr;</span>
            </Link>
          </div>
        )}

        {/* -------------------------------------------------------------------- */}
        {/* A. RECRUITER DASHBOARD CONTENT                                       */}
        {/* -------------------------------------------------------------------- */}
        {activeRole === 'RECRUITER' && data && (
          <div className="flex flex-col gap-6">
            {/* MY OVERVIEW METRICS */}
            {prefs.showMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3.5">
                {/* 1. My Active Mandates */}
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">My Active Mandates</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.overview?.activeMandates ?? 6}</span>
                    <span className="text-[10px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-semibold border border-[#E2E8F0]/60">Retained</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Assigned to you</span>
                </div>

                {/* 2. My Assigned Candidates */}
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Assigned Candidates</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.overview?.assignedCandidates ?? 18}</span>
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-mono font-semibold">Active Roster</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">In lateral evaluation</span>
                </div>

                {/* 3. My Active Shortlists */}
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Active Shortlists</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.overview?.activeShortlists ?? 5}</span>
                    <span className="text-[10px] text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded font-mono font-semibold">Under Review</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Approved with hiring lead</span>
                </div>

                {/* 4. Pending Reviews */}
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Pending Reviews</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-amber-700">{data.overview?.pendingReviews ?? 4}</span>
                    <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded font-mono font-semibold">Action Reqd</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Evaluations awaiting sign-off</span>
                </div>

                {/* 5. Upcoming Interviews */}
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Upcoming Interviews</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.overview?.upcomingInterviews ?? 3}</span>
                    <span className="text-[10px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-semibold border border-[#E2E8F0]/60">This Week</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Round 1 &amp; Board dinners</span>
                </div>

                {/* 6. Pending Follow-ups */}
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Pending Follow-ups</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#FF6B5B]">{data.overview?.pendingFollowUps ?? 2}</span>
                    <span className="text-[10px] text-[#FF6B5B] bg-[#FF6B5B]/10 px-1.5 py-0.5 rounded font-mono font-bold">Due</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Candidate feedback calls</span>
                </div>

                {/* 7. Completed Placements */}
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Completed Placements</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-emerald-700">{data.overview?.completedPlacements ?? 5}</span>
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-mono font-semibold">100% Retained</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Average book £3.8M</span>
                </div>
              </div>
            )}

            {/* MY RECRUITMENT PIPELINE */}
            {prefs.showPipeline && data.pipeline && (
              <div className="w-full bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-[#E2E8F0] gap-2">
                  <div>
                    <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                      My Recruitment Pipeline
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      7-stage active lateral conversion workflow for your assigned candidates.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#14213D] bg-[#F1F5F9] px-2.5 py-1 rounded font-semibold border border-[#E2E8F0] self-start sm:self-auto">
                    Total Pipeline: {Object.values(data.pipeline).reduce((acc, curr) => acc + curr.count, 0)} Candidates
                  </span>
                </div>

                {/* Pipeline Stages Stepper Navigation */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mt-4">
                  {[
                    { id: 'newlyAssigned', label: '1. Newly Assigned', count: data.pipeline.newlyAssigned.count },
                    { id: 'discovery', label: '2. Discovery', count: data.pipeline.discovery.count },
                    { id: 'anonymisedEvaluation', label: '3. Anonymised Eval', count: data.pipeline.anonymisedEvaluation.count },
                    { id: 'shortlisted', label: '4. Shortlisted', count: data.pipeline.shortlisted.count },
                    { id: 'interviewStage', label: '5. Interview Stage', count: data.pipeline.interviewStage.count },
                    { id: 'offerStage', label: '6. Offer Stage', count: data.pipeline.offerStage.count },
                    { id: 'completedPlacements', label: '7. Placements', count: data.pipeline.completedPlacements.count },
                  ].map((stage) => {
                    const isSelected = selectedPipelineStage === stage.id;
                    return (
                      <button
                        key={stage.id}
                        onClick={() => setSelectedPipelineStage(stage.id as typeof selectedPipelineStage)}
                        className={`p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between min-h-[64px] ${
                          isSelected
                            ? 'bg-[#14213D] border-[#14213D] text-white shadow-xs'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        <span className={`text-[11px] font-semibold truncate ${isSelected ? 'text-white' : 'text-[#64748B]'}`}>
                          {stage.label}
                        </span>
                        <div className="flex items-center justify-between mt-1">
                          <span className={`text-lg font-mono font-bold ${isSelected ? 'text-white' : 'text-[#14213D]'}`}>
                            {stage.count}
                          </span>
                          <span className={`text-[10px] font-mono ${isSelected ? 'text-white/80' : 'text-[#94A3B8]'}`}>
                            {stage.count === 1 ? 'candidate' : 'candidates'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Stage Candidates Cards */}
                <div className="mt-4 pt-3.5 border-t border-[#E2E8F0]">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-[#14213D]">
                      Active in Stage:{' '}
                      <span className="text-[#64748B] font-mono">
                        {data.pipeline[selectedPipelineStage].candidates.length} records
                      </span>
                    </span>
                    <button
                      onClick={() => onNavigateView('candidates')}
                      className="text-xs text-[#14213D] hover:underline font-semibold"
                    >
                      Open Candidate Directory &rarr;
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {data.pipeline[selectedPipelineStage].candidates.map((cand) => (
                      <div
                        key={cand.id}
                        className="bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0] hover:border-[#CBD5E1] transition flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-bold text-[#14213D]">{cand.ref}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#64748B] font-medium">
                              {cand.tier || cand.placedFirm || 'Tier-1'}
                            </span>
                          </div>
                          <div className="font-serif text-sm font-semibold text-[#14213D] mt-1.5 truncate">
                            {cand.practice}
                          </div>
                          <div className="text-xs text-[#64748B] mt-0.5">
                            {cand.seniority} &bull; {cand.placedDate ? `Placed ${cand.placedDate}` : `${cand.daysInStage ?? 5} days in stage`}
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                          <button
                            onClick={() => onNavigateView('candidates')}
                            className="text-[#14213D] font-medium hover:underline text-[11px]"
                          >
                            View Anonymised Brief
                          </button>
                          <button
                            onClick={() => onNavigateView('interviews')}
                            className="text-[#64748B] hover:text-[#14213D] text-[11px]"
                          >
                            Schedule Call &rarr;
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TWO-COLUMN SPLIT: MY TASKS & RECENT ACTIVITY */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* MY TASKS (7 COLS) */}
              {prefs.showTasks && (
                <div className="lg:col-span-7 bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <div>
                      <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                        My Priority Tasks
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Click checkboxes to mark tasks complete or update status.
                      </p>
                    </div>
                    <span className="text-xs font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#E2E8F0]">
                      {Object.values(tasksState).filter(Boolean).length} / {data.tasks?.length ?? 5} Done
                    </span>
                  </div>

                  <div className="divide-y divide-[#E2E8F0] mt-2">
                    {data.tasks?.map((tsk) => {
                      const isCompleted = tasksState[tsk.id] ?? tsk.completed;
                      const isToggling = togglingTaskId === tsk.id;
                      return (
                        <div
                          key={tsk.id}
                          className="py-3 flex items-start gap-3 hover:bg-[#F8FAFC] transition rounded-md px-1.5"
                        >
                          <input
                            type="checkbox"
                            checked={isCompleted}
                            disabled={isToggling}
                            onChange={() => handleToggleTask(tsk.id, isCompleted)}
                            className="mt-1 w-4 h-4 rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-xs font-semibold ${
                                  isCompleted ? 'line-through text-[#94A3B8]' : 'text-[#14213D]'
                                }`}
                              >
                                {tsk.title}
                              </span>
                              {tsk.priority === 'HIGH' && (
                                <span className="text-[10px] font-bold text-red-700 bg-red-100 px-1.5 py-0.2 rounded font-mono">
                                  HIGH
                                </span>
                              )}
                              {tsk.priority === 'MEDIUM' && (
                                <span className="text-[10px] font-medium text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded font-mono">
                                  MED
                                </span>
                              )}
                              {tsk.priority === 'LOW' && (
                                <span className="text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded font-mono">
                                  LOW
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[#64748B] mt-1 font-mono">
                              <span>Due: {tsk.deadline}</span>
                              {tsk.relatedRef && (
                                <>
                                  <span>&bull;</span>
                                  <span className="font-semibold text-[#14213D]">{tsk.relatedRef}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* RECENT ACTIVITY (5 COLS) */}
              {prefs.showRecentActivity && (
                <div className="lg:col-span-5 bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <div>
                      <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                        Recent Activity
                      </h2>
                      <p className="text-xs text-[#64748B]">Audited updates on your matters.</p>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-bold border border-emerald-200">
                      LIVE
                    </span>
                  </div>

                  <div className="space-y-3 mt-3.5">
                    {data.recentActivity?.map((act) => (
                      <div
                        key={act.id}
                        className="p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] transition text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                          <span className="font-mono text-[#94A3B8]">{act.timestamp}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] font-mono text-[#14213D] font-medium">
                            {act.badge}
                          </span>
                        </div>
                        <p className="font-medium text-[#14213D] mt-1 leading-snug">{act.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* -------------------------------------------------------------------- */}
        {/* B. SENIOR CONSULTANT DASHBOARD CONTENT                               */}
        {/* -------------------------------------------------------------------- */}
        {activeRole === 'SENIOR_CONSULTANT' && data && (
          <div className="flex flex-col gap-6">
            {/* MY PORTFOLIO METRICS */}
            {prefs.showMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Assigned Mandates</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.portfolio?.assignedMandates ?? 9}</span>
                    <span className="text-[10px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-semibold border border-[#E2E8F0]/60">Retained</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Lead portfolio oversight</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Candidate Pipeline</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.portfolio?.activeCandidatePipeline ?? 32}</span>
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-mono font-semibold">In Progress</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Vetted partners across teams</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Shortlists Under Review</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.portfolio?.shortlistsUnderReview ?? 7}</span>
                    <span className="text-[10px] text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded font-mono font-semibold">Active</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Law firm committee review</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Upcoming Interviews</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.portfolio?.upcomingInterviews ?? 6}</span>
                    <span className="text-[10px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-semibold border border-[#E2E8F0]/60">Scheduled</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">3 Round-Two &bull; 3 Dinners</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Pending Approvals</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-amber-700">
                      {(data.portfolio?.pendingApprovals ?? 4) - approvedIds.size > 0
                        ? (data.portfolio?.pendingApprovals ?? 4) - approvedIds.size
                        : 0}
                    </span>
                    <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded font-mono font-semibold">Action Reqd</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Requires your sign-off</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Completed Placements</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-emerald-700">{data.portfolio?.completedPlacements ?? 14}</span>
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-mono font-semibold">YTD</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">£47.6M portable revenue</span>
                </div>
              </div>
            )}

            {/* REVIEW & APPROVAL CENTRE */}
            {prefs.showReviewCentre && (
              <div className="w-full bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <div>
                    <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                      Review &amp; Approval Centre
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Shortlists, evaluations, and consent requests requiring Senior Consultant authorization.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-amber-800 bg-amber-100 px-2 py-0.5 rounded font-semibold border border-amber-200">
                    Pending: {data.reviewApprovalCentre?.filter((a) => !approvedIds.has(a.id)).length ?? 3}
                  </span>
                </div>

                <div className="divide-y divide-[#E2E8F0] mt-3">
                  {data.reviewApprovalCentre?.map((item) => {
                    const isApproved = approvedIds.has(item.id) || item.status === 'APPROVED';
                    return (
                      <div key={item.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#14213D]">{item.type}</span>
                            <span className="font-mono text-[11px] text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded border border-[#E2E8F0]">
                              Candidate: {item.candidateRef}
                            </span>
                            <span className="font-mono text-[11px] text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded border border-[#E2E8F0]">
                              Mandate: {item.mandateRef}
                            </span>
                            <span className="text-[11px] text-[#94A3B8]">Submitted by {item.submittedBy} &bull; {item.submittedDate}</span>
                          </div>
                          <p className="text-xs text-[#64748B] mt-1 leading-snug">{item.summary}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                          {isApproved ? (
                            <span className="px-3 py-1 rounded bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                              &check; Approved
                            </span>
                          ) : (
                            <>
                              <button
                                onClick={() => handleApprove(item.id)}
                                className="px-3 py-1.5 bg-[#14213D] hover:bg-[#000A24] text-white rounded text-xs font-semibold transition cursor-pointer"
                              >
                                Authorize Sign-off
                              </button>
                              <button
                                onClick={() => onNavigateView('candidates')}
                                className="px-3 py-1.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] rounded text-xs font-medium transition cursor-pointer"
                              >
                                View Dossier
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TEAM OVERVIEW & WORKLOADS */}
            {prefs.showTeamOverview && data.teamOverview && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* RECRUITER WORKLOADS (7 COLS) */}
                <div className="lg:col-span-7 bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <div>
                      <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                        Team Overview &amp; Recruiter Workloads
                      </h2>
                      <p className="text-xs text-[#64748B]">Capacity tracking across assigned lateral practice leads.</p>
                    </div>
                    <span className="text-xs font-mono text-[#14213D] bg-[#F1F5F9] px-2 py-0.5 rounded font-semibold border border-[#E2E8F0]">
                      {data.teamOverview.recruiterWorkloads.length} Leads Active
                    </span>
                  </div>

                  <div className="overflow-x-auto mt-3 border border-[#E2E8F0] rounded-lg">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#F1F5F9] text-[#64748B] uppercase tracking-wider text-[11px] font-semibold border-b border-[#E2E8F0]">
                          <th className="py-2.5 px-3">Recruiter Lead</th>
                          <th className="py-2.5 px-3 text-center">Active Mandates</th>
                          <th className="py-2.5 px-3 text-center">Candidates</th>
                          <th className="py-2.5 px-3 text-right">Capacity</th>
                          <th className="py-2.5 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {data.teamOverview.recruiterWorkloads.map((r, idx) => (
                          <tr key={idx} className="hover:bg-[#F8FAFC] transition">
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-[#14213D]">{r.recruiterName}</div>
                              <div className="text-[11px] text-[#64748B]">{r.title}</div>
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-[#14213D]">
                              {r.activeMandates}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-[#14213D]">
                              {r.activeCandidates}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#14213D]">
                              {r.capacity}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                r.status === 'Normal' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                              }`}>
                                {r.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* PERFORMANCE INSIGHTS (5 COLS) */}
                {prefs.showPerformance && data.performanceInsights && (
                  <div className="lg:col-span-5 bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                        <div>
                          <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                            Performance Insights
                          </h2>
                          <p className="text-xs text-[#64748B]">Placement trajectory &amp; conversion metrics.</p>
                        </div>
                        <span className="text-xs font-mono text-[#14213D] bg-[#F1F5F9] px-2 py-0.5 rounded font-semibold border border-[#E2E8F0]">
                          Q3 / Q4 2026
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-3.5">
                        <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                          <span className="text-[10px] uppercase font-semibold text-[#64748B]">Quarterly Placements</span>
                          <div className="font-mono text-xl font-bold text-[#14213D] mt-1">
                            {data.performanceInsights.quarterlyPlacements}
                          </div>
                          <span className="text-[11px] text-emerald-700 font-medium">Target Progress: {data.performanceInsights.targetProgress}</span>
                        </div>

                        <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                          <span className="text-[10px] uppercase font-semibold text-[#64748B]">Average Cycle</span>
                          <div className="font-mono text-xl font-bold text-[#14213D] mt-1">
                            {data.performanceInsights.avgCycleDays} Days
                          </div>
                          <span className="text-[11px] text-[#64748B]">From brief to offer</span>
                        </div>

                        <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                          <span className="text-[10px] uppercase font-semibold text-[#64748B]">Pipeline Conversion</span>
                          <div className="font-mono text-xl font-bold text-[#14213D] mt-1">
                            {data.performanceInsights.candidateConversionRate}
                          </div>
                          <span className="text-[11px] text-emerald-700 font-medium">+4.2% vs benchmark</span>
                        </div>

                        <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                          <span className="text-[10px] uppercase font-semibold text-[#64748B]">365-Day Retention</span>
                          <div className="font-mono text-xl font-bold text-[#14213D] mt-1">
                            {data.performanceInsights.retentionRate365}
                          </div>
                          <span className="text-[11px] text-[#64748B]">Partner integration</span>
                        </div>
                      </div>

                      <div className="mt-3.5 p-2.5 rounded bg-[#F1F5F9] text-xs text-[#14213D] border border-[#E2E8F0]/80">
                        <span className="font-semibold">Top Performing Practice: </span>
                        <span>{data.performanceInsights.topPractice}</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                      <span className="text-[#64748B]">Comprehensive Placement Model</span>
                      <button
                        onClick={() => onNavigateView('analytics')}
                        className="font-semibold text-[#14213D] hover:underline"
                      >
                        Open Analytics Suite &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* -------------------------------------------------------------------- */}
        {/* C. CONSULTANT DASHBOARD CONTENT                                      */}
        {/* -------------------------------------------------------------------- */}
        {activeRole === 'CONSULTANT' && data && (
          <div className="flex flex-col gap-6">
            {/* MY WORKSPACE METRICS */}
            {prefs.showMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Assigned Candidates</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.workspace?.assignedCandidates ?? 12}</span>
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-mono font-semibold">Active</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Personal portfolio load</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Assigned Mandates</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.workspace?.assignedMandates ?? 4}</span>
                    <span className="text-[10px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-semibold border border-[#E2E8F0]/60">Retained</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Supporting senior leads</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Active Shortlists</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.workspace?.activeShortlists ?? 3}</span>
                    <span className="text-[10px] text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded font-mono font-semibold">Compiled</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Submitted to committee</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Pending Assessments</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-amber-700">{data.workspace?.pendingAssessments ?? 5}</span>
                    <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded font-mono font-semibold">Due Today</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">PQE &amp; book validation</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Upcoming Interviews</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#14213D]">{data.workspace?.upcomingInterviews ?? 2}</span>
                    <span className="text-[10px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-semibold border border-[#E2E8F0]/60">Coordination</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Confirmed partner panels</span>
                </div>

                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Follow-up Reminders</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono text-2xl font-bold text-[#FF6B5B]">{data.workspace?.pendingFollowUps ?? 4}</span>
                    <span className="text-[10px] text-[#FF6B5B] bg-[#FF6B5B]/10 px-1.5 py-0.5 rounded font-mono font-bold">Priority</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] mt-1 leading-snug">Candidate engagement</span>
                </div>
              </div>
            )}

            {/* TWO-COLUMN SPLIT: DAILY TASKS & ACTIVITY */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* DAILY TASKS (7 COLS) */}
              {prefs.showTasks && (
                <div className="lg:col-span-7 bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <div>
                      <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                        My Daily Tasks &amp; Coordination
                      </h2>
                      <p className="text-xs text-[#64748B]">Click checkboxes to record progress.</p>
                    </div>
                    <span className="text-xs font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#E2E8F0]">
                      {Object.values(tasksState).filter(Boolean).length} / {data.dailyTasks?.length ?? 5} Done
                    </span>
                  </div>

                  <div className="divide-y divide-[#E2E8F0] mt-2">
                    {data.dailyTasks?.map((tsk) => {
                      const isCompleted = tasksState[tsk.id] ?? tsk.completed;
                      const isToggling = togglingTaskId === tsk.id;
                      return (
                        <div
                          key={tsk.id}
                          className="py-3 flex items-start gap-3 hover:bg-[#F8FAFC] transition rounded-md px-1.5"
                        >
                          <input
                            type="checkbox"
                            checked={isCompleted}
                            disabled={isToggling}
                            onChange={() => handleToggleTask(tsk.id, isCompleted)}
                            className="mt-1 w-4 h-4 rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-xs font-semibold ${
                                  isCompleted ? 'line-through text-[#94A3B8]' : 'text-[#14213D]'
                                }`}
                              >
                                {tsk.title}
                              </span>
                              {tsk.priority === 'HIGH' && (
                                <span className="text-[10px] font-bold text-red-700 bg-red-100 px-1.5 py-0.2 rounded font-mono">
                                  HIGH
                                </span>
                              )}
                              {tsk.priority === 'MEDIUM' && (
                                <span className="text-[10px] font-medium text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded font-mono">
                                  MED
                                </span>
                              )}
                              {tsk.priority === 'LOW' && (
                                <span className="text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded font-mono">
                                  LOW
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[#64748B] mt-1 font-mono">
                              <span>Due: {tsk.deadline}</span>
                              {tsk.relatedRef && (
                                <>
                                  <span>&bull;</span>
                                  <span className="font-semibold text-[#14213D]">{tsk.relatedRef}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* RECENT ACTIVITY (5 COLS) */}
              {prefs.showRecentActivity && (
                <div className="lg:col-span-5 bg-white rounded-lg p-4 sm:p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <div>
                      <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D]">
                        My Activity Log
                      </h2>
                      <p className="text-xs text-[#64748B]">Personal candidate &amp; mandate actions.</p>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-bold border border-emerald-200">
                      SAVED
                    </span>
                  </div>

                  <div className="space-y-3 mt-3.5">
                    {data.activity?.map((act) => (
                      <div
                        key={act.id}
                        className="p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] transition text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                          <span className="font-mono text-[#94A3B8]">{act.time}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] font-mono text-[#14213D] font-medium">
                            {act.badge}
                          </span>
                        </div>
                        <p className="font-medium text-[#14213D] mt-1 leading-snug">{act.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* SUPER_ADMIN DASHBOARD CONTENT                                        */}
        {/* ==================================================================== */}
        {activeRole === 'SUPER_ADMIN' && data && (
          <div className="flex flex-col gap-6">
            {/* GOVERNANCE SUMMARY METRICS */}
            {prefs.showMetrics && data.governanceSummary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Total Users</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.governanceSummary.totalUsers}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">{data.governanceSummary.activeUsers} Active</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">{data.governanceSummary.suspendedUsers} Suspended</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Law Firms</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.governanceSummary.totalFirms}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Verified</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Tier-1 &amp; Silver Circle</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Active Mandates</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.governanceSummary.activeMandates}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Live</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Across all client firms</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Candidate Pool</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.governanceSummary.totalCandidates}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Mapped</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Pre-cleared lateral talent</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Placements</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.governanceSummary.completedPlacements}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Completed</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">With 365-day check-ins</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Audit Trail</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">VERIFIED</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">HMAC-SHA256</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Merkle chain intact</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">System Health</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">OPTIMAL</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">99.98%</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">AES-256-GCM Active</span>
                </div>
              </div>
            )}

            {/* SECURITY ALERTS & RECENT GOVERNANCE ACTIVITY */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <h3 className="font-serif text-base font-bold text-[#14213D]">Security &amp; Operational Alerts</h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    PROTECTED
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {(data.securityAlerts || []).map((alert) => (
                    <div key={alert.id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#14213D]">{alert.type}</span>
                          <span className="text-[10px] font-mono text-[#64748B]">{alert.timestamp}</span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">{alert.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-2 bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <div>
                    <h3 className="font-serif text-base font-bold text-[#14213D]">Platform Cryptographic Audit Trail</h3>
                    <p className="text-xs text-[#64748B]">Real-time immutable audit records with cryptographic verification</p>
                  </div>
                  <Link href="/admin" className="text-xs font-semibold text-[#14213D] hover:underline font-mono">
                    Open Full Log &rarr;
                  </Link>
                </div>
                <div className="mt-3.5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[10px] font-mono uppercase text-[#64748B] bg-[#F8FAFC]">
                        <th className="py-2 px-3">Timestamp</th>
                        <th className="py-2 px-3">Action</th>
                        <th className="py-2 px-3">User / Principal</th>
                        <th className="py-2 px-3">Resource</th>
                        <th className="py-2 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {(data.recentActivities || []).map((act) => (
                        <tr key={act.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 px-3 font-mono text-[11px] text-[#64748B] whitespace-nowrap">{act.timestamp}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#14213D]">{act.action}</td>
                          <td className="py-2.5 px-3 font-mono text-[#64748B] text-[11px]">{act.userEmail}</td>
                          <td className="py-2.5 px-3 font-mono text-[#64748B] text-[11px]">{act.resource}</td>
                          <td className="py-2.5 px-3 text-right">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {act.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* PLATFORM_ADMIN DASHBOARD CONTENT                                     */}
        {/* ==================================================================== */}
        {activeRole === 'PLATFORM_ADMIN' && data && (
          <div className="flex flex-col gap-6">
            {/* PLATFORM SUMMARY METRICS */}
            {prefs.showMetrics && data.platformSummary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Platform Users</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.platformSummary.totalUsers}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">+{data.platformSummary.newUsersThisMonth} new</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">{data.platformSummary.activeAccounts} active / {data.platformSummary.inactiveAccounts} inactive</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Firm Registrations</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.platformSummary.firmRegistrations}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Institutional</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Law firm partners &amp; hiring teams</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Active Mandates</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.platformSummary.activeMandates}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">In Pipeline</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">{data.platformSummary.completedMandates} completed</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Candidate Registrations</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.platformSummary.candidateRegistrations}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Partners</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Confidential representation</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Security &amp; MFA</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">ENFORCED</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">100%</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Multi-factor required</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">System Status</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">{data.platformSummary.systemStatus}</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">Live</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">All subsystems online</span>
                </div>
              </div>
            )}

            {/* PENDING ACTIONS & RECENT ACTIVITY */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <h3 className="font-serif text-base font-bold text-[#14213D]">Pending Administrative Actions</h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    {(data.pendingActions || []).length} PENDING
                  </span>
                </div>
                <div className="mt-3.5 space-y-2.5">
                  {(data.pendingActions || []).map((action) => (
                    <div key={action.id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#14213D]">{action.title}</span>
                          <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase ${
                            action.priority === 'HIGH' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}>
                            {action.priority}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#64748B] font-mono">{action.type} &bull; {action.date}</span>
                      </div>
                      <Link href="/admin" className="px-2.5 py-1 text-xs font-semibold rounded bg-[#14213D] text-white hover:bg-[#000A24] transition">
                        Review
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <h3 className="font-serif text-base font-bold text-[#14213D]">Recent Administrative Activity</h3>
                  <Link href="/admin" className="text-xs font-semibold text-[#14213D] hover:underline font-mono">
                    View Audit &rarr;
                  </Link>
                </div>
                <div className="mt-3.5 space-y-2.5">
                  {(data.recentAdminActivities || []).map((act) => (
                    <div key={act.id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-[#14213D]">{act.title}</p>
                        <span className="text-[10px] font-mono text-[#64748B]">{act.timestamp}</span>
                      </div>
                      <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#14213D]">
                        {act.badge}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* RESEARCH_ANALYST DASHBOARD CONTENT                                   */}
        {/* ==================================================================== */}
        {activeRole === 'RESEARCH_ANALYST' && data && (
          <div className="flex flex-col gap-6">
            {/* RESEARCH METRICS */}
            {prefs.showMetrics && data.researchMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Firms Researched</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.researchMetrics.totalFirmsResearched}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Mapped</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">{data.researchMetrics.firmsAwaitingResearch} awaiting research</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Talent Pool Mapped</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.researchMetrics.candidateTalentPoolMapped}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Partners</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Verified partner profiles</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Market Coverage</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.researchMetrics.marketMappingCoveragePct}%</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Coverage</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Top-50 London &amp; National firms</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Taxonomy Practices</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.researchMetrics.totalTaxonomyPracticeAreas}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Standardized</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">SRA practice categories</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Active Tasks</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{(data.pendingResearchTasks || []).length}</span>
                    <span className="text-[11px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-mono font-medium">In Queue</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Priority research deliverables</span>
                </div>
              </div>
            )}

            {/* PRACTICE AREA DISTRIBUTION & SECTOR INSIGHTS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <h3 className="font-serif text-base font-bold text-[#14213D] pb-3 border-b border-[#E2E8F0]">
                  Practice Area Distribution
                </h3>
                <div className="mt-4 space-y-3">
                  {(data.practiceAreaDistribution || []).map((item) => (
                    <div key={item.practice}>
                      <div className="flex justify-between text-xs font-medium mb-1">
                        <span className="text-[#14213D]">{item.practice}</span>
                        <span className="text-[#64748B] font-mono">{item.count} ({item.sharePct}%)</span>
                      </div>
                      <div className="w-full bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#14213D] h-2 rounded-full"
                          style={{ width: `${item.sharePct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <h3 className="font-serif text-base font-bold text-[#14213D] pb-3 border-b border-[#E2E8F0]">
                  Sector Demand Insights
                </h3>
                <div className="mt-4 space-y-3">
                  {(data.sectorInsights || []).map((sec) => (
                    <div key={sec.sector} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#14213D]">{sec.sector}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          {sec.firmDemand}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] font-mono mt-1 block">
                        {sec.candidateCount} partner candidates tracked
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                  <h3 className="font-serif text-base font-bold text-[#14213D]">Research Task Queue</h3>
                  <span className="text-[10px] font-mono text-[#64748B]">Persistent State</span>
                </div>
                <div className="mt-4 space-y-2.5">
                  {(data.pendingResearchTasks || []).map((task) => (
                    <div key={task.id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={tasksState[task.id] ?? task.completed}
                        onChange={() => handleToggleTask(task.id, tasksState[task.id] ?? task.completed)}
                        className="mt-1 rounded border-[#CBD5E1] text-[#14213D] focus:ring-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-medium ${tasksState[task.id] ?? task.completed ? 'line-through text-[#94A3B8]' : 'text-[#14213D]'}`}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-[#64748B]">
                          <span>{task.targetEntity}</span>
                          <span>&bull;</span>
                          <span>Due {task.deadline}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* ACCOUNT_MANAGER DASHBOARD CONTENT                                    */}
        {/* ==================================================================== */}
        {activeRole === 'ACCOUNT_MANAGER' && data && (
          <div className="flex flex-col gap-6">
            {/* RELATIONSHIP METRICS */}
            {prefs.showMetrics && data.relationshipMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Managed Law Firms</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.relationshipMetrics.managedFirmsCount}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Active</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Tier-1 &amp; Silver Circle accounts</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Client Mandates</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.relationshipMetrics.activeClientMandatesCount}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Live</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Active lateral searches</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Placements Completed</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.relationshipMetrics.completedPlacementsCount}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Placed</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Lateral partners placed</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Check-in Milestones</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.relationshipMetrics.pendingMilestonesCount}</span>
                    <span className="text-[11px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-mono font-medium">Scheduled</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">30, 90, 180, 365-day reviews</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Client Retention Rate</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-emerald-700">{data.relationshipMetrics.clientRetentionRatePct}%</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Retained</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Multi-year search relationships</span>
                </div>
              </div>
            )}

            {/* LAW FIRM CLIENT ACCOUNTS & POST-PLACEMENT MILESTONES */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <h3 className="font-serif text-base font-bold text-[#14213D]">Law Firm Client Accounts</h3>
                  <span className="text-[10px] font-mono text-[#64748B]">Institutional Clients</span>
                </div>
                <div className="mt-3.5 space-y-3">
                  {(data.clientAccounts || []).map((client) => (
                    <div key={client.id} className="p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#14213D]">{client.firmName}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white border border-[#E2E8F0] text-[#64748B]">
                            {client.tier}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-[11px] text-[#64748B] font-mono">
                          <span>{client.activeMandates} active mandates</span>
                          <span>&bull;</span>
                          <span>{client.placedPartners} placed partners</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {client.healthStatus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <div>
                    <h3 className="font-serif text-base font-bold text-[#14213D]">Post-Placement Check-In Milestones</h3>
                    <p className="text-xs text-[#64748B]">30 / 90 / 180 / 365-day placement integration audits</p>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]">
                    365-DAY CARE
                  </span>
                </div>
                <div className="mt-3.5 space-y-3">
                  {(data.postPlacementMilestones || []).map((ms) => (
                    <div key={ms.id} className="p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#14213D]">{ms.candidateRef} &bull; {ms.firmName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                          {ms.milestone}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#64748B] font-mono">
                        <span>Scheduled: {ms.scheduledDate}</span>
                        <span className="text-emerald-700 font-semibold">Run Rate: {ms.runRate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* FIRM_USER DASHBOARD CONTENT (STRICT FIRM DATA ISOLATION)             */}
        {/* ==================================================================== */}
        {activeRole === 'FIRM_USER' && data && (
          <div className="flex flex-col gap-6">
            {data.firmProfile && (
              <div className="bg-[#14213D] text-white rounded-lg p-5 border border-[#233554] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-400 text-[#14213D] font-mono">
                      {data.firmProfile.tier}
                    </span>
                    <span className="text-xs text-white/70 font-mono">HQ: {data.firmProfile.headquarters}</span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-white mt-1">
                    {data.firmProfile.name} &bull; Hiring Committee Portal
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    {data.firmProfile.practiceStrengths.map((st) => (
                      <span key={st} className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white/90 border border-white/20 font-mono">
                        {st}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono text-white/70 uppercase">Confidential Protocol</span>
                  <div className="text-sm font-semibold text-emerald-400 mt-0.5">Staged Candidate Disclosure Active</div>
                </div>
              </div>
            )}

            {/* HIRING METRICS */}
            {prefs.showMetrics && data.hiringMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Our Active Mandates</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.hiringMetrics.activeMandatesCount}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">In Search</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Exclusively retained</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Candidates Under Review</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.hiringMetrics.candidatesUnderReviewCount}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Shortlisted</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Anonymised partner profiles</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Scheduled Interviews</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.hiringMetrics.scheduledInterviewsCount}</span>
                    <span className="text-[11px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-mono font-medium">Committee</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Stage 2 &amp; Stage 3 meetings</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Staged Disclosure</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">PROTECTED</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">NDA Enforced</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">No unconsented disclosure</span>
                </div>
              </div>
            )}

            {/* ANONYMISED CANDIDATE SHORTLISTS */}
            <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                <div>
                  <h3 className="font-serif text-base font-bold text-[#14213D]">Anonymised Candidate Shortlist Roster</h3>
                  <p className="text-xs text-[#64748B]">Profiles presented under strict Stage-1 anonymised representation</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0] font-semibold">
                  {(data.candidateShortlists || []).length} CANDIDATES
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                {(data.candidateShortlists || []).map((cand) => (
                  <div key={cand.candidateRef} className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#14213D]">{cand.candidateRef}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-white border border-[#E2E8F0] text-[#64748B]">
                            {cand.seniority} &bull; {cand.pqeYears} yrs PQE
                          </span>
                        </div>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                          {cand.committeeStage}
                        </span>
                      </div>
                      <p className="text-xs text-[#334155] mt-2.5 leading-relaxed italic bg-white p-2.5 rounded border border-[#E2E8F0]">
                        &ldquo;{cand.anonymisedSummary}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                        {cand.practiceAreas.map((pa) => (
                          <span key={pa} className="text-[10px] px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] font-medium border border-[#E2E8F0]">
                            {pa}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#E2E8F0] text-[11px] font-mono text-[#64748B]">
                      <span>Mandate: {cand.mandateTitle}</span>
                      <span className="text-emerald-700 font-semibold">{cand.matchScore}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* CANDIDATE DASHBOARD CONTENT (STRICT CANDIDATE DATA ISOLATION)        */}
        {/* ==================================================================== */}
        {activeRole === 'CANDIDATE' && data && (
          <div className="flex flex-col gap-6">
            {/* PORTAL METRICS */}
            {prefs.showMetrics && data.portalMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Profile Completeness</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.portalMetrics.profileCompletenessPct}%</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Complete</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Verified partner representation</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Anonymised Profile Views</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.portalMetrics.profileViewsCount}</span>
                    <span className="text-[11px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-mono font-medium">Firms</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Logged in access audit trail</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Active Opportunities</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.portalMetrics.activeOpportunitiesCount}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Matches</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Retained partner searches</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Identity Privacy</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">PROTECTED</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">100% Blind</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">No identity shared without consent</span>
                </div>
              </div>
            )}

            {/* MY ANONYMISED PROFILE & CONSENT REQUESTS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {data.myProfile && (
                <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <div>
                      <h3 className="font-serif text-base font-bold text-[#14213D]">Confidential Partner Profile</h3>
                      <p className="text-xs text-[#64748B]">How your profile is presented to hiring committees</p>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#14213D] text-white">
                      {data.myProfile.referenceId}
                    </span>
                  </div>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                      <span className="text-[10px] uppercase font-mono text-[#64748B] block mb-1">Anonymised Summary</span>
                      <p className="text-[#14213D] italic leading-relaxed">&ldquo;{data.myProfile.anonymisedSummary}&rdquo;</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[10px] uppercase font-mono text-[#64748B] block">Seniority &amp; Experience</span>
                        <span className="font-semibold text-[#14213D]">{data.myProfile.seniority} ({data.myProfile.pqeYears} yrs PQE)</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-mono text-[#64748B] block">Current Firm Tier</span>
                        <span className="font-semibold text-[#14213D]">{data.myProfile.currentFirmTier}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-mono text-[#64748B] block">Primary Location</span>
                        <span className="font-semibold text-[#14213D]">{data.myProfile.primaryLocation}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-mono text-[#64748B] block">Mobility Status</span>
                        <span className="font-semibold text-[#14213D]">{data.myProfile.mobility}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-mono text-[#64748B] block mb-1">Practice Areas</span>
                      <div className="flex flex-wrap gap-1.5">
                        {data.myProfile.practiceAreas.map((pa) => (
                          <span key={pa} className="text-[10px] px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] font-mono border border-[#E2E8F0]">
                            {pa}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-6">
                <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <h3 className="font-serif text-base font-bold text-[#14213D]">Pending Disclosure Authorizations</h3>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      DPDP 2023 PROTECTED
                    </span>
                  </div>
                  <div className="mt-3.5 space-y-2.5">
                    {(data.pendingConsentRequests || []).length === 0 ? (
                      <p className="text-xs text-[#64748B] italic">No pending authorization requests at this time.</p>
                    ) : (
                      (data.pendingConsentRequests || []).map((req) => (
                        <div key={req.id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#14213D]">{req.firmTier} &bull; {req.practiceArea}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                              {req.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B] mt-1">{req.purpose}</p>
                          <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-[#E2E8F0]">
                            <span className="text-[10px] font-mono text-[#94A3B8]">Requested: {req.requestedAt}</span>
                            <div className="flex gap-2">
                              <button className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-700 text-white transition">
                                Authorize
                              </button>
                              <button className="px-2.5 py-1 text-xs font-semibold rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#64748B] transition border border-[#E2E8F0]">
                                Decline
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <h3 className="font-serif text-base font-bold text-[#14213D]">Who Viewed My Anonymised Profile</h3>
                    <span className="text-[10px] font-mono text-[#64748B]">Audited Access</span>
                  </div>
                  <div className="mt-3.5 space-y-2.5">
                    {(data.profileAccessEvents || []).map((ev) => (
                      <div key={ev.id} className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                        <div>
                          <span className="text-xs font-semibold text-[#14213D]">{ev.viewingFirmTier}</span>
                          <span className="text-[11px] text-[#64748B] block">{ev.context} ({ev.practiceAreaViewed})</span>
                        </div>
                        <span className="text-[10px] font-mono text-[#94A3B8]">{ev.viewedAt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* COMPLIANCE_OFFICER DASHBOARD CONTENT                                 */}
        {/* ==================================================================== */}
        {activeRole === 'COMPLIANCE_OFFICER' && data && (
          <div className="flex flex-col gap-6">
            {/* COMPLIANCE METRICS */}
            {prefs.showMetrics && data.complianceMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3.5">
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">DPDP Consents</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.complianceMetrics.totalConsentRecords}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">{data.complianceMetrics.activeConsents} Active</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Digital Personal Data Protection</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Conflict Checks</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.complianceMetrics.totalConflictChecks}</span>
                    <span className="text-[11px] text-[#14213D] bg-[#F1F5F9] px-1.5 py-0.5 rounded font-mono font-medium">Logged</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">{data.complianceMetrics.clearedConflictChecks} cleared by committee</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Adverse Conflicts</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-amber-700">{data.complianceMetrics.potentialAdverseConflicts}</span>
                    <span className="text-[11px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-mono font-medium">Screened</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">SRA Chapter 3 adverse risk</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Ethical Walls</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-[#14213D]">{data.complianceMetrics.ethicalWallsRequired}</span>
                    <span className="text-[11px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded font-mono font-medium">Ring-Fenced</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">Information barriers active</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">Audit Chain Integrity</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">VERIFIED</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">Merkle Intact</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">HMAC-SHA256 authenticated</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">DPDP Breaches</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-2xl font-bold text-emerald-700">{data.complianceMetrics.dpdpBreachIncidentsActive}</span>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-medium">Zero Breaches</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">72-hour notice window active</span>
                </div>
                <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs flex flex-col justify-between min-h-[96px]">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">SRA Compliance</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-serif text-lg font-bold text-emerald-700">CERTIFIED</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono font-semibold">100%</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1">SRA Standards &amp; Regulations</span>
                </div>
              </div>
            )}

            {/* LATERAL CONFLICT CLEARANCE REGISTER & ETHICAL WALLS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                  <div>
                    <h3 className="font-serif text-base font-bold text-[#14213D]">SRA Lateral Conflict Clearance Register</h3>
                    <p className="text-xs text-[#64748B]">Audited pre-placement conflict checks with adverse party screening</p>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]">
                    {(data.conflictChecksRegister || []).length} REGISTERED
                  </span>
                </div>
                <div className="mt-3.5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[10px] font-mono uppercase text-[#64748B] bg-[#F8FAFC]">
                        <th className="py-2 px-3">Ref Code</th>
                        <th className="py-2 px-3">Candidate Ref</th>
                        <th className="py-2 px-3">Practice Area</th>
                        <th className="py-2 px-3">Adverse Parties</th>
                        <th className="py-2 px-3">Ethical Wall</th>
                        <th className="py-2 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {(data.conflictChecksRegister || []).map((check) => (
                        <tr key={check.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 px-3 font-mono text-[11px] font-bold text-[#14213D]">{check.referenceCode}</td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-[#64748B]">{check.candidateRef}</td>
                          <td className="py-2.5 px-3 font-medium text-[#14213D]">{check.practiceArea}</td>
                          <td className="py-2.5 px-3 text-[11px] text-[#64748B]">
                            {check.adverseParties.length > 0 ? check.adverseParties.join(', ') : 'None Identified'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              check.ethicalWallRequired ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-gray-50 text-gray-600'
                            }`}>
                              {check.ethicalWallRequired ? 'REQUIRED' : 'NONE'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              check.status === 'CLEARED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                              check.status === 'ADVERSE_IDENTIFIED' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                              'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {check.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col gap-6">
                <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0]">
                    <h3 className="font-serif text-base font-bold text-[#14213D]">Ring-Fenced Ethical Walls</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-bold">
                      {(data.activeEthicalWalls || []).length} ACTIVE
                    </span>
                  </div>
                  <div className="mt-3.5 space-y-3">
                    {(data.activeEthicalWalls || []).map((wall) => (
                      <div key={wall.id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#14213D]">{wall.referenceCode}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white border border-[#E2E8F0] text-[#64748B]">
                            {wall.practiceArea}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-1">{wall.protocol}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {wall.ringFencedMatters.map((m) => (
                            <span key={m} className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-50 text-purple-800 border border-purple-200">
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-lg p-5 border border-[#E2E8F0] shadow-sm">
                  <h3 className="font-serif text-base font-bold text-[#14213D] pb-3 border-b border-[#E2E8F0]">
                    DPDP 2023 Statutory Governance
                  </h3>
                  <div className="mt-3.5 space-y-2.5 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#64748B]">Active Data Retention Schedules</span>
                      <span className="font-mono font-bold text-[#14213D]">{data.dpdpGovernance?.activeRetentionSchedules || 12} Active</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#64748B]">Automated Sweeps Conducted</span>
                      <span className="font-mono font-bold text-[#14213D]">{data.dpdpGovernance?.sweepsConducted || 48} Completed</span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#64748B]">Statutory 72h Breach Countdown</span>
                      <span className="font-mono font-bold text-emerald-700">{data.dpdpGovernance?.breach72hCountdown || '0 Active (Compliant)'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------------------- */}
        {/* D. ACTIVE MANDATES PIPELINE TABLE (RECRUITER / ADVISORY ROLES ONLY)   */}
        {/* -------------------------------------------------------------------- */}
        {prefs.showMandatesTable && ['RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT', 'PLATFORM_ADMIN', 'SUPER_ADMIN', 'COMPLIANCE_OFFICER'].includes(activeRole) && (
          <div className="w-full bg-white rounded-lg p-3.5 sm:p-5 border border-[#E2E8F0] shadow-sm min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-[#E2E8F0] gap-3">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 className="font-serif text-base sm:text-lg font-bold text-[#14213D] leading-snug break-words">
                  Active Partner Mandates Pipeline
                </h2>
                <span className="text-[11px] font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#E2E8F0]/60 whitespace-nowrap shrink-0">
                  {mandatesTotal !== undefined ? `${mandates.length} Shown / ${mandatesTotal} Total` : `${mandates.length} Shown`}
                </span>
              </div>
              <div className="flex items-center self-start sm:self-auto shrink-0 w-full sm:w-auto">
                <button
                  onClick={() => onNavigateView('mandates')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-semibold text-[#14213D] transition border border-[#E2E8F0]/60 whitespace-nowrap shadow-2xs w-full sm:w-auto cursor-pointer"
                >
                  <span>View All Mandates</span>
                  <span>&rarr;</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto mt-3.5 border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-left text-xs border-collapse min-w-[760px] lg:min-w-0">
                <thead>
                  <tr className="bg-[#F1F5F9] text-[#64748B] uppercase tracking-wider text-[11px] font-semibold border-b border-[#E2E8F0]">
                    <th className="py-2.5 px-3 rounded-tl whitespace-nowrap w-[120px]">Mandate Ref</th>
                    <th className="py-2.5 px-3 whitespace-nowrap min-w-[200px]">Target Practice</th>
                    <th className="py-2.5 px-3 whitespace-nowrap w-[130px]">Client Firm Tier</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap w-[120px]">Required Book</th>
                    <th className="py-2.5 px-3 text-center whitespace-nowrap w-[85px]">Candidates</th>
                    <th className="py-2.5 px-3 whitespace-nowrap w-[130px]">Current Stage</th>
                    <th className="py-2.5 px-3 rounded-tr text-right whitespace-nowrap w-[130px]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {mandates.map((mnd) => (
                    <tr key={mnd.ref} className="hover:bg-[#F8FAFC] transition">
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#14213D] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${mnd.dot} shrink-0`} />
                          <span>{mnd.ref}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#14213D]">{mnd.practice}</div>
                        <div className="text-[11px] text-[#64748B]">{mnd.sub}</div>
                      </td>
                      <td className="py-2.5 px-3 text-[#64748B]">{mnd.tier}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#14213D] font-medium">{mnd.book}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-[#14213D]">{mnd.candidatesCount}</td>
                      <td className="py-2.5 px-3 text-[#64748B]">
                        <span className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] text-[11px] border border-[#E2E8F0]">
                          {mnd.stage}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${mnd.statusClass}`}>
                          {mnd.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
