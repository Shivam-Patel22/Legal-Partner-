import mongoose, { Schema, Document } from 'mongoose';

export interface ICandidateIdentity extends Document {
  candidateId: mongoose.Types.ObjectId;
  encryptedData: string; // Base64 encrypted JSON of { legalName, currentEmployer, personalEmail, phone }
  iv: string; // 12-byte initialization vector (hex)
  authTag: string; // 16-byte authentication tag (hex)
  keyVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const CandidateIdentitySchema = new Schema<ICandidateIdentity>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true, unique: true },
    encryptedData: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
    keyVersion: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export const CandidateIdentityModel = mongoose.model<ICandidateIdentity>(
  'CandidateIdentity',
  CandidateIdentitySchema
);
