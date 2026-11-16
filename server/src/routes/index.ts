import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { authRouter } from './auth.routes.js';
import { decisionPackRouter } from './decisionPack.routes.js';
import { mandateRouter } from './mandate.routes.js';

export const v1Router = Router();

// Health check endpoint
v1Router.use('/', healthRouter);

// Authentication & Session endpoints
v1Router.use('/auth', authRouter);

// Partner Performance Dashboard & Hiring Decision Pack endpoints (Phase 3)
v1Router.use('/decision-packs', decisionPackRouter);

// Mandates endpoints
v1Router.use('/mandates', mandateRouter);

