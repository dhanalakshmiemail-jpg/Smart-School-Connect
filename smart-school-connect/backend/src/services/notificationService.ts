import { Types } from 'mongoose';
import { Notification, NotificationType } from '../models/Notification';
import type { UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { uniqueIds } from '../utils/http';

export async function notify(
  recipientIds: unknown[],
  data: { title: string; body?: string; type: NotificationType; relatedId?: unknown }
) {
  const ids = uniqueIds(recipientIds);
  if (!ids.length) return;
  await Notification.insertMany(
    ids.map((id) => ({
      recipientId: id,
      title: data.title,
      body: data.body ?? '',
      type: data.type,
      relatedId: data.relatedId ? new Types.ObjectId(String(data.relatedId)) : undefined,
    }))
  );
}

export async function listNotifications(user: UserDoc) {
  const [items, unreadCount] = await Promise.all([
    Notification.find({ recipientId: user._id }).sort({ createdAt: -1 }).limit(40),
    Notification.countDocuments({ recipientId: user._id, readAt: { $exists: false } }),
  ]);
  return { items: items.map((n) => n.toJSON()), unreadCount };
}

export async function markRead(user: UserDoc, id: string) {
  const n = await Notification.findOneAndUpdate({ _id: id, recipientId: user._id }, { readAt: new Date() }, { new: true });
  if (!n) throw ApiError.notFound('Notification not found.');
  return n.toJSON();
}

export async function markAllRead(user: UserDoc) {
  await Notification.updateMany({ recipientId: user._id, readAt: { $exists: false } }, { readAt: new Date() });
}
