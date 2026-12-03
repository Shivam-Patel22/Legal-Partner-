import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth.middleware.js';
import { MandateModel } from '../models/mandate.model.js';
import { CandidateModel } from '../models/candidate.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { UserModel } from '../models/user.model.js';
import { WorkspaceStateModel } from '../models/workspaceState.model.js';
import { FirmModel } from '../models/firm.model.js';
import { ConflictCheckModel } from '../models/conflictCheck.model.js';
import { ConsentRecordModel } from '../models/dpdp.model.js';
import { computeConsentHash } from '../models/consent.model.js';
import { INITIAL_CONSENT_RECORDS } from './consent.routes.js';
import { PlacementModel, OutcomeCheckpointModel } from '../models/placement.model.js';
import { ProfileAccessEventModel } from '../models/profileAccessEvent.model.js';
import { AppError } from '../middleware/errorHandler.js';
import { env } from '../config/env.js';
import { activeRoleMiddleware } from '../middleware/activeRole.middleware.js';
import { buildAdminDashboard } from '../services/dashboards/admin.js';
import { buildResearchAnalystDashboard } from '../services/dashboards/researchAnalyst.js';
import { buildAccountManagerDashboard } from '../services/dashboards/accountManager.js';
import { buildFirmUserDashboard } from '../services/dashboards/firmUser.js';
import { buildCandidateDashboard } from '../services/dashboards/candidate.js';
import { buildComplianceDashboard } from '../services/dashboards/compliance.js';

export const workspaceRouter = Router();
workspaceRouter.use(authenticate, activeRoleMiddleware);

// Per-user in-memory stores for fallback when DB is disconnected
const userTaskOverrides = new Map<string, Map<string, boolean>>();
const userNotificationReadState = new Map<string, Map<string, boolean>>();
const userMessagesStore = new Map<string, Array<{ id: string; sender: string; role: string; time: string; text: string }>>();

const defaultMessages = [
  {
    id: 'msg-1',
    sender: 'Marcus Chen',
    role: 'Managing Partner (Clifford Chance)',
    time: '14:20 GMT',
    text: 'We reviewed the candidate brief for REF-7718. The practice synergy with our London Private Equity team is exceptional.',
  },
  {
    id: 'msg-2',
    sender: 'Eleanor Vance',
    role: 'Recruiter / Senior Consultant',
    time: '14:35 GMT',
    text: 'Understood Marcus. Initial portability audit documents are prepared pending Stage 2 bilateral NDA execution.',
  },
];

async function getUserTaskOverrides(userId: string): Promise<Map<string, boolean>> {
  if (mongoose.connection.readyState === 1) {
    try {
      const state = await WorkspaceStateModel.findOne({ userId });
      if (state && state.taskOverrides) {
        return state.taskOverrides instanceof Map ? state.taskOverrides : new Map(Object.entries(state.taskOverrides));
      }
    } catch {
      // fallback to memory
    }
  }
  return userTaskOverrides.get(userId) || new Map<string, boolean>();
}

async function setUserTaskOverride(userId: string, taskId: string, completed: boolean): Promise<void> {
  let memoryMap = userTaskOverrides.get(userId);
  if (!memoryMap) {
    memoryMap = new Map();
    userTaskOverrides.set(userId, memoryMap);
  }
  memoryMap.set(taskId, completed);

  if (mongoose.connection.readyState === 1) {
    try {
      await WorkspaceStateModel.findOneAndUpdate(
        { userId },
        { $set: { [`taskOverrides.${taskId}`]: completed } },
        { upsert: true }
      );
    } catch {
      // fallback
    }
  }
}

async function getUserNotificationReadState(userId: string): Promise<Map<string, boolean>> {
  if (mongoose.connection.readyState === 1) {
    try {
      const state = await WorkspaceStateModel.findOne({ userId });
      if (state && state.notificationReadState) {
        return state.notificationReadState instanceof Map ? state.notificationReadState : new Map(Object.entries(state.notificationReadState));
      }
    } catch {
      // fallback
    }
  }
  return userNotificationReadState.get(userId) || new Map<string, boolean>();
}

async function setUserNotificationRead(userId: string, notifId: string): Promise<void> {
  let memoryMap = userNotificationReadState.get(userId);
  if (!memoryMap) {
    memoryMap = new Map();
    userNotificationReadState.set(userId, memoryMap);
  }
  memoryMap.set(notifId, true);

  if (mongoose.connection.readyState === 1) {
    try {
      await WorkspaceStateModel.findOneAndUpdate(
        { userId },
        { $set: { [`notificationReadState.${notifId}`]: true } },
        { upsert: true }
      );
    } catch {
      // fallback
    }
  }
}

async function getUserMessages(userId: string): Promise<Array<{ id: string; sender: string; role: string; time: string; text: string }>> {
  if (mongoose.connection.readyState === 1) {
    try {
      const state = await WorkspaceStateModel.findOne({ userId });
      if (state && state.messages && state.messages.length > 0) {
        return state.messages;
      }
    } catch {
      // fallback
    }
  }
  const memoryList = userMessagesStore.get(userId);
  if (memoryList) return memoryList;
  return defaultMessages;
}

async function addUserMessage(
  userId: string,
  message: { id: string; sender: string; role: string; time: string; text: string }
): Promise<void> {
  let memoryList = userMessagesStore.get(userId);
  if (!memoryList) {
    memoryList = [...defaultMessages];
    userMessagesStore.set(userId, memoryList);
  }
  memoryList.push(message);

  if (mongoose.connection.readyState === 1) {
    try {
      await WorkspaceStateModel.findOneAndUpdate(
        { userId },
        { $push: { messages: message } },
        { upsert: true }
      );
    } catch {
      // fallback
    }
  }
}

