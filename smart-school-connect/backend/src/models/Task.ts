import { Schema, Types, model } from 'mongoose';
import { cleanJson } from './plugins';

export type Priority = 'low' | 'medium' | 'high';

export interface ITask {
  title: string;
  description: string;
  subject: string;
  instructions: string;
  createdBy: Types.ObjectId; // teacher
  classId?: Types.ObjectId;
  assignedStudentIds: Types.ObjectId[];
  assignedParentIds: Types.ObjectId[];
  dueDate: Date;
  priority: Priority;
}

const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    subject: { type: String, required: true, trim: true, maxlength: 40 },
    instructions: { type: String, default: '', maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class' },
    assignedStudentIds: [{ type: Schema.Types.ObjectId, ref: 'User', index: true }],
    assignedParentIds: [{ type: Schema.Types.ObjectId, ref: 'User', index: true }],
    dueDate: { type: Date, required: true, index: true },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  },
  { timestamps: true }
);
cleanJson(taskSchema);

export const Task = model<ITask>('Task', taskSchema);
