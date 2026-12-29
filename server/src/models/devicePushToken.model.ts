import mongoose, { Schema, Document } from 'mongoose';

export type PushPlatform = 'ANDROID' | 'IOS';

export interface IDevicePushToken extends Document {
  userId: mongoose.Types.ObjectId;
  token: string;
  deviceRegistrationId?: string;
  platform: PushPlatform;
  isActive: boolean;
  lastRegisteredAt: Date;
  lastDeliveredAt?: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DevicePushTokenSchema = new Schema<IDevicePushToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    token: { type: String, required: true, unique: true, trim: true, maxlength: 256 },
    deviceRegistrationId: { type: String, trim: true, maxlength: 160 },
    platform: { type: String, enum: ['ANDROID', 'IOS'], required: true },
    isActive: { type: Boolean, default: true },
    lastRegisteredAt: { type: Date, default: Date.now },
    lastDeliveredAt: { type: Date },
    revokedAt: { type: Date },
  },
  { timestamps: true }
);

DevicePushTokenSchema.index({ userId: 1, isActive: 1 });

export const DevicePushTokenModel = mongoose.model<IDevicePushToken>(
  'DevicePushToken',
  DevicePushTokenSchema
);
