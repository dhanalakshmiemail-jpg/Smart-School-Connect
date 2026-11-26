import { HydratedDocument, Schema, Types, model } from 'mongoose';
import { cleanJson } from './plugins';

export type Role = 'teacher' | 'parent' | 'student';

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  status: 'active' | 'disabled';
  linkedParentIds: Types.ObjectId[]; // students -> their parents
  linkedStudentIds: Types.ObjectId[]; // parents -> their children
  classId?: Types.ObjectId; // students -> their class
  studentCode?: string; // students: unique code used with PIN login
  studentPinHash?: string;
  tokenVersion: number; // bump on logout to invalidate old cookies
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['teacher', 'parent', 'student'], required: true, index: true },
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
    linkedParentIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    linkedStudentIds: [{ type: Schema.Types.ObjectId, ref: 'User', index: true }],
    classId: { type: Schema.Types.ObjectId, ref: 'Class', index: true },
    studentCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    studentPinHash: { type: String, select: false },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);
cleanJson(userSchema);

export type UserDoc = HydratedDocument<IUser>;
export const User = model<IUser>('User', userSchema);
