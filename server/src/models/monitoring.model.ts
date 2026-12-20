import mongoose, { Schema, Document } from 'mongoose';

export type MonitoringSource = 'FRONTEND' | 'BACKEND' | 'UPTIME';
export type MonitoringSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface IMonitoringIncident extends Document {
  source: MonitoringSource;
  severity: MonitoringSeverity;
  message: string;
  stack?: string;
  path?: string;
  method?: string;
  statusCode?: number;
  responseTimeMs?: number;
  isUp?: boolean;
  environment?: string;
  createdAt: Date;
}

const MonitoringIncidentSchema = new Schema<IMonitoringIncident>(
  {
    source: {
      type: String,
      required: true,
      enum: ['FRONTEND', 'BACKEND', 'UPTIME'],
    },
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
    isUp: { type: Boolean },
    environment: { type: String, trim: true, maxlength: 40 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

MonitoringIncidentSchema.index({ source: 1, createdAt: -1 });
MonitoringIncidentSchema.index({ severity: 1, createdAt: -1 });

export const MonitoringIncidentModel = mongoose.model<IMonitoringIncident>(
  'MonitoringIncident',
  MonitoringIncidentSchema
);
