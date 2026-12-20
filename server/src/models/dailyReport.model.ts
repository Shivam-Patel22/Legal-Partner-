import mongoose, { Schema, Document } from 'mongoose';

export interface IDailyAcquisitionReport extends Document {
  reportDate: string; // YYYY-MM-DD in Asia/Kolkata
  timezone: string;
  totalVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  newCustomerRegistrations: number;
  newProviderRegistrations: number;
  trafficSources: Record<string, number>;
  topLandingPages: Array<{ path: string; views: number }>;
  totalConversions: number;
  successfulPayments: number;
  revenue: number;
  paymentFailures: number;
  uptimePercent: number;
  importantErrors: number;
  emailedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DailyAcquisitionReportSchema = new Schema<IDailyAcquisitionReport>(
  {
    reportDate: { type: String, required: true, unique: true, trim: true },
    timezone: { type: String, default: 'Asia/Kolkata' },
    totalVisitors: { type: Number, default: 0 },
    newVisitors: { type: Number, default: 0 },
    returningVisitors: { type: Number, default: 0 },
    newCustomerRegistrations: { type: Number, default: 0 },
    newProviderRegistrations: { type: Number, default: 0 },
    trafficSources: { type: Schema.Types.Mixed, default: {} },
    topLandingPages: {
      type: [{ path: String, views: Number }],
      default: [],
    },
    totalConversions: { type: Number, default: 0 },
    successfulPayments: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 },
    paymentFailures: { type: Number, default: 0 },
    uptimePercent: { type: Number, default: 100 },
    importantErrors: { type: Number, default: 0 },
    emailedAt: { type: Date },
  },
  { timestamps: true }
);

DailyAcquisitionReportSchema.index({ reportDate: -1 });

export const DailyAcquisitionReportModel = mongoose.model<IDailyAcquisitionReport>(
  'DailyAcquisitionReport',
  DailyAcquisitionReportSchema
);
