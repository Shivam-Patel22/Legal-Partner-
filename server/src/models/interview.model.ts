import mongoose, { Schema, Document } from 'mongoose';

export interface IInterviewFeedback {
  submittedBy: string;
  submittedAt: Date;
  technicalScore: number; // 1-5
  culturalScore: number; // 1-5
  portabilityScore: number; // 1-5
  recommendation: 'STRONG_HIRE' | 'HIRE' | 'HOLD' | 'NO_HIRE';
  comments: string;
}

export interface IInterview extends Document {
  mandateId?: mongoose.Types.ObjectId;
  mandateTitle: string;
  candidateRef: string;
  firmId?: mongoose.Types.ObjectId;
  firmName: string;
  stage:
    | 'PRELIMINARY_SCREENING'
    | 'PRACTICE_LEADER_INTERVIEW'
    | 'PARTNERSHIP_COMMITTEE_DINNER'
    | 'FINAL_MANAGEMENT_BOARD'
    | 'OFFER_DISCUSSION'
    | 'COMPLETED'
    | 'CANCELLED';
  format: 'IN_PERSON' | 'VIDEO' | 'PHONE' | 'DINNER';
  location: string;
  scheduledAt: Date;
  durationMinutes: number;
  interviewerNames: string[];
  status: 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  bilateralNDAsSealed: boolean;
  notes?: string;
  feedback?: IInterviewFeedback;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewSchema = new Schema<IInterview>(
  {
    mandateId: { type: Schema.Types.ObjectId, ref: 'Mandate' },
    mandateTitle: { type: String, required: true },
    candidateRef: { type: String, required: true, index: true },
    firmId: { type: Schema.Types.ObjectId, ref: 'Firm' },
    firmName: { type: String, required: true },
    stage: {
      type: String,
      required: true,
      enum: [
        'PRELIMINARY_SCREENING',
        'PRACTICE_LEADER_INTERVIEW',
        'PARTNERSHIP_COMMITTEE_DINNER',
        'FINAL_MANAGEMENT_BOARD',
        'OFFER_DISCUSSION',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'PRELIMINARY_SCREENING',
    },
    format: {
      type: String,
      required: true,
      enum: ['IN_PERSON', 'VIDEO', 'PHONE', 'DINNER'],
      default: 'VIDEO',
    },
    location: { type: String, required: true },
    scheduledAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, required: true, default: 60 },
    interviewerNames: [{ type: String, required: true }],
    status: {
      type: String,
      required: true,
      enum: ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'],
      default: 'SCHEDULED',
    },
    bilateralNDAsSealed: { type: Boolean, default: true },
    notes: { type: String },
    feedback: {
      submittedBy: { type: String },
      submittedAt: { type: Date },
      technicalScore: { type: Number, min: 1, max: 5 },
      culturalScore: { type: Number, min: 1, max: 5 },
      portabilityScore: { type: Number, min: 1, max: 5 },
      recommendation: {
        type: String,
        enum: ['STRONG_HIRE', 'HIRE', 'HOLD', 'NO_HIRE'],
      },
      comments: { type: String },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const InterviewModel = mongoose.model<IInterview>('Interview', InterviewSchema);
