import mongoose, { Schema, Document } from 'mongoose';

export interface IWorkspaceState extends Document {
  userId: string;
  taskOverrides: Map<string, boolean>;
  notificationReadState: Map<string, boolean>;
  messages: Array<{
    id: string;
    sender: string;
    role: string;
    time: string;
    text: string;
  }>;
}

const workspaceStateSchema = new Schema<IWorkspaceState>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    taskOverrides: { type: Map, of: Boolean, default: () => new Map() },
    notificationReadState: { type: Map, of: Boolean, default: () => new Map() },
    messages: [
      {
        id: { type: String, required: true },
        sender: { type: String, required: true },
        role: { type: String, required: true },
        time: { type: String, required: true },
        text: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

export const WorkspaceStateModel =
  mongoose.models.WorkspaceState ||
  mongoose.model<IWorkspaceState>('WorkspaceState', workspaceStateSchema);
