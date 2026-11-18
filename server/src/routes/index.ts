import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { authRouter } from './auth.routes.js';
import { decisionPackRouter } from './decisionPack.routes.js';
import { mandateRouter } from './mandate.routes.js';
import { complianceRouter } from './compliance.routes.js';
import { adminRouter } from './admin.routes.js';
import { workspaceRouter } from './workspace.routes.js';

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

// Compliance & SRA Governance endpoints (Audit Pack Export, Lateral Conflict Checks)
v1Router.use('/compliance', complianceRouter);

// Centralized Super Admin Panel endpoints
v1Router.use('/admin', adminRouter);


