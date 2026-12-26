import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { authRouter } from './auth.routes.js';
import { decisionPackRouter } from './decisionPack.routes.js';
import { mandateRouter } from './mandate.routes.js';
import { complianceRouter } from './compliance.routes.js';
import { adminRouter } from './admin.routes.js';
import { workspaceRouter } from './workspace.routes.js';
import { placementRouter } from './placement.routes.js';
import { calibrationRouter } from './calibration.routes.js';
import { readinessRouter, integrationPlanRouter } from './readiness.routes.js';
import { certificateRouter } from './certificate.routes.js';
import { clearancePackRouter, clearanceTimingRouter } from './clearancePack.routes.js';
import { dpdpRouter } from './dpdp.routes.js';
import { candidatePortalRouter } from './candidatePortal.routes.js';
import { liftOutRouter } from './liftOut.routes.js';
import { benchMapRouter } from './benchMap.routes.js';
import { aiReadinessRouter } from './aiReadiness.routes.js';
import { firmRouter } from './firm.routes.js';
import { interviewRouter } from './interview.routes.js';
import { messageRouter } from './message.routes.js';
import { analyticsRouter } from './analytics.routes.js';
import { consentRouter, ndaRouter } from './consent.routes.js';
import { portabilityRouter } from './portability.routes.js';
import { settingsRouter } from './settings.routes.js';
import { categoriesRouter } from './categories.routes.js';
import { companiesRouter } from './companies.routes.js';
import { servicesRouter } from './services.routes.js';
import { bookingsRouter } from './bookings.routes.js';
import { documentsRouter } from './documents.routes.js';
import { reviewsRouter } from './reviews.routes.js';
import { notificationsRouter } from './notifications.routes.js';
import { marketplaceAdminRouter } from './marketplaceAdmin.routes.js';
import { catalogueRouter } from './catalogue.routes.js';
import { invoicesRouter } from './invoices.routes.js';
import { razorpayRouter } from './razorpay.routes.js';
import { paymentsRouter } from './payments.routes.js';
import { practiceRouter } from './practice.routes.js';
import { jobsRouter } from './jobs.routes.js';
import { cmsRouter } from './cms.routes.js';
import { cmsAdminRouter } from './cmsAdmin.routes.js';
import { realtimeRouter } from './realtime.routes.js';
import { platformAnalyticsRouter } from './platformAnalytics.routes.js';
import { consultantsRouter } from './consultants.routes.js';
import { requirementsRouter } from './requirements.routes.js';
import { engagementsRouter } from './engagements.routes.js';
import { businessComplianceRouter } from './businessCompliance.routes.js';
import { recommendationsRouter } from './recommendations.routes.js';
import { consultationsRouter } from './consultations.routes.js';
import { workshopsRouter } from './workshops.routes.js';
import { collaborationRouter } from './collaboration.routes.js';

export const v1Router = Router();

// Health check endpoint
v1Router.use('/', healthRouter);

// Authentication & Session endpoints
v1Router.use('/auth', authRouter);

// Workspace & Role-based Dashboard endpoints
v1Router.use('/workspace', workspaceRouter);

// Partner Performance Dashboard & Hiring Decision Pack endpoints (Phase 3)
v1Router.use('/decision-packs', decisionPackRouter);

// Mandates endpoints
v1Router.use('/mandates', mandateRouter);

// Law Firms endpoints
v1Router.use('/firms', firmRouter);

// Lateral Interviews endpoints
v1Router.use('/interviews', interviewRouter);

// Secure Encrypted Messages endpoints
v1Router.use('/messages', messageRouter);

// Compliance & SRA Governance endpoints (Audit Pack Export, Lateral Conflict Checks)
v1Router.use('/compliance', certificateRouter);
v1Router.use('/compliance', complianceRouter);

// Phase 1 Differentiating Features: Placements & Calibration
v1Router.use('/placements', placementRouter);
v1Router.use('/analytics/calibration', calibrationRouter);
v1Router.use('/analytics', analyticsRouter);

// Phase 1 Differentiating Features: Firm Readiness & Integration Plans
v1Router.use('/readiness', readinessRouter);
v1Router.use('/integration-plans', integrationPlanRouter);

// Phase 2 Differentiating Features: Clearance Packs & Timing
v1Router.use('/clearance-packs', clearancePackRouter);
v1Router.use('/analytics/clearance-timing', clearanceTimingRouter);

// Phase 2 Differentiating Features: DPDP Consent Ledger & Workflows
v1Router.use('/dpdp', dpdpRouter);

// Phase 2 Differentiating Features: Candidate-Side Value
v1Router.use('/candidate', candidatePortalRouter);

// Phase 3 Differentiating Features: Team Lift-Out Support
v1Router.use('/lift-outs', liftOutRouter);

// Phase 3 Differentiating Features: Succession & Bench-Depth Map
v1Router.use('/bench-maps', benchMapRouter);

// Phase 3 Differentiating Features: AI-Readiness Tags
v1Router.use('/ai-readiness', aiReadinessRouter);

// Statutory Consent & Bilateral NDA Governance
v1Router.use('/consents', consentRouter);
v1Router.use('/ndas', ndaRouter);

// 10-Dimension Partner Portability Model
v1Router.use('/portability', portabilityRouter);

// Statutory Compliance Settings
v1Router.use('/settings', settingsRouter);

// Centralized Super Admin Panel endpoints
v1Router.use('/admin', adminRouter);

// Legal Services Marketplace endpoints
v1Router.use('/categories', categoriesRouter);
v1Router.use('/companies', companiesRouter);
v1Router.use('/services', servicesRouter);
v1Router.use('/bookings', bookingsRouter);
v1Router.use('/documents', documentsRouter);
v1Router.use('/reviews', reviewsRouter);
v1Router.use('/notifications', notificationsRouter);
v1Router.use('/marketplace-admin', marketplaceAdminRouter);
v1Router.use('/catalogue', catalogueRouter);
v1Router.use('/invoices', invoicesRouter);
v1Router.use('/payments/razorpay', razorpayRouter);
v1Router.use('/payments', paymentsRouter);
v1Router.use('/practice', practiceRouter);
v1Router.use('/jobs', jobsRouter);
v1Router.use('/cms', cmsRouter);
v1Router.use('/cms-admin', cmsAdminRouter);
v1Router.use('/realtime', realtimeRouter);
v1Router.use('/platform-analytics', platformAnalyticsRouter);
v1Router.use('/consultants', consultantsRouter);
v1Router.use('/requirements', requirementsRouter);
v1Router.use('/engagements', engagementsRouter);
v1Router.use('/business-compliance', businessComplianceRouter);
v1Router.use('/recommendations', recommendationsRouter);
v1Router.use('/consultations', consultationsRouter);
v1Router.use('/workshops', workshopsRouter);
v1Router.use('/collaboration', collaborationRouter);


