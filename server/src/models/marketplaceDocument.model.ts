import mongoose, { Schema, Document } from 'mongoose';

export type DocumentVisibility = 'PRIVATE' | 'BOOKING_PARTICIPANTS' | 'ADMIN_VERIFICATION' | 'JOB_RESUME';

export interface IMarketplaceDocument extends Document {
  ownerId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  bookingId?: mongoose.Types.ObjectId;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  contentBase64: string;
  visibility: DocumentVisibility;
  createdAt: Date;
  updatedAt: Date;
}

const MarketplaceDocumentSchema = new Schema<IMarketplaceDocument>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking' },
    title: { type: String, required: true, trim: true },
    fileName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    storageKey: { type: String, required: true, unique: true, trim: true },
    // ponytail: inline base64 storage capped at 2MB for self-contained deployment; swap to S3/R2 signed URLs when object storage is provisioned
    contentBase64: { type: String, required: true, select: false },
    visibility: {
      type: String,
      required: true,
      enum: ['PRIVATE', 'BOOKING_PARTICIPANTS', 'ADMIN_VERIFICATION', 'JOB_RESUME'],
      default: 'BOOKING_PARTICIPANTS',
    },
  },
  { timestamps: true }
);

MarketplaceDocumentSchema.index({ ownerId: 1, createdAt: -1 });
MarketplaceDocumentSchema.index({ bookingId: 1 });
MarketplaceDocumentSchema.index({ companyId: 1 });

export const MarketplaceDocumentModel = mongoose.model<IMarketplaceDocument>(
  'MarketplaceDocument',
  MarketplaceDocumentSchema
);
