import mongoose from 'mongoose';
import {
  MonitoringIncidentModel,
  type MonitoringSeverity,
  type MonitoringSource,
} from '../models/monitoring.model.js';

function scrubSensitiveText(input?: string): string | undefined {
  if (!input) return undefined;
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/(password|otp|secret|token|keySecret|apiKey)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]');
}

export async function recordMonitoringIncident(params: {
  source: MonitoringSource;
  category?: string;
  severity?: MonitoringSeverity;
  message: string;
  stack?: string;
  path?: string;
  method?: string;
  statusCode?: number;
  responseTimeMs?: number;
  requestId?: string;
  isUp?: boolean;
  environment?: string;
}) {
  if (mongoose.connection.readyState !== 1) return null;

  const cleanMessage = (scrubSensitiveText(params.message) || 'Unknown error').slice(0, 600);
  const cleanStack = scrubSensitiveText(params.stack)?.slice(0, 4000);
  const cutoff = new Date(Date.now() - 24 * 60 * 60_000);

  // Deduplicate recurring identical unresolved incidents within 24 hours
  const existing = await MonitoringIncidentModel.findOneAndUpdate(
    {
      source: params.source,
      message: cleanMessage,
      path: params.path || undefined,
      resolutionStatus: { $ne: 'RESOLVED' },
      createdAt: { $gte: cutoff },
    },
    {
      $inc: { occurrenceCount: 1 },
      $set: {
        lastOccurredAt: new Date(),
        ...(params.requestId ? { requestId: params.requestId } : {}),
      },
    },
    { new: true }
  );

  if (existing) return existing;

  return MonitoringIncidentModel.create({
    ...params,
    severity: params.severity || 'WARNING',
    message: cleanMessage,
    stack: cleanStack,
    occurrenceCount: 1,
    lastOccurredAt: new Date(),
    resolutionStatus: 'UNRESOLVED',
  });
}
