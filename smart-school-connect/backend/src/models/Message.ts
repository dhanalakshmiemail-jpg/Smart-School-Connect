import { Schema, Types, model } from 'mongoose';
import { cleanJson } from './plugins';

// One message has exactly one sender and one recipient. A teacher announcement to
// many parents is saved as one message per parent, so each conversation stays private.
export interface IMessage {
  senderId: Types.ObjectId;
  recipientId: Types.ObjectId;
  threadKey: string; // "<smallerId>:<largerId>"
  subject?: string;
  body: string;
  status: 'sent';
  sentAt: Date;
  readAt?: Date;
  aiAssisted: boolean;
}

const messageSchema = new Schema<IMessage>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    threadKey: { type: String, required: true, index: true },
    subject: { type: String, trim: true, maxlength: 100 },
    body: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: ['sent'], default: 'sent' },
    sentAt: { type: Date, default: Date.now },
    readAt: Date,
    aiAssisted: { type: Boolean, default: false },
  },
  { timestamps: true }
);
messageSchema.index({ threadKey: 1, sentAt: 1 });
cleanJson(messageSchema);

export const threadKeyFor = (a: unknown, b: unknown) => [String(a), String(b)].sort().join(':');
export const Message = model<IMessage>('Message', messageSchema);
