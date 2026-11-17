import mongoose, { Schema, Document } from 'mongoose';

export type SettingCategory = 'SECURITY' | 'GOVERNANCE' | 'MATCHING' | 'SYSTEM';

export interface ISystemSetting extends Document {
  key: string;
  value: unknown;
  category: SettingCategory;
  label: string;
  description: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const SystemSettingSchema = new Schema<ISystemSetting>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: Schema.Types.Mixed, required: true },
    category: {
      type: String,
      required: true,
      enum: ['SECURITY', 'GOVERNANCE', 'MATCHING', 'SYSTEM'],
    },
    label: { type: String, required: true },
    description: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true }
);

export const SystemSettingModel = mongoose.model<ISystemSetting>('SystemSetting', SystemSettingSchema);
