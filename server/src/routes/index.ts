import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { authRouter } from './auth.routes.js';

export const v1Router = Router();

// Health check endpoint
v1Router.use('/', healthRouter);

// Authentication & Session endpoints
v1Router.use('/auth', authRouter);