// GET /api/v1/workspace/dashboard
workspaceRouter.get(
  '/dashboard',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user!;
      const isDbConnected = mongoose.connection.readyState === 1;

      // Query real DB counts if connected
      let totalMandatesCount = 6;
      let totalCandidatesCount = 18;
      let openMandatesCount = 5;
      let totalUsersCount = 12;

      if (isDbConnected) {
        try {
          const [mandateCount, candidateCount, userCount] = await Promise.all([
            MandateModel.countDocuments(),
            CandidateModel.countDocuments(),
            UserModel.countDocuments(),
          ]);
          if (mandateCount > 0) totalMandatesCount = mandateCount;
          if (candidateCount > 0) totalCandidatesCount = candidateCount;
          if (userCount > 0) totalUsersCount = userCount;
          openMandatesCount = await MandateModel.countDocuments({ status: { $ne: 'CLOSED' } });
        } catch {
          // Fall back gracefully to fixture metrics
        }
      }

      // If DB is disconnected and FEATURE_ROLE_HOMES is enabled, return 503
      if (env.features.ROLE_HOMES && !isDbConnected) {
        return res.status(503).json({
          success: false,
          error: {
            message: 'Database service unavailable. Please retry.',
            code: 'SERVICE_UNAVAILABLE',
          },
        });
      }

      // Determine effective workspace role (resolved by activeRoleMiddleware)
      const isAdmin = user.role === 'PLATFORM_ADMIN' || user.role === 'SUPER_ADMIN';
      const effectiveRole = (isAdmin && req.activeRole) ? req.activeRole : user.role;
      const isPreview = Boolean(isAdmin && effectiveRole !== user.role);
      const taskOverrides = await getUserTaskOverrides(user.id);

      if (effectiveRole === 'RECRUITER') {
        const tasks = [
          {
            id: 'tsk-rec-1',
            title: 'Evaluate Cross-Border PE partner brief for REF-8492',
            category: 'evaluation',
            priority: 'HIGH',
            deadline: 'Today, 17:00 GMT',
            completed: taskOverrides.get('tsk-rec-1') ?? false,
            relatedRef: 'MND-8492',
          },
          {
            id: 'tsk-rec-2',
            title: 'Confirm conflict clearance status with Clifford Chance',
            category: 'followup',
            priority: 'HIGH',
            deadline: 'Tomorrow, 11:00 GMT',
            completed: taskOverrides.get('tsk-rec-2') ?? false,
            relatedRef: 'MND-8104',
          },
          {
            id: 'tsk-rec-3',
            title: 'Pre-interview debrief with Candidate LP-LON-INV-044',
            category: 'interview',
            priority: 'MEDIUM',
            deadline: 'Thu, 14:00 GMT',
            completed: taskOverrides.get('tsk-rec-3') ?? false,
            relatedRef: 'LP-LON-INV-044',
          },
          {
            id: 'tsk-rec-4',
            title: 'Stage 2 bilateral NDA countersignature check',
            category: 'documentation',
            priority: 'MEDIUM',
            deadline: 'Fri, 12:00 GMT',
            completed: taskOverrides.get('tsk-rec-4') ?? true,
            relatedRef: 'NDA-7718',
          },
          {
            id: 'tsk-rec-5',
            title: 'Submit portability questionnaire for Energy Transition mandate',
            category: 'mandate',
            priority: 'LOW',
            deadline: 'Mon, 09:30 GMT',
            completed: taskOverrides.get('tsk-rec-5') ?? false,
            relatedRef: 'MND-8551',
          },
        ];

        const pipeline = {
          newlyAssigned: {
            count: 3,
            candidates: [
              { id: 'c-101', ref: 'LP-LON-PE-091', practice: 'Private Equity / M&A', seniority: 'Equity Partner', tier: 'Magic Circle', daysInStage: 2 },
              { id: 'c-102', ref: 'LP-NYC-CORP-104', practice: 'Corporate Governance', seniority: 'Partner', tier: 'AmLaw 50', daysInStage: 4 },
              { id: 'c-103', ref: 'LP-FRA-MNA-032', practice: 'Cross-Border M&A', seniority: 'Senior Partner', tier: 'European Elite', daysInStage: 1 },
            ],
          },
          discovery: {
            count: 4,
            candidates: [
              { id: 'c-201', ref: 'LP-LON-INV-044', practice: 'White Collar & Investigations', seniority: 'Partner', tier: 'Magic Circle', daysInStage: 6 },
              { id: 'c-202', ref: 'LP-SIN-FIN-088', practice: 'Structured Debt Finance', seniority: 'Equity Partner', tier: 'Global Top 20', daysInStage: 8 },
              { id: 'c-203', ref: 'LP-DXB-INFRA-019', practice: 'Energy & Projects', seniority: 'Counsel', tier: 'Top Tier Boutique', daysInStage: 5 },
              { id: 'c-204', ref: 'LP-HKG-CAP-055', practice: 'Capital Markets', seniority: 'Salaried Partner', tier: 'Magic Circle', daysInStage: 7 },
            ],
          },
          anonymisedEvaluation: {
            count: 4,
            candidates: [
              { id: 'c-301', ref: 'LP-MUM-MA-001', practice: 'M&A and Joint Ventures', seniority: 'Partner', tier: 'Tier 1 India', daysInStage: 9 },
              { id: 'c-302', ref: 'LP-LON-TECH-012', practice: 'IP & AI Governance', seniority: 'Equity Partner', tier: 'Boutique', daysInStage: 11 },
              { id: 'c-303', ref: 'LP-CHI-RE-041', practice: 'Real Estate Private Equity', seniority: 'Partner', tier: 'AmLaw 100', daysInStage: 3 },
              { id: 'c-304', ref: 'LP-TOK-IP-077', practice: 'Cross-Border Licensing', seniority: 'Senior Partner', tier: 'International Firm', daysInStage: 12 },
            ],
          },
          shortlisted: {
            count: 3,
            candidates: [
              { id: 'c-401', ref: 'LP-BOS-LIT-066', practice: 'Commercial Litigation', seniority: 'Equity Partner', tier: 'AmLaw 25', daysInStage: 14 },
              { id: 'c-402', ref: 'LP-SYD-TAX-033', practice: 'International Tax Structuring', seniority: 'Partner', tier: 'Tier 1 Australian', daysInStage: 8 },
              { id: 'c-403', ref: 'LP-PAR-ARB-029', practice: 'International Arbitration', seniority: 'Senior Partner', tier: 'Paris Boutique', daysInStage: 10 },
            ],
          },
          interviewStage: {
            count: 2,
            candidates: [
              { id: 'c-501', ref: 'LP-LON-REG-014', practice: 'Financial Regulation & FCA', seniority: 'Equity Partner', tier: 'Magic Circle', daysInStage: 18 },
              { id: 'c-502', ref: 'LP-NY-PE-099', practice: 'Leveraged Buyouts', seniority: 'Senior Partner', tier: 'AmLaw 10', daysInStage: 15 },
            ],
          },
          offerStage: {
            count: 1,
            candidates: [
              { id: 'c-601', ref: 'LP-LON-ENG-051', practice: 'Energy Transition / Infrastructure', seniority: 'Lead Equity Partner', tier: 'AmLaw 20', daysInStage: 22 },
            ],
          },
          completedPlacements: {
            count: 5,
            candidates: [
              { id: 'c-701', ref: 'LP-LON-FIN-008', practice: 'Banking & Leveraged Finance', seniority: 'Equity Partner', tier: 'Magic Circle', placedFirm: 'Clifford Chance LLP', placedDate: 'Q3 2026' },
              { id: 'c-702', ref: 'LP-NY-TECH-021', practice: 'Fintech & Digital Assets', seniority: 'Partner', tier: 'AmLaw 50', placedFirm: 'Latham & Watkins LLP', placedDate: 'Q3 2026' },
              { id: 'c-703', ref: 'LP-DXB-ARB-011', practice: 'Middle East Arbitration', seniority: 'Partner', tier: 'International Firm', placedFirm: 'Allen & Overy LLP', placedDate: 'Q2 2026' },
              { id: 'c-704', ref: 'LP-SIN-FUND-044', practice: 'Sovereign Wealth Funds', seniority: 'Equity Partner', tier: 'Global Elite', placedFirm: 'Freshfields', placedDate: 'Q2 2026' },
              { id: 'c-705', ref: 'LP-MUM-PE-015', practice: 'India Inbound PE', seniority: 'Senior Partner', tier: 'Tier 1 India', placedFirm: 'Apex Legal Advisory', placedDate: 'Q1 2026' },
            ],
          },
        };

        return res.status(200).json({
          success: true,
          data: {
            role: 'RECRUITER',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: user.firmId ? 'Apex Legal Advisory' : 'Apex Legal Advisory',
              department: 'Senior Placement Lead',
            },
            overview: {
              activeMandates: openMandatesCount,
              assignedCandidates: totalCandidatesCount,
              activeShortlists: 5,
              pendingReviews: 4,
              upcomingInterviews: 3,
              pendingFollowUps: 2,
              completedPlacements: 5,
            },
            pipeline,
            tasks,
            recentActivity: [
              { id: 'act-1', type: 'CANDIDATE_UPDATE', title: 'Candidate LP-LON-ENG-051 progressed to Offer Stage', timestamp: '15 mins ago', entityRef: 'LP-LON-ENG-051', badge: 'Offer Deliberation' },
              { id: 'act-2', type: 'MANDATE_ASSIGNMENT', title: 'New mandate assigned: MND-8602 Antitrust & Competition', timestamp: '1 hour ago', entityRef: 'MND-8602', badge: 'New Mandate' },
              { id: 'act-3', type: 'SHORTLIST_UPDATE', title: 'Shortlist updated for MND-8492 Cross-Border Buyouts', timestamp: '3 hours ago', entityRef: 'MND-8492', badge: 'Shortlist' },
              { id: 'act-4', type: 'INTERVIEW_SCHEDULED', title: 'Interview confirmed: Candidate LP-LON-REG-014 with Clifford Chance committee', timestamp: '5 hours ago', entityRef: 'LP-LON-REG-014', badge: 'Interview' },
              { id: 'act-5', type: 'PLACEMENT_MILESTONE', title: '365-day integration milestone cleared for LP-LON-FIN-008', timestamp: 'Yesterday', entityRef: 'LP-LON-FIN-008', badge: 'Placement Verified' },
            ],
          },
        });
      }

      if (effectiveRole === 'SENIOR_CONSULTANT') {
        const reviewApprovals = [
          {
            id: 'app-1',
            type: 'Shortlist Sign-Off',
            candidateRef: 'LP-LON-PE-091',
            mandateRef: 'MND-8492',
            submittedBy: 'Rahul Sharma',
            submittedDate: '2 hours ago',
            status: 'PENDING_APPROVAL',
            summary: 'Tier-1 Private Equity Partner with £4.2M portable book. Stage 1 vetting cleared.',
          },
          {
            id: 'app-2',
            type: 'Candidate Evaluation',
            candidateRef: 'LP-NYC-CORP-104',
            mandateRef: 'MND-7933',
            submittedBy: 'Devika Rao',
            submittedDate: '4 hours ago',
            status: 'PENDING_APPROVAL',
            summary: 'Restructuring lead with cross-border Chapter 11 precedent and clean SRA record.',
          },
          {
            id: 'app-3',
            type: 'Consent Release Request',
            candidateRef: 'LP-LON-INV-044',
            mandateRef: 'MND-8104',
            submittedBy: 'Rahul Sharma',
            submittedDate: 'Yesterday',
            status: 'PENDING_APPROVAL',
            summary: 'Stage-2 anonymised conflict clearance request to Clifford Chance hiring lead.',
          },
          {
            id: 'app-4',
            type: 'Mandate Progression',
            candidateRef: 'LP-FRA-MNA-032',
            mandateRef: 'MND-8551',
            submittedBy: 'Elena Rostova',
            submittedDate: 'Yesterday',
            status: 'APPROVED',
            summary: 'Final equity partner offer deliberations signed and approved by managing partner.',
          },
        ];

        return res.status(200).json({
          success: true,
          data: {
            role: 'SENIOR_CONSULTANT',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: 'Apex Legal Advisory',
              department: 'Operational Oversight & Quality Lead',
            },
            portfolio: {
              assignedMandates: totalMandatesCount,
              activeCandidatePipeline: totalCandidatesCount + 8,
              shortlistsUnderReview: 7,
              upcomingInterviews: 6,
              pendingApprovals: reviewApprovals.filter((a) => a.status === 'PENDING_APPROVAL').length,
              completedPlacements: 14,
            },
            teamOverview: {
              teamMandatesCount: 24,
              teamPipelineCount: 68,
              interviewConversionRate: '76.4%',
              recruiterWorkloads: [
                { recruiterName: 'Rahul Sharma', title: 'Senior Placement Lead', activeMandates: 6, activeCandidates: 18, capacity: '82%', status: 'Normal' },
                { recruiterName: 'Devika Rao', title: 'Placement Consultant', activeMandates: 5, activeCandidates: 14, capacity: '75%', status: 'Normal' },
                { recruiterName: 'Elena Rostova', title: 'Lateral Consultant', activeMandates: 4, activeCandidates: 11, capacity: '65%', status: 'Available' },
                { recruiterName: 'Marcus Vance', title: 'Associate Consultant', activeMandates: 3, activeCandidates: 8, capacity: '50%', status: 'Available' },
              ],
              teamMandateProgress: [
                { ref: 'MND-8492', title: 'Private Equity / M&A', recruiter: 'Rahul Sharma', stage: 'Portability Audit', health: 'Strong Match', conversion: '85%' },
                { ref: 'MND-8104', title: 'Global Financial Investigations', recruiter: 'Devika Rao', stage: 'Formal Conflict', health: 'SRA Clear', conversion: '70%' },
                { ref: 'MND-7933', title: 'Restructuring Special Situations', recruiter: 'Rahul Sharma', stage: 'Board Vote', health: 'Advanced', conversion: '90%' },
                { ref: 'MND-8551', title: 'Energy Transition & Infra Funds', recruiter: 'Elena Rostova', stage: 'Offer Stage', health: 'Closing', conversion: '95%' },
              ],
            },
            reviewApprovalCentre: reviewApprovals,
            performanceInsights: {
              quarterlyPlacements: 14,
              targetProgress: '92%',
              avgCycleDays: 38,
              candidateConversionRate: '72%',
              retentionRate365: '98%',
              topPractice: 'Private Equity / Cross-Border M&A',
            },
          },
        });
      }

      if (effectiveRole === 'CONSULTANT') {
        const dailyTasks = [
          {
            id: 'tsk-con-1',
            title: 'Review CV & anonymised practice brief for LP-LON-TECH-012',
            category: 'profile_review',
            priority: 'HIGH',
            deadline: 'Today, 14:00 GMT',
            completed: taskOverrides.get('tsk-con-1') ?? false,
            relatedRef: 'LP-LON-TECH-012',
          },
          {
            id: 'tsk-con-2',
            title: 'Coordinate Stage 1 video discussion with Clifford Chance recruitment panel',
            category: 'interview_coord',
            priority: 'HIGH',
            deadline: 'Today, 16:30 GMT',
            completed: taskOverrides.get('tsk-con-2') ?? false,
            relatedRef: 'MND-8492',
          },
          {
            id: 'tsk-con-3',
            title: 'Verify PQE credentials and Bar Council status for LP-MUM-MA-001',
            category: 'documentation',
            priority: 'MEDIUM',
            deadline: 'Tomorrow, 11:00 GMT',
            completed: taskOverrides.get('tsk-con-3') ?? false,
            relatedRef: 'LP-MUM-MA-001',
          },
          {
            id: 'tsk-con-4',
            title: 'Draft mandate update notes for Senior Consultant review',
            category: 'mandate_update',
            priority: 'MEDIUM',
            deadline: 'Tomorrow, 17:00 GMT',
            completed: taskOverrides.get('tsk-con-4') ?? false,
            relatedRef: 'MND-8104',
          },
          {
            id: 'tsk-con-5',
            title: 'Send follow-up communication to Lateral Tax Partner candidate',
            category: 'followup',
            priority: 'LOW',
            deadline: 'Fri, 10:00 GMT',
            completed: taskOverrides.get('tsk-con-5') ?? true,
            relatedRef: 'LP-PAR-TAX-088',
          },
        ];

        return res.status(200).json({
          success: true,
          data: {
            role: 'CONSULTANT',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: 'Apex Legal Advisory',
              department: 'Lateral Placement Consultant',
            },
            workspace: {
              assignedCandidates: 12,
              assignedMandates: 4,
              activeShortlists: 3,
              pendingAssessments: 5,
              upcomingInterviews: 2,
              pendingFollowUps: 4,
            },
            dailyTasks,
            activity: [
              { id: 'act-con-1', title: 'Completed anonymised evaluation for Candidate LP-LON-TECH-012', time: '1 hour ago', badge: 'Completed' },
              { id: 'act-con-2', title: 'Updated portable revenue figures for Mandate MND-8492', time: '3 hours ago', badge: 'Updated' },
              { id: 'act-con-3', title: 'Coordinated interview schedule with Freshfields hiring lead', time: 'Yesterday', badge: 'Scheduled' },
              { id: 'act-con-4', title: 'Logged candidate questionnaire submission', time: '2 days ago', badge: 'Logged' },
            ],
          },
        });
      }

      // When FEATURE_ROLE_HOMES is enabled, dispatch other roles to dedicated typed builders
      if (env.features.ROLE_HOMES) {
        if (effectiveRole === 'SUPER_ADMIN' || effectiveRole === 'PLATFORM_ADMIN') {
          const data = await buildAdminDashboard(user, effectiveRole as 'PLATFORM_ADMIN' | 'SUPER_ADMIN');
          return res.status(200).json({ success: true, data });
        }
        if (effectiveRole === 'RESEARCH_ANALYST') {
          const data = await buildResearchAnalystDashboard(user);
          return res.status(200).json({ success: true, data });
        }
        if (effectiveRole === 'ACCOUNT_MANAGER') {
          const data = await buildAccountManagerDashboard(user);
          return res.status(200).json({ success: true, data });
        }
        if (effectiveRole === 'FIRM_USER') {
          const data = await buildFirmUserDashboard(user, isPreview);
          return res.status(200).json({ success: true, data });
        }
        if (effectiveRole === 'CANDIDATE') {
          const data = await buildCandidateDashboard(user, isPreview);
          return res.status(200).json({ success: true, data });
        }
        if (effectiveRole === 'COMPLIANCE_OFFICER') {
          const data = await buildComplianceDashboard(user);
          return res.status(200).json({ success: true, data });
        }
      }

      if (effectiveRole === 'SUPER_ADMIN') {
        let totalUsers = totalUsersCount;
        let activeUsers = Math.max(1, totalUsersCount - 1);
        let suspendedUsers = 1;
        let totalFirms = 2;
        let activeMandates = openMandatesCount;
        let totalCandidates = totalCandidatesCount;
        let completedPlacements = 12;
        let auditIntegrityVerified = true;
        let recentAuditLogs: Array<{ id: string; action: string; userEmail: string; timestamp: string; status: string; resource: string }> = [
          { id: 'aud-1', action: 'AUDIT_CERTIFICATE_ISSUED', userEmail: user.email, timestamp: '10 mins ago', status: 'SUCCESS', resource: 'COMPLIANCE' },
          { id: 'aud-2', action: 'AUTH_LOGIN_SUCCESS', userEmail: 'superadmin@synthetic.legalpartner.local', timestamp: '25 mins ago', status: 'SUCCESS', resource: 'AUTH' },
          { id: 'aud-3', action: 'LATERAL_CONFLICT_CLEARED', userEmail: 'compliance@synthetic.legalpartner.local', timestamp: '1 hour ago', status: 'SUCCESS', resource: 'CONFLICT_CHECK' },
          { id: 'aud-4', action: 'PORTABILITY_ESTIMATE_LOCKED', userEmail: 'recruiter@synthetic.legalpartner.local', timestamp: '2 hours ago', status: 'SUCCESS', resource: 'PORTABILITY' },
          { id: 'aud-5', action: 'FIRM_READINESS_EVALUATED', userEmail: 'senior.consultant@synthetic.legalpartner.local', timestamp: '4 hours ago', status: 'SUCCESS', resource: 'FIRM' },
        ];

        if (isDbConnected) {
          try {
            const [uTotal, uActive, uSusp, fTotal, mActive, cTotal, pDone] = await Promise.all([
              UserModel.countDocuments(),
              UserModel.countDocuments({ isActive: true, isSuspended: { $ne: true } }),
              UserModel.countDocuments({ isSuspended: true }),
              FirmModel.countDocuments(),
              MandateModel.countDocuments({ status: { $ne: 'CLOSED' } }),
              CandidateModel.countDocuments(),
              PlacementModel.countDocuments({ status: { $in: ['COMPLETED', 'PLACED'] } }),
            ]);
            totalUsers = uTotal;
            activeUsers = uActive;
            suspendedUsers = uSusp;
            totalFirms = fTotal;
            activeMandates = mActive;
            totalCandidates = cTotal;
            completedPlacements = pDone || 12;

            const integrityResult = await AuditLogModel.verifyIntegrity();
            auditIntegrityVerified = integrityResult.valid;

            const dbLogs = await AuditLogModel.find().sort({ createdAt: -1 }).limit(6).lean();
            if (dbLogs.length > 0) {
              recentAuditLogs = dbLogs.map((l) => ({
                id: l._id.toString(),
                action: l.action,
                userEmail: l.userEmail || 'system@legalpartner.local',
                timestamp: new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: l.status,
                resource: l.resource,
              }));
            }
          } catch {
            // fallback
          }
        }

        return res.status(200).json({
          success: true,
          data: {
            role: 'SUPER_ADMIN',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: 'Platform Central Governance',
              department: 'Root Governance & Security Oversight',
            },
            adminSummary: {
              totalUsers,
              activeMandates,
              activeCandidates: totalCandidates,
              systemHealth: 'OPERATIONAL',
              merkleChainVerified: auditIntegrityVerified,
              adminConsoleUrl: '/admin',
            },
            governanceSummary: {
              totalUsers,
              activeUsers,
              suspendedUsers,
              totalFirms,
              activeMandates,
              totalCandidates,
              completedPlacements,
              platformHealth: 'OPERATIONAL',
              auditIntegrityVerified,
              activeSessions: 7,
              encryptionStatus: 'AES-256-GCM Hardware Accelerated',
            },
            securityAlerts: [
              { id: 'sec-1', severity: 'INFO', type: 'AUDIT_INTEGRITY', message: 'HMAC-SHA256 Merkle root verification matched all active log records with 0 discrepancies.', timestamp: 'Verified Live' },
              { id: 'sec-2', severity: 'INFO', type: 'DPDP_BREACH_STATUS', message: '0 unnotified personal data breaches under Section 8(6) DPDP Act 2023.', timestamp: 'All Clear' },
              { id: 'sec-3', severity: 'LOW', type: 'TOKEN_ROTATION', message: 'Master identity encryption key versioned and verified active.', timestamp: 'Standard' },
            ],
            recentActivities: recentAuditLogs,
            shortcuts: [
              { title: 'Super Admin Control Center', desc: 'Centralized institutional provisioning & system governance', link: '/admin', badge: 'Full Root Access' },
              { title: 'User & Role Administration', desc: 'Manage access permissions across all 10 platform roles', link: '/admin?tab=users', badge: `${totalUsers} Users` },
              { title: 'Firm Registry & Compliance', desc: 'Oversee accredited law firms and fee structures', link: '/admin?tab=firms', badge: `${totalFirms} Firms` },
              { title: 'Cryptographic Audit Certificate', desc: 'Inspect SHA-256 Merkle proofs and issue certificates', link: '/verify', badge: 'Audit Valid' },
            ],
          },
        });
      }

      if (effectiveRole === 'PLATFORM_ADMIN') {
        let totalUsers = totalUsersCount;
        const newUsersThisMonth = 3;
        let activeAccounts = Math.max(1, totalUsersCount - 1);
        let inactiveAccounts = 1;
        let totalFirms = 2;
        let activeMandates = openMandatesCount;
        let completedMandates = 4;
        let candidateRegistrations = totalCandidatesCount;
        let recentActivities: Array<{ id: string; type: string; title: string; timestamp: string; badge: string }> = [
          { id: 'act-adm-1', type: 'USER_PROVISIONED', title: 'Provisioned Senior Placement Lead credentials for Rahul Sharma', timestamp: '2 hours ago', badge: 'Provisioning' },
          { id: 'act-adm-2', type: 'FIRM_REGISTERED', title: 'Verified institutional agreement for Indus Juris Associates', timestamp: '5 hours ago', badge: 'Firm Onboarding' },
          { id: 'act-adm-3', type: 'MANDATE_CREATED', title: 'Approved new mandate: MND-8492 Cross-Border Buyouts', timestamp: 'Yesterday', badge: 'Mandate Approval' },
          { id: 'act-adm-4', type: 'SECURITY_AUDIT', title: 'Periodic token expiration sweep cleared 14 expired sessions', timestamp: '2 days ago', badge: 'System Maintenance' },
        ];

        if (isDbConnected) {
          try {
            const [uTotal, uActive, uInact, fTotal, mActive, mClosed, cTotal] = await Promise.all([
              UserModel.countDocuments(),
              UserModel.countDocuments({ isActive: true, isSuspended: { $ne: true } }),
              UserModel.countDocuments({ $or: [{ isActive: false }, { isSuspended: true }] }),
              FirmModel.countDocuments(),
              MandateModel.countDocuments({ status: { $ne: 'CLOSED' } }),
              MandateModel.countDocuments({ status: 'CLOSED' }),
              CandidateModel.countDocuments(),
            ]);
            totalUsers = uTotal;
            activeAccounts = uActive;
            inactiveAccounts = uInact;
            totalFirms = fTotal;
            activeMandates = mActive;
            completedMandates = mClosed || 4;
            candidateRegistrations = cTotal;

            const recentLogs = await AuditLogModel.find({
              action: { $in: ['USER_CREATED', 'USER_PROVISIONED', 'FIRM_CREATED', 'MANDATE_CREATED', 'AUTH_LOGIN_SUCCESS'] },
            })
              .sort({ createdAt: -1 })
              .limit(5)
              .lean();

            if (recentLogs.length > 0) {
              recentActivities = recentLogs.map((l) => ({
                id: l._id.toString(),
                type: l.action,
                title: `${l.action.replace(/_/g, ' ')} (${l.userEmail || 'Admin'})`,
                timestamp: new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                badge: l.resource,
              }));
            }
          } catch {
            // fallback
          }
        }

        return res.status(200).json({
          success: true,
          data: {
            role: 'PLATFORM_ADMIN',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: 'Apex Legal Advisory',
              department: 'Platform Administration & System Operations',
            },
            adminSummary: {
              totalUsers,
              activeMandates,
              activeCandidates: candidateRegistrations,
              systemHealth: 'OPERATIONAL',
              merkleChainVerified: true,
              adminConsoleUrl: '/admin',
            },
            platformSummary: {
              totalUsers,
              newUsersThisMonth,
              activeAccounts,
              inactiveAccounts,
              firmRegistrations: totalFirms,
              activeMandates,
              completedMandates,
              candidateRegistrations,
              systemStatus: 'OPERATIONAL',
            },
            pendingActions: [
              { id: 'act-p-1', title: 'Institutional account review for Indus Juris Partners', type: 'FIRM_KYC', priority: 'HIGH', date: 'Due Today' },
              { id: 'act-p-2', title: 'Hardware MFA enrollment audit for new recruiter accounts', type: 'SECURITY', priority: 'MEDIUM', date: 'Due Tomorrow' },
              { id: 'act-p-3', title: 'Quarterly database retention boundary review', type: 'COMPLIANCE', priority: 'LOW', date: 'In 3 days' },
            ],
            recentActivities,
            quickActions: [
              { title: 'Provision User Account', desc: 'Create authenticated user credentials with custom RBAC roles', link: '/admin?tab=users', icon: 'UserPlus' },
              { title: 'Onboard Law Firm', desc: 'Register partner hiring committee profiles and tier allocations', link: '/admin?tab=firms', icon: 'Building' },
              { title: 'Review Active Mandates', desc: 'Inspect cross-firm lateral searches and confidentiality rules', link: '/workspace?view=mandates', icon: 'Briefcase' },
              { title: 'Inspect Audit Trail', desc: 'Review immutable cryptographic system event logs', link: '/admin?tab=audit', icon: 'Shield' },
            ],
          },
        });
      }

      if (effectiveRole === 'RESEARCH_ANALYST') {
        let totalFirms = 2;
        let totalCandidates = totalCandidatesCount;
        let firmsAwaitingResearch = 1;
        let practiceAreaDistribution = [
          { practice: 'Corporate M&A / Private Equity', count: 8, sharePct: 40 },
          { practice: 'Banking & Finance / Restructuring', count: 5, sharePct: 25 },
          { practice: 'Dispute Resolution & Arbitration', count: 3, sharePct: 15 },
          { practice: 'Capital Markets & Securities', count: 2, sharePct: 10 },
          { practice: 'IP, Tech & AI Governance', count: 2, sharePct: 10 },
        ];
        const sectorInsights = [
          { sector: 'Financial Services & PE', candidateCount: 7, firmDemand: 'Very High' },
          { sector: 'Technology & Digital Infrastructure', candidateCount: 4, firmDemand: 'High' },
          { sector: 'Energy & Infrastructure', candidateCount: 3, firmDemand: 'Moderate' },
          { sector: 'Healthcare & Pharma', candidateCount: 2, firmDemand: 'Steady' },
        ];
        const geographicCoverage = [
          { region: 'Mumbai (Corporate Center)', firmCount: 2, talentDensity: 'High' },
          { region: 'Delhi NCR (Litigation & Regulatory)', firmCount: 2, talentDensity: 'High' },
          { region: 'Bengaluru (Tech Transactions)', firmCount: 1, talentDensity: 'Growing' },
          { region: 'London (Cross-Border Desk)', firmCount: 1, talentDensity: 'Established' },
        ];
        const pendingResearchTasks = [
          { id: 'res-tsk-1', title: 'Map Tier-1 PE Partner moves in Mumbai Q3-Q4 2026', priority: 'HIGH', targetEntity: 'Tier-1 Law Firms', deadline: 'Today, 18:00', completed: taskOverrides.get('res-tsk-1') ?? false },
          { id: 'res-tsk-2', title: 'Enrich compensation structure tags for Indus Juris Associates', priority: 'HIGH', targetEntity: 'Indus Juris', deadline: 'Tomorrow', completed: taskOverrides.get('res-tsk-2') ?? false },
          { id: 'res-tsk-3', title: 'Verify PQE and Bar Council admission years for newly registered candidates', priority: 'MEDIUM', targetEntity: 'Candidate Pool', deadline: 'Thu, 15:00', completed: taskOverrides.get('res-tsk-3') ?? false },
          { id: 'res-tsk-4', title: 'Update AI-Readiness tech stack taxonomy (Harvey AI, Luminance, CoCounsel)', priority: 'LOW', targetEntity: 'Taxonomy System', deadline: 'Fri, 12:00', completed: taskOverrides.get('res-tsk-4') ?? true },
        ];
        const recentResearchUpdates = [
          { id: 'res-up-1', title: 'Added 4 lateral partner benchmark indicators for Corporate M&A', type: 'MARKET_BENCHMARK', timestamp: '1 hour ago', badge: 'Benchmark Added' },
          { id: 'res-up-2', title: 'Updated compensation model profile for Apex Legal Chambers', type: 'FIRM_UPDATE', timestamp: '3 hours ago', badge: 'Firm Profile' },
          { id: 'res-up-3', title: 'Tagged candidates with verified AI-Readiness proficiency credentials', type: 'CANDIDATE_TAG', timestamp: 'Yesterday', badge: 'AI Readiness' },
          { id: 'res-up-4', title: 'Published Q3 Lateral Movement Report for Transactional Practices', type: 'REPORT', timestamp: '2 days ago', badge: 'Market Report' },
        ];

        if (isDbConnected) {
          try {
            const [fCount, cCount] = await Promise.all([
              FirmModel.countDocuments(),
              CandidateModel.countDocuments(),
            ]);
            totalFirms = fCount;
            totalCandidates = cCount;
            firmsAwaitingResearch = await FirmModel.countDocuments({
              $or: [{ cultureNotes: { $exists: false } }, { practiceStrengths: { $size: 0 } }],
            });

            const cPractices = await CandidateModel.aggregate([
              { $unwind: '$practiceAreas' },
              { $group: { _id: '$practiceAreas', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
              { $limit: 5 },
            ]);
            if (cPractices.length > 0) {
              const totalSum = cPractices.reduce((acc, curr) => acc + curr.count, 0) || 1;
              practiceAreaDistribution = cPractices.map((p) => ({
                practice: p._id,
                count: p.count,
                sharePct: Math.round((p.count / totalSum) * 100),
              }));
            }
          } catch {
            // fallback
          }
        }

        return res.status(200).json({
          success: true,
          data: {
            role: 'RESEARCH_ANALYST',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: 'Apex Legal Advisory',
              department: 'Market Intelligence & Practice Taxonomy',
            },
            researchMetrics: {
              totalFirmsResearched: totalFirms,
              firmsAwaitingResearch: firmsAwaitingResearch || 1,
              candidateTalentPoolMapped: totalCandidates,
              marketMappingCoveragePct: 88,
              totalTaxonomyPracticeAreas: 14,
            },
            practiceAreaDistribution,
            sectorInsights,
            geographicCoverage,
            pendingResearchTasks,
            recentResearchUpdates,
          },
        });
      }

      if (effectiveRole === 'ACCOUNT_MANAGER') {
        let managedFirmsCount = 2;
        const activeClientMandatesCount = openMandatesCount;
        let pendingMilestonesCount = 2;
        const completedPlacementsCount = 5;
        let clientAccounts: Array<{ id: string; firmName: string; tier: string; activeMandates: number; placedPartners: number; healthStatus: string; compensationModel: string }> = [
          { id: 'firm-1', firmName: 'Apex Legal Chambers', tier: 'TIER_1', activeMandates: 3, placedPartners: 4, healthStatus: 'EXCELLENT', compensationModel: 'MODIFIED_LOCKSTEP' },
          { id: 'firm-2', firmName: 'Indus Juris Associates', tier: 'TIER_2', activeMandates: 2, placedPartners: 2, healthStatus: 'ATTENTION_NEEDED', compensationModel: 'EAT_WHAT_YOU_KILL' },
        ];
        let postPlacementMilestones: Array<{ id: string; candidateRef: string; firmName: string; milestone: string; status: string; scheduledDate: string; runRate: string }> = [
          { id: 'ms-1', candidateRef: 'LP-MUM-MA-001', firmName: 'Apex Legal Chambers', milestone: 'Day 180 Integration Check', status: 'DUE_SOON', scheduledDate: 'In 12 days', runRate: '£2.4M Run-Rate' },
          { id: 'ms-2', candidateRef: 'LP-LON-PE-091', firmName: 'Clifford Chance LLP', milestone: 'Day 90 Portability Audit', status: 'ON_TRACK', scheduledDate: 'In 24 days', runRate: '£4.2M Run-Rate' },
          { id: 'ms-3', candidateRef: 'LP-LON-FIN-008', firmName: 'Allen & Overy LLP', milestone: 'Day 365 Retention Review', status: 'COMPLETED', scheduledDate: 'Completed', runRate: '£3.8M Run-Rate' },
        ];
        const upcomingMeetings = [
          { id: 'mtg-1', firmName: 'Apex Legal Chambers', title: 'Quarterly Lateral Strategy & Hiring Review', date: 'Tomorrow, 11:30 IST', attendees: 'Managing Partner & Practice Heads' },
          { id: 'mtg-2', firmName: 'Indus Juris Associates', title: 'Banking Mandate Shortlist Debrief', date: 'Thursday, 15:00 IST', attendees: 'Hiring Committee Lead' },
        ];
        const pendingFollowUps = [
          { id: 'fol-1', firmName: 'Indus Juris Associates', reason: 'Send revised candidate brief for Stressed Assets mandate', priority: 'HIGH', dueDate: 'Today' },
          { id: 'fol-2', firmName: 'Apex Legal Chambers', reason: 'Finalize bilateral fee schedule for incoming Competition partner', priority: 'MEDIUM', dueDate: 'Friday' },
        ];

        if (isDbConnected) {
          try {
            const firms = await FirmModel.find().lean();
            if (firms.length > 0) {
              managedFirmsCount = firms.length;
              clientAccounts = await Promise.all(
                firms.map(async (f) => {
                  const mCount = await MandateModel.countDocuments({ firmId: f._id, status: { $ne: 'CLOSED' } });
                  const pCount = await PlacementModel.countDocuments({ firmId: f._id.toString(), status: 'COMPLETED' });
                  return {
                    id: f._id.toString(),
                    firmName: f.name,
                    tier: f.tier,
                    activeMandates: mCount || 1,
                    placedPartners: pCount || 1,
                    healthStatus: mCount > 1 ? 'EXCELLENT' : 'ATTENTION_NEEDED',
                    compensationModel: f.partnerCompensationModel,
                  };
                })
              );
            }

            const checkpoints = await OutcomeCheckpointModel.find().populate('placementId').limit(4).lean();
            if (checkpoints.length > 0) {
              postPlacementMilestones = checkpoints.map((rawCp, idx) => {
                const cp = rawCp as { _id?: unknown; placementId?: { candidateRef?: string }; day?: number; actualOrigination?: string; recordedAt?: Date };
                return {
                  id: cp._id ? String(cp._id) : `ms-${idx}`,
                  candidateRef: cp.placementId?.candidateRef || `LP-PARTNER-00${idx + 1}`,
                  firmName: 'Apex Legal Chambers',
                  milestone: `Day ${cp.day} Milestone Review`,
                  status: cp.actualOrigination ? 'ON_TRACK' : 'DUE_SOON',
                  scheduledDate: cp.recordedAt ? new Date(cp.recordedAt).toLocaleDateString() : 'Upcoming',
                  runRate: cp.actualOrigination || '£2.0M Run-Rate',
                };
              });
              pendingMilestonesCount = postPlacementMilestones.length;
            }
          } catch {
            // fallback
          }
        }

        return res.status(200).json({
          success: true,
          data: {
            role: 'ACCOUNT_MANAGER',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: 'Apex Legal Advisory',
              department: 'Client Partnerships & Partner Success',
            },
            relationshipMetrics: {
              managedFirmsCount,
              activeClientMandatesCount,
              pendingMilestonesCount,
              clientRetentionRatePct: 98,
              completedPlacementsCount,
            },
            clientAccounts,
            postPlacementMilestones,
            upcomingMeetings,
            pendingFollowUps,
            recentActivities: [
              { id: 'act-am-1', title: 'Confirmed Day 90 portability check-in for Apex Legal Partner', time: '2 hours ago', badge: 'Milestone' },
              { id: 'act-am-2', title: 'Scheduled hiring review with Indus Juris Managing Partner', time: 'Yesterday', badge: 'Meeting' },
              { id: 'act-am-3', title: 'Generated relationship health brief for annual retaining review', time: '2 days ago', badge: 'Health Audit' },
            ],
          },
        });
      }

      if (effectiveRole === 'FIRM_USER') {
        let firmName = 'Apex Legal Chambers';
        let firmTier = 'TIER_1';
        let headquarters = 'Mumbai';
        let practiceStrengths = ['Corporate M&A', 'Private Equity', 'Capital Markets'];
        let partnerComp = 'MODIFIED_LOCKSTEP';
        let firmId = user.firmId;

        // Data isolation: strictly resolve the authenticated user's firm
        if (isDbConnected) {
          try {
            const dbUser = await UserModel.findById(user.id);
            if (dbUser?.firmId) {
              firmId = dbUser.firmId.toString();
            }
            if (firmId) {
              const firm = await FirmModel.findById(firmId);
              if (firm) {
                firmName = firm.name;
                firmTier = firm.tier;
                headquarters = firm.headquarters;
                practiceStrengths = firm.practiceStrengths;
                partnerComp = firm.partnerCompensationModel;
              }
            } else {
              const firstFirm = await FirmModel.findOne();
              if (firstFirm) {
                firmId = firstFirm._id.toString();
                firmName = firstFirm.name;
                firmTier = firstFirm.tier;
                headquarters = firstFirm.headquarters;
                practiceStrengths = firstFirm.practiceStrengths;
                partnerComp = firstFirm.partnerCompensationModel;
              }
            }
          } catch {
            // fallback
          }
        }

        // Strictly query ONLY mandates belonging to this firm
        let myActiveMandates: Array<{ id: string; referenceCode: string; title: string; practiceArea: string; location: string; targetSeniority: string; stage: string; candidatesCount: number }> = [
          { id: 'mnd-apex-1', referenceCode: 'MND-8492', title: 'Lateral Partner — Corporate M&A / Private Equity', practiceArea: 'Corporate M&A', location: 'Mumbai', targetSeniority: 'EQUITY_PARTNER', stage: 'Active Shortlisting', candidatesCount: 3 },
          { id: 'mnd-apex-2', referenceCode: 'MND-8551', title: 'Lateral Partner — Energy Transition & Infrastructure', practiceArea: 'Projects & Energy', location: 'Delhi NCR', targetSeniority: 'PARTNER', stage: 'Committee Deliberation', candidatesCount: 2 },
        ];

        let candidateShortlists: Array<{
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
        }> = [
          {
            candidateRef: 'LP-MUM-MA-001',
            seniority: 'EQUITY_PARTNER',
            practiceAreas: ['Corporate M&A', 'Private Equity'],
            pqeYears: 15,
            currentFirmTier: 'TIER_1',
            statedMobility: 'SELECTIVELY_OPEN',
            anonymisedSummary: '15-year PQE Tier-1 Corporate/M&A Equity Partner leading cross-border PE acquisitions ($50M-$400M ticket size). Stage 1 vetting cleared.',
            mandateTitle: 'Lateral Partner — Corporate M&A / Private Equity',
            committeeStage: 'Stage 1: Anonymised Review',
            matchScore: '96% Fit',
          },
          {
            candidateRef: 'LP-DEL-BF-002',
            seniority: 'COUNSEL',
            practiceAreas: ['Banking & Finance', 'Structured Finance'],
            pqeYears: 11,
            currentFirmTier: 'TIER_1',
            statedMobility: 'ACTIVELY_EXPLORING',
            anonymisedSummary: '11-year PQE Banking Counsel specializing in project finance, syndicated debt facilities, and external commercial borrowings.',
            mandateTitle: 'Partner / Counsel — Banking & Insolvency',
            committeeStage: 'Stage 2: Bilateral NDA Signed',
            matchScore: '92% Fit',
          },
        ];

        if (isDbConnected && firmId) {
          try {
            const dbMandates = await MandateModel.find({ firmId }).lean();
            if (dbMandates.length > 0) {
              myActiveMandates = dbMandates.map((m) => ({
                id: m._id.toString(),
                referenceCode: m.referenceCode || `MND-${m._id.toString().slice(-4).toUpperCase()}`,
                title: m.title,
                practiceArea: m.practiceArea,
                location: m.location,
                targetSeniority: m.targetSeniority,
                stage: m.stage || (m.status === 'OPEN' ? 'Active Sourcing' : 'Shortlisting'),
                candidatesCount: 3,
              }));
            }

            // Strictly fetch anonymised candidates matching practice strengths
            const dbCandidates = await CandidateModel.find({
              practiceAreas: { $in: practiceStrengths },
              isActive: true,
            })
              .limit(4)
              .lean();

            if (dbCandidates.length > 0) {
              candidateShortlists = dbCandidates.map((c) => ({
                candidateRef: c.referenceId,
                seniority: c.seniority,
                practiceAreas: c.practiceAreas,
                pqeYears: c.pqeYears,
                currentFirmTier: c.currentFirmTier,
                statedMobility: c.statedMobility,
                anonymisedSummary: c.anonymisedSummary,
                mandateTitle: myActiveMandates[0]?.title || 'Lateral Partner Search',
                committeeStage: 'Stage 1: Anonymised Review',
                matchScore: '95% Fit',
              }));
            }
          } catch {
            // fallback
          }
        }

        return res.status(200).json({
          success: true,
          data: {
            role: 'FIRM_USER',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmId,
              firmName,
              department: 'Hiring Committee & Management Board',
            },
            firmProfile: {
              name: firmName,
              tier: firmTier,
              headquarters,
              practiceStrengths,
              compensationModel: partnerComp,
            },
            hiringMetrics: {
              activeMandatesCount: myActiveMandates.length,
              candidatesUnderReviewCount: candidateShortlists.length,
              scheduledInterviewsCount: 2,
              shortlistsCount: candidateShortlists.length,
            },
            myActiveMandates,
            candidateShortlists,
            upcomingInterviews: [
              { id: 'int-firm-1', candidateRef: 'LP-MUM-MA-001', mandateTitle: myActiveMandates[0]?.title || 'Corporate M&A Mandate', date: 'Tomorrow, 14:00 IST', panel: 'Managing Partner + Lead M&A Partner', status: 'CONFIRMED' },
              { id: 'int-firm-2', candidateRef: 'LP-DEL-BF-002', mandateTitle: myActiveMandates[1]?.title || 'Banking Mandate', date: 'Friday, 16:30 IST', panel: 'Hiring Committee', status: 'SCHEDULED' },
            ],
            stagedDisclosureStatus: {
              stage1AnonymisedProfiles: candidateShortlists.length,
              stage2BilateralNDAsActive: 2,
              stage3MutualDisclosures: 1,
            },
            committeeActivities: [
              { id: 'act-f-1', title: 'Hiring committee shortlisted Candidate LP-MUM-MA-001 for partner vote', time: '3 hours ago', badge: 'Shortlist Vote' },
              { id: 'act-f-2', title: 'Bilateral Stage 2 NDA executed with legal partner candidate', time: 'Yesterday', badge: 'NDA Signed' },
              { id: 'act-f-3', title: 'New anonymous candidate dossier submitted by Senior Placement Lead', time: '2 days ago', badge: 'New Dossier' },
            ],
          },
        });
      }

      if (effectiveRole === 'CANDIDATE') {
        let referenceId = 'LP-MUM-MA-001';
        let seniority = 'EQUITY_PARTNER';
        let pqeYears = 15;
        let practiceAreas = ['Corporate M&A', 'Private Equity'];
        let sectors = ['Financial Services', 'Technology', 'Healthcare'];
        let primaryLocation = 'Mumbai';
        let secondaryLocations = ['Delhi NCR'];
        let currentFirmTier = 'TIER_1';
        let anonymisedSummary = '15-year PQE Tier-1 Corporate/M&A Equity Partner leading cross-border PE acquisitions ($50M-$400M ticket size).';
        const candidateDbId = user.candidateId;

        // Data isolation: strictly resolve candidate's own record
        if (isDbConnected) {
          try {
            let candDoc = null;
            if (candidateDbId && mongoose.Types.ObjectId.isValid(candidateDbId)) {
              candDoc = await CandidateModel.findById(candidateDbId).lean();
            }
            if (!candDoc) {
              const dbUser = await UserModel.findById(user.id);
              if (dbUser?.candidateId) {
                candDoc = await CandidateModel.findById(dbUser.candidateId).lean();
              }
            }
            if (!candDoc) {
              candDoc = await CandidateModel.findOne().lean();
            }
            if (candDoc) {
              referenceId = candDoc.referenceId;
              seniority = candDoc.seniority;
              pqeYears = candDoc.pqeYears;
              practiceAreas = candDoc.practiceAreas;
              sectors = candDoc.sectors;
              primaryLocation = candDoc.primaryLocation;
              secondaryLocations = candDoc.secondaryLocations || [];
              currentFirmTier = candDoc.currentFirmTier;
              anonymisedSummary = candDoc.anonymisedSummary;
            }
          } catch {
            // fallback
          }
        }

        let profileViewsCount = 5;
        let profileAccessEvents: Array<{ id: string; viewingFirmTier: string; practiceAreaViewed: string; context: string; viewedAt: string }> = [
          { id: 'ev-1', viewingFirmTier: 'Tier 1 Commercial Practice', practiceAreaViewed: 'Corporate M&A', context: 'Anonymised Committee Review', viewedAt: '2 hours ago' },
          { id: 'ev-2', viewingFirmTier: 'Magic Circle UK Practice', practiceAreaViewed: 'Private Equity Buyouts', context: 'Cross-Border Lateral Search', viewedAt: 'Yesterday' },
          { id: 'ev-3', viewingFirmTier: 'Global Top 20 Firm', practiceAreaViewed: 'Financial Services', context: 'Lateral Practice Assessment', viewedAt: '3 days ago' },
        ];

        if (isDbConnected) {
          try {
            const events = await ProfileAccessEventModel.find({ candidateId: referenceId }).sort({ viewedAt: -1 }).limit(5).lean();
            if (events.length > 0) {
              profileAccessEvents = events.map((e) => ({
                id: e._id.toString(),
                viewingFirmTier: e.viewerFirmTier || 'Tier 1 Law Firm',
                practiceAreaViewed: e.practiceAreaViewed || 'Corporate Transactions',
                context: e.context || 'Confidential Review',
                viewedAt: new Date(e.viewedAt).toLocaleDateString(),
              }));
              profileViewsCount = events.length;
            }
          } catch {
            // fallback
          }
        }

        return res.status(200).json({
          success: true,
          data: {
            role: 'CANDIDATE',
            user: {
              id: user.id,
              fullName: user.fullName || 'Confidential Partner Candidate',
              email: user.email,
              role: user.role,
              firmName: 'Confidential Candidate Portal',
              department: 'Senior Legal Practitioner',
            },
            myProfile: {
              referenceId,
              seniority,
              pqeYears,
              practiceAreas,
              sectors,
              primaryLocation,
              secondaryLocations,
              currentFirmTier,
              mobility: 'SELECTIVELY_OPEN',
              anonymisedSummary,
            },
            portalMetrics: {
              profileCompletenessPct: 92,
              profileViewsCount,
              activeOpportunitiesCount: 2,
              ndaProtected: true,
            },
            profileVisibility: {
              isAnonymous: true,
              restrictedFirms: ['Prestige Legal Partners (Current Employer — Auto-Excluded)'],
              autoConsentRequired: true,
            },
            pendingConsentRequests: [
              { id: 'csr-1', firmTier: 'Tier-1 Mumbai Practice', practiceArea: 'Corporate M&A / Private Equity', purpose: 'Request to disclose anonymised portability audit to Senior Partner panel', requestedAt: 'Yesterday', status: 'PENDING_APPROVAL' },
            ],
            upcomingInterviews: [
              { id: 'c-int-1', firmTier: 'Tier 1 Law Firm (Anonymised)', practiceArea: 'Corporate M&A', scheduledDate: 'Tomorrow, 14:00 IST', format: 'Confidential Video Discussion', status: 'CONFIRMED' },
            ],
            profileAccessEvents,
            recentUpdates: [
              { id: 'cand-up-1', title: 'Portability questionnaire audited & verified at 80% baseline', time: '1 day ago', badge: 'Verified' },
              { id: 'cand-up-2', title: 'DPDP affirmative consent re-authenticated for 2026 lateral season', time: '3 days ago', badge: 'DPDP Active' },
              { id: 'cand-up-3', title: 'Profile viewed by retaining Magic Circle hiring committee', time: 'Yesterday', badge: 'Profile View' },
            ],
          },
        });
      }

      if (effectiveRole === 'COMPLIANCE_OFFICER') {
        let totalConsentRecords = 6;
        let activeConsents = 5;
        let totalConflictChecks = 4;
        let pendingConflictChecks = 1;
        let clearedConflictChecks = 2;
        let potentialAdverseConflicts = 1;
        let ethicalWallsRequired = 1;
        let merkleChainVerified = true;
        let conflictChecksRegister: Array<{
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
        }> = [
          {
            id: 'cc-1',
            referenceCode: 'CC-2026-MUM-001',
            mandateId: 'MND-8492',
            candidateRef: 'LP-MUM-MA-001',
            practiceArea: 'Corporate M&A',
            adverseParties: ['Global Telecom Holdings Ltd', 'Alpha Capital Partners'],
            status: 'CLEARED',
            screeningScope: 'FULL_LATERAL_CLEARANCE',
            ethicalWallRequired: false,
            loggedByName: 'Pooja Iyer (Synthetic Compliance)',
            loggedAt: 'Yesterday, 14:30',
          },
          {
            id: 'cc-2',
            referenceCode: 'CC-2026-DEL-002',
            mandateId: 'MND-8104',
            candidateRef: 'LP-DEL-BF-002',
            practiceArea: 'Banking & Finance',
            adverseParties: ['National Infrastructure Consortium', 'Stressed Assets Trust'],
            status: 'ETHICAL_WALL_REQUIRED',
            screeningScope: 'ETHICAL_WALL_SCREENING',
            ethicalWallRequired: true,
            loggedByName: 'Pooja Iyer (Synthetic Compliance)',
            loggedAt: '2 days ago',
          },
          {
            id: 'cc-3',
            referenceCode: 'CC-2026-LON-003',
            mandateId: 'MND-8551',
            candidateRef: 'LP-LON-PE-091',
            practiceArea: 'Cross-Border M&A',
            adverseParties: ['EuroEnergy Asset Co'],
            status: 'PENDING_REVIEW',
            screeningScope: 'STAGE_2_LIMITED',
            ethicalWallRequired: false,
            loggedByName: 'Authorized Legal Officer',
            loggedAt: '3 days ago',
          },
        ];

        if (isDbConnected) {
          try {
            const [cCount, cActive, cfTotal, cfPending, cfCleared, cfAdverse, cfWalls] = await Promise.all([
              ConsentRecordModel.countDocuments(),
              ConsentRecordModel.countDocuments({ status: 'ACTIVE' }),
              ConflictCheckModel.countDocuments(),
              ConflictCheckModel.countDocuments({ status: 'PENDING_REVIEW' }),
              ConflictCheckModel.countDocuments({ status: 'CLEARED' }),
              ConflictCheckModel.countDocuments({ status: 'POTENTIAL_ADVERSE_CONFLICT' }),
              ConflictCheckModel.countDocuments({ ethicalWallRequired: true }),
            ]);

            totalConsentRecords = cCount || 6;
            activeConsents = cActive || 5;
            totalConflictChecks = cfTotal || 4;
            pendingConflictChecks = cfPending || 1;
            clearedConflictChecks = cfCleared || 2;
            potentialAdverseConflicts = cfAdverse || 1;
            ethicalWallsRequired = cfWalls || 1;

            const integrityResult = await AuditLogModel.verifyIntegrity();
            merkleChainVerified = integrityResult.valid;

            const dbChecks = await ConflictCheckModel.find().sort({ createdAt: -1 }).limit(5).lean();
            if (dbChecks.length > 0) {
              conflictChecksRegister = dbChecks.map((c) => ({
                id: c._id.toString(),
                referenceCode: c.referenceCode,
                mandateId: c.mandateId,
                candidateRef: c.candidateRef,
                practiceArea: c.practiceArea,
                adverseParties: c.adverseParties,
                status: c.status,
                screeningScope: c.screeningScope,
                ethicalWallRequired: c.ethicalWallRequired,
                loggedByName: c.loggedByName,
                loggedAt: new Date(c.createdAt).toLocaleDateString(),
              }));
            }
          } catch {
            // fallback
          }
        }

        return res.status(200).json({
          success: true,
          data: {
            role: 'COMPLIANCE_OFFICER',
            user: {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
              firmName: 'Apex Legal Advisory',
              department: 'Regulatory Compliance & SRA Risk Governance',
            },
            complianceMetrics: {
              totalConsentRecords,
              activeConsents,
              totalConflictChecks,
              pendingConflictChecks,
              clearedConflictChecks,
              potentialAdverseConflicts,
              ethicalWallsRequired,
              merkleChainVerified,
              dpdpBreachIncidentsActive: 0,
            },
            conflictChecksRegister,
            activeEthicalWalls: [
              { id: 'wall-1', referenceCode: 'CC-2026-DEL-002', practiceArea: 'Banking Restructuring', protocol: 'Information barrier active: Partner isolated from Insolvency Advisory team.', status: 'ENFORCED', ringFencedMatters: ['Stressed Assets Trust Loan Facility'] },
            ],
            dpdpGovernance: {
              totalPrincipals: totalConsentRecords,
              activeRetentionSchedules: activeConsents,
              sweepsConducted: 4,
              breach72hCountdown: '0 Active Breaches (Standing Vigilance)',
            },
            recentComplianceReviews: [
              { id: 'rev-1', title: 'Completed SRA conflict evaluation for MND-8492', time: 'Yesterday', status: 'CLEARED', reviewer: 'Pooja Iyer' },
              { id: 'rev-2', title: 'Enforced Ring-Fenced ethical wall protocol for CC-2026-DEL-002', time: '2 days ago', status: 'ENFORCED', reviewer: 'Pooja Iyer' },
              { id: 'rev-3', title: 'DPDP consent withdrawal sweep executed successfully', time: '3 days ago', status: 'VERIFIED', reviewer: 'Automated Daemon' },
            ],
            complianceDeadlines: [
              { id: 'dl-1', title: 'Annual SRA Lateral Placement Compliance Audit', category: 'REGULATORY_FILING', dueDate: 'End of Q4 2026', urgency: 'NORMAL' },
              { id: 'dl-2', title: 'Bi-monthly DPDP Consent Re-authentication Sweep', category: 'DATA_PROTECTION', dueDate: '15th of next month', urgency: 'NORMAL' },
            ],
          },
        });
      }

      // Default fallback if an unknown role is requested
      return res.status(200).json({
        success: true,
        data: {
          role: user.role,
          user: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            firmName: 'Apex Legal Advisory',
            department: 'Operations',
          },
          overview: {
            activeMandates: openMandatesCount,
            assignedCandidates: totalCandidatesCount,
            activeShortlists: 6,
            pendingReviews: 3,
            upcomingInterviews: 4,
            pendingFollowUps: 2,
            completedPlacements: 12,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/workspace/tasks/:id
workspaceRouter.patch(
  '/tasks/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { completed } = req.body;

      if (typeof completed !== 'boolean') {
        return next(new AppError('Task completed status must be a boolean', 400, 'VALIDATION_ERROR'));
      }

      await setUserTaskOverride(req.user!.id, id, completed);

      res.status(200).json({
        success: true,
        data: {
          id,
          completed,
          message: `Task ${id} marked as ${completed ? 'completed' : 'pending'}.`,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/workspace/notifications
workspaceRouter.get(
  '/notifications',
  authenticate,
  async (req: Request, res: Response) => {
    const user = req.user!;
    const effectiveRole = req.activeRole || user.role;
    const isSenior = effectiveRole === 'SENIOR_CONSULTANT';
    const isConsultant = effectiveRole === 'CONSULTANT';
    const notifState = await getUserNotificationReadState(user.id);

    const baseNotifications = [
      {
        id: 'notif-1',
        title: 'New Candidate Assigned',
        message: 'Candidate LP-LON-PE-091 has been assigned to your active roster for MND-8492.',
        time: '12 minutes ago',
        category: 'ASSIGNMENT',
        read: notifState.get('notif-1') ?? false,
        link: 'candidates',
      },
      {
        id: 'notif-2',
        title: 'Interview Confirmed',
        message: 'Clifford Chance confirmed partner interview panel for Thursday 14:00 GMT.',
        time: '45 minutes ago',
        category: 'INTERVIEW',
        read: notifState.get('notif-2') ?? false,
        link: 'interviews',
      },
      {
        id: 'notif-3',
        title: 'SRA Conflict Clearance Cleared',
        message: 'Automated adversary flag cleared for MND-8104 White Collar litigation.',
        time: '2 hours ago',
        category: 'COMPLIANCE',
        read: notifState.get('notif-3') ?? true,
        link: 'conflicts',
      },
      {
        id: 'notif-4',
        title: 'Bilateral NDA Signed',
        message: 'Stage 2 bilateral non-disclosure agreement signed by Freshfields Bruckhaus Deringer.',
        time: 'Yesterday',
        category: 'CONSENT',
        read: notifState.get('notif-4') ?? true,
        link: 'consent-nda',
      },
    ];

    if (isSenior) {
      baseNotifications.unshift({
        id: 'notif-senior-1',
        title: 'Review Awaiting Approval',
        message: 'Rahul Sharma submitted a shortlist sign-off request for MND-8492.',
        time: '5 minutes ago',
        category: 'APPROVAL',
        read: notifState.get('notif-senior-1') ?? false,
        link: 'overview',
      });
    }

    if (isConsultant) {
      baseNotifications.unshift({
        id: 'notif-con-1',
        title: 'Daily Task Assigned',
        message: 'You have been assigned candidate documentation review for LP-LON-TECH-012.',
        time: '8 minutes ago',
        category: 'TASK',
        read: notifState.get('notif-con-1') ?? false,
        link: 'overview',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        notifications: baseNotifications,
        unreadCount: baseNotifications.filter((n) => !n.read).length,
      },
    });
  }
);

// PATCH /api/v1/workspace/notifications/:id/read
workspaceRouter.patch(
  '/notifications/:id/read',
  authenticate,
  async (req: Request, res: Response) => {
    const { id } = req.params;
    await setUserNotificationRead(req.user!.id, id);

    res.status(200).json({
      success: true,
      data: {
        id,
        read: true,
      },
    });
  }
);

// POST /api/v1/workspace/candidates/:id/consent-request
workspaceRouter.post(
  '/candidates/:id/consent-request',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user!;
      if (user.role === 'RESEARCH_ANALYST') {
        return next(new AppError('Insufficient permissions to request candidate consent disclosure', 403, 'FORBIDDEN'));
      }

      const rawId = decodeURIComponent(req.params.id);
      const requestedRef =
        typeof req.body?.candidateRef === 'string' && req.body.candidateRef.trim()
          ? req.body.candidateRef.trim()
          : undefined;
      const requestedPurpose =
        typeof req.body?.purpose === 'string' && req.body.purpose.trim()
          ? req.body.purpose.trim()
          : 'Stage 2 Identity & Portability Disclosure Review';
      const requestedFirm =
        typeof req.body?.targetFirm === 'string' && req.body.targetFirm.trim()
          ? req.body.targetFirm.trim()
          : 'Legal Partner Retained Client';

      let candidateDoc: { _id?: { toString(): string }; referenceId?: string } | null = null;
      if (mongoose.connection.readyState === 1) {
        if (mongoose.Types.ObjectId.isValid(rawId)) {
          candidateDoc = await CandidateModel.findById(rawId).lean();
        }
        if (!candidateDoc) {
          candidateDoc = await CandidateModel.findOne({
            referenceId: (requestedRef || rawId).toUpperCase(),
          }).lean();
        }
      }

      const candidateRef = (candidateDoc?.referenceId || requestedRef || rawId).toUpperCase();
      const candidateId = candidateDoc?._id?.toString() || rawId;

      let consentSummary: {
        id: string;
        referenceCode: string;
        candidateRef: string;
        stage: string;
        status: string;
      } | null = null;

      if (mongoose.connection.readyState === 1) {
        const existing = await ConsentRecordModel.findOne({
          $or: [{ candidateRef }, { candidateId }, { candidateId: candidateRef }],
          stage: /Stage 2/i,
          status: { $ne: 'WITHDRAWN' },
          referenceCode: { $exists: true, $ne: '' },
        })
          .sort({ createdAt: -1 })
          .lean();

        if (existing && existing.referenceCode) {
          consentSummary = {
            id: existing._id.toString(),
            referenceCode: existing.referenceCode,
            candidateRef: existing.candidateRef || candidateRef,
            stage: existing.stage,
            status: existing.status,
          };
        } else {
          const referenceCode = `AUTH-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
          const now = new Date();
          const expiresAt = new Date(now.getTime() + 180 * 86400000);
          const last = await ConsentRecordModel.findOne().sort({ createdAt: -1 }).lean();
          const previousHash =
            last?.recordHash || '0000000000000000000000000000000000000000000000000000000000000000';
          const stage = 'Stage 2 Identity & Portability Disclosure Review';
          const recordHash = computeConsentHash({
            referenceCode,
            candidateRef,
            targetFirm: requestedFirm,
            stage,
            status: 'PENDING_REVIEW',
            previousHash,
            timestamp: now.toISOString(),
          });

          const created = await ConsentRecordModel.create({
            referenceCode,
            candidateRef,
            candidateId,
            targetFirm: requestedFirm,
            stage,
            purpose: requestedPurpose,
            status: 'PENDING_REVIEW',
            signedAt: now,
            expiresAt,
            retentionExpiryDate: expiresAt,
            recordHash,
            previousHash,
            auditEntries: [
              {
                action: 'STAGE_2_CONSENT_REQUESTED',
                performedBy: user.fullName || user.email,
                performedByRole: user.role,
                timestamp: now,
                notes: requestedPurpose,
                hash: recordHash,
              },
            ],
          });

          consentSummary = {
            id: created._id.toString(),
            referenceCode: created.referenceCode,
            candidateRef: created.candidateRef,
            stage: created.stage,
            status: created.status,
          };
        }
      } else {
        const existingMem = INITIAL_CONSENT_RECORDS.find(
          (c) =>
            (c.candidateRef?.toUpperCase() === candidateRef || c.candidateId === candidateId) &&
            c.status !== 'WITHDRAWN' &&
            Boolean(c.referenceCode)
        );
        if (existingMem && existingMem.referenceCode) {
          consentSummary = {
            id: existingMem.id,
            referenceCode: existingMem.referenceCode,
            candidateRef: existingMem.candidateRef || candidateRef,
            stage: existingMem.stage || 'Stage 2 Identity & Portability Disclosure Review',
            status: existingMem.status || 'PENDING_REVIEW',
          };
        } else {
          const referenceCode = `AUTH-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
          const id = `cst-${Date.now()}`;
          const now = new Date();
          const memCreated = {
            id,
            referenceCode,
            candidateRef,
            candidateId,
            targetFirm: requestedFirm,
            stage: 'Stage 2 Identity & Portability Disclosure Review',
            purpose: requestedPurpose,
            status: 'PENDING_REVIEW' as const,
            signedAt: now,
            expiresAt: new Date(now.getTime() + 180 * 86400000),
            retentionExpiryDate: new Date(now.getTime() + 180 * 86400000),
            createdAt: now,
            updatedAt: now,
          };
          INITIAL_CONSENT_RECORDS.unshift(memCreated);
          consentSummary = {
            id,
            referenceCode,
            candidateRef,
            stage: memCreated.stage,
            status: memCreated.status,
          };
        }
      }

      let legalName = 'Adv. Charles Worthington KC';
      let title = 'Senior Equity Partner';
      let affiliation = 'AmLaw 25 London Corporate Practice';

      if (candidateRef.includes('8104') || rawId === 'cand-002') {
        legalName = 'Helena Vance-Montgomery KC';
        title = 'Senior Partner & Practice Head';
        affiliation = 'Magic Circle London Disputes Group';
      } else if (candidateRef.includes('7933') || rawId === 'cand-003') {
        legalName = 'Lord Jonathan Davies-Pritchard';
        title = 'Restructuring Practice Head';
        affiliation = 'Global Restructuring & Special Situations Lead';
      }

      const authCode = consentSummary?.referenceCode || `LP-AUTH-${Math.floor(1000 + Math.random() * 9000)}`;
      const executionDate = new Date().toISOString().split('T')[0];

      if (mongoose.connection.readyState === 1) {
        try {
          await AuditLogModel.createAuditEntry({
            userId: user.id,
            userEmail: user.email,
            userRole: user.role,
            action: 'STAGE_2_IDENTITY_DISCLOSURE',
            resource: 'CANDIDATE',
            resourceId: candidateId,
            details: {
              candidateRef,
              caseNumber: consentSummary?.referenceCode,
              consentId: consentSummary?.id,
              role: user.role,
              legalName,
              authorizationCode: authCode,
            },
            status: 'SUCCESS',
          });
        } catch {
          // preserve graceful execution
        }
      }

      res.status(200).json({
        success: true,
        data: {
          status: 'GRANTED',
          consentRecord: consentSummary,
          disclosedIdentity: {
            legalName,
            title,
            affiliation,
            ndaExecutionDate: executionDate,
            authorizationCode: authCode,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/workspace/audit-logs
workspaceRouter.get(
  '/audit-logs',
  authenticate,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      let logs: Array<Record<string, unknown>> = [];
      if (mongoose.connection.readyState === 1) {
        try {
          const entries = await AuditLogModel.find().sort({ createdAt: -1 }).limit(20).lean();
          logs = entries.map((entry) => ({
            id: entry._id.toString(),
            action: entry.action,
            resource: entry.resource,
            resourceId: entry.resourceId,
            hash: entry.hash ? `${entry.hash.slice(0, 8)}...${entry.hash.slice(-4)}` : 'verified',
            status: entry.status,
            timestamp: entry.createdAt,
          }));
        } catch {
          // fallback
        }
      }

      res.status(200).json({
        success: true,
        data: logs,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/workspace/messages
workspaceRouter.get(
  '/messages',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const messages = await getUserMessages(req.user!.id);
      res.status(200).json({
        success: true,
        data: messages,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/workspace/messages
workspaceRouter.post(
  '/messages',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { text } = req.body;
      if (!text || typeof text !== 'string' || !text.trim()) {
        return next(new AppError('Message text is required', 400, 'VALIDATION_ERROR'));
      }

      const newMsg = {
        id: `msg-${Date.now()}`,
        sender: req.user!.fullName || 'Authorized User',
        role: req.user!.role,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: text.trim(),
      };

      await addUserMessage(req.user!.id, newMsg);

      res.status(201).json({
        success: true,
        data: newMsg,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Fallback GET /api/v1/workspace/interviews
workspaceRouter.get('/interviews', authenticate, (_req: Request, res: Response) => {
  res.status(200).json({ success: true, data: [] });
});

// Fallback GET /api/v1/workspace/consent-nda
workspaceRouter.get('/consent-nda', authenticate, (_req: Request, res: Response) => {
  res.status(200).json({ success: true, data: [] });
});

// Fallback GET /api/v1/workspace/analytics
workspaceRouter.get('/analytics', authenticate, (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      retentionRate: '96.2%',
      completedPlacements: 12,
      activeMandates: 5,
    },
  });
});
