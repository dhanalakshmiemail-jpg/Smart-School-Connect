import { Schema, Types, model } from 'mongoose';
import { cleanJson } from './plugins';

export type NotificationType = 'task' | 'release' | 'progress' | 'message';

export interface INotification {
  recipientId: Types.ObjectId;
  title: string;
  body: string;
  type: NotificationType;
  relatedId?: Types.ObjectId;
  readAt?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, default: '', maxlength: 300 },
    type: { type: String, enum: ['task', 'release', 'progress', 'message'], required: true },
    relatedId: Schema.Types.ObjectId,
    readAt: Date,
  },
  { timestamps: true }
);
notificationSchema.index({ recipientId: 1, createdAt: -1 });
cleanJson(notificationSchema);

export const Notification = model<INotification>('Notification', notificationSchema);
