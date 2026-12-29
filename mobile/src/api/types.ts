import { PlatformRole } from '../shared/roles';

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface UserSession {
  id: string;
  email: string;
  role: PlatformRole;
  fullName: string;
  avatarUrl?: string;
  firmId?: string;
  firmName?: string;
  candidateId?: string;
  candidateRef?: string;
}

export interface OtpChallengeResponse {
  otpRequired: true;
  challengeId: string;
  maskedEmail: string;
  expiresInSeconds?: number;
  resendAfterSeconds?: number;
}

export interface AuthSessionResponse {
  user: UserSession;
  token?: string;
  otpRequired?: false;
  trustedDeviceToken?: string;
  trustedDeviceExpiresAt?: string;
}

export type AuthLoginResponse = AuthSessionResponse | OtpChallengeResponse;

export interface AuthMeResponse {
  user: UserSession;
  actualRole: PlatformRole;
  allowedRoleScopes: PlatformRole[];
}

export interface DemoAccount {
  role: PlatformRole;
  label: string;
  email: string;
  password: string;
  description: string;
  isAdmin?: boolean;
}

export interface DashboardTask {
  id: string;
  title: string;
  category: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  deadline: string;
  completed: boolean;
  relatedRef?: string;
}

export interface PipelineCandidate {
  id: string;
  ref: string;
  practice: string;
  seniority: string;
  tier?: string;
  daysInStage?: number;
  placedFirm?: string;
  placedDate?: string;
}

export interface DashboardKpi {
  key: string;
  label: string;
  value: number | string;
  helper?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'alert' | 'accent';
  link?: string;
}

export interface RoleDashboardData {
  role: PlatformRole;
  preview?: boolean;
  user?: {
    id: string;
    fullName: string;
    email: string;
    role: PlatformRole;
    firmName?: string;
    department?: string;
  };
  kpis?: DashboardKpi[];
  overview?: Record<string, number | string>;
  portfolio?: Record<string, number | string>;
  pipeline?: Record<string, { count: number; candidates: PipelineCandidate[] }>;
  tasks?: DashboardTask[];
  dailyTasks?: DashboardTask[];
  pendingResearchTasks?: DashboardTask[];
  recentActivity?: Array<{
    id: string;
    type: string;
    title: string;
    timestamp: string;
    entityRef?: string;
    badge?: string;
  }>;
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
  teamOverview?: {
    teamMandatesCount: number;
    teamPipelineCount: number;
    interviewConversionRate: string;
    recruiterWorkloads?: Array<{
      recruiterName: string;
      title: string;
      activeMandates: number;
      activeCandidates: number;
      capacity: string;
      status: string;
    }>;
  };
  sections?: Record<string, unknown>;
  [key: string]: unknown;
}
