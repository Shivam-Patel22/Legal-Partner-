import mongoose, { Schema, Document } from 'mongoose';

export interface IConversationParticipant {
  userId: mongoose.Types.ObjectId;
  role: string;
  name: string;
  email: string;
}

export interface IConversation extends Document {
  title: string;
  mandateId?: mongoose.Types.ObjectId;
  participants: IConversationParticipant[];
  lastMessageAt?: Date;
  lastMessagePreview?: string;
  isEncrypted: boolean;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    title: { type: String, required: true, trim: true },
    mandateId: { type: Schema.Types.ObjectId, ref: 'Mandate' },
    participants: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, required: true },
        name: { type: String, required: true },
        email: { type: String, required: true },
      },
    ],
    lastMessageAt: { type: Date, default: Date.now },
    lastMessagePreview: { type: String, default: '' },
    isEncrypted: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const ConversationModel = mongoose.model<IConversation>(
  'Conversation',
  ConversationSchema
);
