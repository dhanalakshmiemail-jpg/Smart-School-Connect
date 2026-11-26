import { ClassModel } from '../models/Class';
import { IMessage, Message, threadKeyFor } from '../models/Message';
import { Role, User, UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sameId } from '../utils/http';
import { notify } from './notificationService';

export interface Contact { id: string; name: string; role: Role; context: string }

// Who this person is allowed to talk to. Everything else is rejected.
//  - A teacher can talk to parents of students in the teacher's classes.
//  - A parent can talk to teachers of their children's classes.
export async function getContacts(user: UserDoc): Promise<Contact[]> {
  if (user.role === 'teacher') {
    const classes = await ClassModel.find({ teacherIds: user._id });
    const students = await User.find({ role: 'student', classId: { $in: classes.map((c) => c._id) } }).select('name');
    const parents = await User.find({ role: 'parent', status: 'active', linkedStudentIds: { $in: students.map((s) => s._id) } }).select('name linkedStudentIds');
    return parents.map((p) => {
      const kids = students.filter((s) => p.linkedStudentIds.some((id) => sameId(id, s._id))).map((s) => s.name);
      return { id: String(p._id), name: p.name, role: 'parent' as const, context: `Parent of ${kids.join(', ')}` };
    });
  }
  if (user.role === 'parent') {
    const kids = await User.find({ _id: { $in: user.linkedStudentIds } }).select('name classId');
    const classes = await ClassModel.find({ _id: { $in: kids.map((k) => k.classId).filter(Boolean) } });
    const teacherIds = [...new Set(classes.flatMap((c) => c.teacherIds.map(String)))];
    const teachers = await User.find({ _id: { $in: teacherIds }, status: 'active' }).select('name');
    return teachers.map((t) => {
      const taught = classes.filter((c) => c.teacherIds.some((id) => sameId(id, t._id)));
      const kidNames = kids.filter((k) => taught.some((c) => sameId(c._id, k.classId))).map((k) => k.name);
      return { id: String(t._id), name: t.name, role: 'teacher' as const, context: `Teacher of ${kidNames.join(', ')}` };
    });
  }
  return [];
}

const toView = (m: IMessage & { _id: unknown }, viewerId: unknown) => ({
  id: String(m._id),
  senderId: String(m.senderId),
  recipientId: String(m.recipientId),
  subject: m.subject ?? null,
  body: m.body,
  sentAt: m.sentAt,
  readAt: m.readAt ?? null,
  aiAssisted: m.aiAssisted,
  mine: sameId(m.senderId, viewerId),
});

export async function conversations(user: UserDoc) {
  const contacts = await getContacts(user);
  const recent = await Message.find({ $or: [{ senderId: user._id }, { recipientId: user._id }] }).sort({ sentAt: -1 }).limit(500);

  return contacts
    .map((c) => {
      const thread = recent.filter((m) => sameId(m.senderId, c.id) || sameId(m.recipientId, c.id));
      const last = thread[0];
      const unread = thread.filter((m) => sameId(m.senderId, c.id) && sameId(m.recipientId, user._id) && !m.readAt).length;
      return { contact: c, unread, lastMessage: last ? { body: last.body, sentAt: last.sentAt, mine: sameId(last.senderId, user._id) } : null };
    })
    .sort((a, b) => +new Date(b.lastMessage?.sentAt ?? 0) - +new Date(a.lastMessage?.sentAt ?? 0) || a.contact.name.localeCompare(b.contact.name));
}

export async function thread(user: UserDoc, otherId: string) {
  const contact = (await getContacts(user)).find((c) => c.id === otherId);
  if (!contact) throw ApiError.forbidden('You cannot view this conversation.');
  const messages = await Message.find({ threadKey: threadKeyFor(user._id, otherId) }).sort({ sentAt: 1 }).limit(200);
  return { contact, messages: messages.map((m) => toView(m, user._id)) };
}

export async function markThreadRead(user: UserDoc, otherId: string) {
  const contact = (await getContacts(user)).find((c) => c.id === otherId);
  if (!contact) throw ApiError.forbidden('You cannot view this conversation.');
  await Message.updateMany({ threadKey: threadKeyFor(user._id, otherId), recipientId: user._id, readAt: { $exists: false } }, { readAt: new Date() });
}

export async function send(
  user: UserDoc,
  input: { recipientIds?: string[]; classId?: string; subject?: string; body: string; aiAssisted: boolean }
) {
  const contacts = await getContacts(user);
  let recipientIds: string[] = [];

  if (user.role === 'teacher' && input.classId) {
    const cls = await ClassModel.findOne({ _id: input.classId, teacherIds: user._id });
    if (!cls) throw ApiError.forbidden('You do not teach that class.');
    const students = await User.find({ role: 'student', classId: cls._id }).select('_id');
    const parents = await User.find({ role: 'parent', status: 'active', linkedStudentIds: { $in: students.map((s) => s._id) } }).select('_id');
    recipientIds = parents.map((p) => String(p._id)).filter((id) => contacts.some((c) => c.id === id));
  } else {
    recipientIds = [...new Set(input.recipientIds ?? [])];
    if (user.role === 'parent' && recipientIds.length !== 1) throw ApiError.badRequest('Choose one teacher to message.');
  }
  if (!recipientIds.length) throw ApiError.badRequest('There are no linked parents to send this to.');
  if (!recipientIds.every((id) => contacts.some((c) => c.id === id))) {
    throw ApiError.forbidden('You can only message people linked to your classes.');
  }

  const now = new Date();
  await Message.insertMany(
    recipientIds.map((rid) => ({
      senderId: user._id,
      recipientId: rid,
      threadKey: threadKeyFor(user._id, rid),
      subject: input.subject || undefined,
      body: input.body,
      sentAt: now,
      // AI flag only applies to teacher messages; parents do not use the draft flow.
      aiAssisted: user.role === 'teacher' ? input.aiAssisted : false,
    }))
  );
  await notify(recipientIds, {
    title: `New message from ${user.name}`,
    body: input.subject || input.body.slice(0, 80),
    type: 'message',
    relatedId: user._id,
  });
  return { sentTo: recipientIds.length };
}

export async function recentIncoming(user: UserDoc, limit = 3) {
  const msgs = await Message.find({ recipientId: user._id }).sort({ sentAt: -1 }).limit(limit);
  const senders = await User.find({ _id: { $in: msgs.map((m) => m.senderId) } }).select('name');
  return msgs.map((m) => ({
    id: String(m._id),
    from: senders.find((s) => sameId(s._id, m.senderId))?.name ?? 'Unknown',
    fromId: String(m.senderId),
    body: m.body,
    subject: m.subject ?? null,
    sentAt: m.sentAt,
    unread: !m.readAt,
  }));
}
