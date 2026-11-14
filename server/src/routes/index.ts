import { Router } from 'express';
import { healthRouter } from './health.routes.js';

export const v1Router = Router();

// Health check endpoint
v1Router.use('/', healthRouter);
