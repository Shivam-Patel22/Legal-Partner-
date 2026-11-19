import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth.middleware.js';
import { MandateModel } from '../models/mandate.model.js';
import { CandidateModel } from '../models/candidate.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { UserModel } from '../models/user.model.js';
import { WorkspaceStateModel } from '../models/workspaceState.model.js';
import { AppError } from '../middleware/errorHandler.js';

export const workspaceRouter = Router();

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

      // Determine effective workspace role
      const effectiveRole = user.role;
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

      // Default or Platform Admin / Super Admin response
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
            department: user.role.includes('ADMIN') ? 'System Governance' : 'Placement Operations',
          },
          adminSummary: {
            totalUsers: totalUsersCount,
            activeMandates: totalMandatesCount,
            activeCandidates: totalCandidatesCount,
            systemHealth: 'OPERATIONAL',
            merkleChainVerified: true,
            adminConsoleUrl: '/admin',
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
    const isSenior = user.role === 'SENIOR_CONSULTANT';
    const isConsultant = user.role === 'CONSULTANT';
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

      const candidateId = req.params.id;
      let legalName = 'Adv. Charles Worthington KC';
      let title = 'Senior Equity Partner';
      let affiliation = 'AmLaw 25 London Corporate Practice';

      if (candidateId.includes('8104') || candidateId === 'cand-002') {
        legalName = 'Helena Vance-Montgomery KC';
        title = 'Senior Partner & Practice Head';
        affiliation = 'Magic Circle London Disputes Group';
      } else if (candidateId.includes('7933') || candidateId === 'cand-003') {
        legalName = 'Lord Jonathan Davies-Pritchard';
        title = 'Restructuring Practice Head';
        affiliation = 'Global Restructuring & Special Situations Lead';
      }

      const authCode = `LP-AUTH-${Math.floor(1000 + Math.random() * 9000)}`;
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
              candidateRef: candidateId,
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
