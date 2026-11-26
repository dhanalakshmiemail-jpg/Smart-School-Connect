import bcrypt from 'bcryptjs';
import { ClassModel } from '../models/Class';
import { User, UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';

// Compared against when the account does not exist, so timing does not reveal valid emails.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 8);
const BAD_LOGIN = () => new ApiError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
const BAD_PIN = () => new ApiError(401, 'Student code or PIN is incorrect.', 'INVALID_CREDENTIALS');

export async function verifyPassword(email: string, password: string): Promise<UserDoc> {
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || user.status !== 'active') throw BAD_LOGIN();
  return user;
}

export async function verifyStudentPin(studentCode: string, pin: string): Promise<UserDoc> {
  const user = await User.findOne({ studentCode: studentCode.toUpperCase(), role: 'student' }).select('+studentPinHash');
  const ok = await bcrypt.compare(pin, user?.studentPinHash ?? DUMMY_HASH);
  if (!user || !user.studentPinHash || !ok || user.status !== 'active') throw BAD_PIN();
  return user;
}

// What the browser is allowed to know about the signed-in user.
export async function buildProfile(user: UserDoc) {
  const base = { id: String(user._id), name: user.name, email: user.email, role: user.role };

  if (user.role === 'student') {
    const cls = user.classId ? await ClassModel.findById(user.classId) : null;
    return { ...base, studentCode: user.studentCode ?? null, className: cls?.name ?? null };
  }
  if (user.role === 'parent') {
    const kids = await User.find({ _id: { $in: user.linkedStudentIds } }).select('name classId');
    const classes = await ClassModel.find({ _id: { $in: kids.map((k) => k.classId).filter(Boolean) } });
    const className = (id?: unknown) => classes.find((c) => String(c._id) === String(id))?.name ?? null;
    return { ...base, children: kids.map((k) => ({ id: String(k._id), name: k.name, className: className(k.classId) })) };
  }
  const classes = await ClassModel.find({ teacherIds: user._id });
  return { ...base, classes: classes.map((c) => ({ id: String(c._id), name: c.name, grade: c.grade })) };
}
