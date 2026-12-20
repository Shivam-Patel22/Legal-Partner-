import mongoose, { Schema, Document } from 'mongoose';

export type AnalyticsEventType =
  | 'PAGE_VIEW'
  | 'ENGAGEMENT'
  | 'REG_VISITED'
  | 'REG_STARTED'
  | 'REG_SUBMITTED'
  | 'REG_COMPLETED'
  | 'REG_FAILED'
  | 'VERIFICATION_COMPLETED'
  | 'LOGIN'
  | 'LOGOUT'
  | 'PRICING_VIEWED'
  | 'PRICING_PLAN_SELECTED'
  | 'BUY_NOW_CLICKED'
  | 'PAYMENT_INITIATED'
  | 'CONTACT_SUBMITTED'
  | 'FEEDBACK_SUBMITTED';

export type TrafficSource = 'ORGANIC' | 'DIRECT' | 'REFERRAL' | 'SOCIAL';
export type DeviceType = 'DESKTOP' | 'MOBILE' | 'TABLET';

export interface IAnalyticsEvent extends Document {
  eventType: AnalyticsEventType;
  sessionId: string;
  visitorId: string;
  isReturning: boolean;
  path: string;
  referrer?: string;
  source: TrafficSource;
  device: DeviceType;
  browser?: string;
  os?: string;
  engagementMs?: number;
  roleTarget?: string;
  planId?: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt: Date;
}

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    eventType: {
      type: String,
      required: true,
      enum: [
        'PAGE_VIEW',
        'ENGAGEMENT',
        'REG_VISITED',
        'REG_STARTED',
        'REG_SUBMITTED',
        'REG_COMPLETED',
        'REG_FAILED',
        'VERIFICATION_COMPLETED',
        'LOGIN',
        'LOGOUT',
        'PRICING_VIEWED',
        'PRICING_PLAN_SELECTED',
        'BUY_NOW_CLICKED',
        'PAYMENT_INITIATED',
        'CONTACT_SUBMITTED',
        'FEEDBACK_SUBMITTED',
      ],
    },
    sessionId: { type: String, required: true, trim: true, maxlength: 120 },
    visitorId: { type: String, required: true, trim: true, maxlength: 120 },
    isReturning: { type: Boolean, default: false },
    path: { type: String, required: true, trim: true, maxlength: 300 },
    referrer: { type: String, trim: true, maxlength: 400 },
    source: {
      type: String,
      enum: ['ORGANIC', 'DIRECT', 'REFERRAL', 'SOCIAL'],
      default: 'DIRECT',
    },
    device: {
      type: String,
      enum: ['DESKTOP', 'MOBILE', 'TABLET'],
      default: 'DESKTOP',
    },
    browser: { type: String, trim: true, maxlength: 60 },
    os: { type: String, trim: true, maxlength: 60 },
    engagementMs: { type: Number, min: 0, max: 3600000 },
    roleTarget: { type: String, trim: true, maxlength: 40 },
    planId: { type: String, trim: true, maxlength: 40 },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AnalyticsEventSchema.index({ createdAt: -1, eventType: 1 });
AnalyticsEventSchema.index({ sessionId: 1, eventType: 1, path: 1, createdAt: -1 });
AnalyticsEventSchema.index({ visitorId: 1, createdAt: -1 });

export const AnalyticsEventModel = mongoose.model<IAnalyticsEvent>(
  'AnalyticsEvent',
  AnalyticsEventSchema
);
