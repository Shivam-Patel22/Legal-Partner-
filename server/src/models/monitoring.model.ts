import mongoose, { Schema, Document } from 'mongoose';

export type MonitoringSource = 'FRONTEND' | 'BACKEND' | 'UPTIME';
export type MonitoringSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type MonitoringResolutionStatus = 'UNRESOLVED' | 'RESOLVED';

export interface IMonitoringIncident extends Document {
  source: MonitoringSource;
  category?: string;
  severity: MonitoringSeverity;
  message: string;
  stack?: string;
  path?: string;
  method?: string;
  statusCode?: number;
  responseTimeMs?: number;
  requestId?: string;
  isUp?: boolean;
  environment?: string;
  occurrenceCount: number;
  lastOccurredAt: Date;
  resolutionStatus: MonitoringResolutionStatus;
  resolvedAt?: Date;
  resolvedBy?: mongoose.Types.ObjectId;
  resolutionNotes?: string;
  createdAt: Date;
}

const MonitoringIncidentSchema = new Schema<IMonitoringIncident>(
  {
    source: {
      type: String,
      required: true,
      enum: ['FRONTEND', 'BACKEND', 'UPTIME'],
    },
    category: { type: String, trim: true, maxlength: 60 },
    severity: {
      type: String,
      required: true,
      enum: ['INFO', 'WARNING', 'CRITICAL'],
      default: 'WARNING',
    },
    message: { type: String, required: true, trim: true, maxlength: 600 },
    stack: { type: String, maxlength: 4000 },
    path: { type: String, trim: true, maxlength: 300 },
    method: { type: String, trim: true, maxlength: 16 },
    statusCode: { type: Number },
    responseTimeMs: { type: Number, min: 0 },
    requestId: { type: String, trim: true, maxlength: 80 },
    isUp: { type: Boolean },
    environment: { type: String, trim: true, maxlength: 40 },
    occurrenceCount: { type: Number, default: 1, min: 1 },
    lastOccurredAt: { type: Date, default: Date.now },
    resolutionStatus: {
      type: String,
      enum: ['UNRESOLVED', 'RESOLVED'],
      default: 'UNRESOLVED',
    },
    resolvedAt: { type: Date },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolutionNotes: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

MonitoringIncidentSchema.index({ source: 1, resolutionStatus: 1, createdAt: -1 });
MonitoringIncidentSchema.index({ severity: 1, createdAt: -1 });
MonitoringIncidentSchema.index({ source: 1, path: 1, message: 1, resolutionStatus: 1 });

export const MonitoringIncidentModel = mongoose.model<IMonitoringIncident>(
  'MonitoringIncident',
  MonitoringIncidentSchema
);
