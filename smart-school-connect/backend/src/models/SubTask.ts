import { HydratedDocument, Schema, Types, model } from 'mongoose';
import { cleanJson } from './plugins';

export interface ISubTask {
  taskId: Types.ObjectId;
  studentId: Types.ObjectId;
  createdByParentId: Types.ObjectId;
  title: string;
  note: string;
  expectedDurationMins?: number;
  order: number;
  batch: number; // batch number the parent releases together
  releaseStatus: 'draft' | 'released';
  status: 'todo' | 'in_progress' | 'completed';
  releasedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
}

const subTaskSchema = new Schema<ISubTask>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdByParentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    note: { type: String, default: '', maxlength: 400 },
    expectedDurationMins: { type: Number, min: 1, max: 600 },
    order: { type: Number, default: 0 },
    batch: { type: Number, default: 1, min: 1, max: 10 },
    releaseStatus: { type: String, enum: ['draft', 'released'], default: 'draft' },
    status: { type: String, enum: ['todo', 'in_progress', 'completed'], default: 'todo' },
    releasedAt: Date,
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);
subTaskSchema.index({ taskId: 1, studentId: 1 });
subTaskSchema.index({ studentId: 1, releaseStatus: 1 });
cleanJson(subTaskSchema);

export type SubTaskDoc = HydratedDocument<ISubTask>;
export const SubTask = model<ISubTask>('SubTask', subTaskSchema);
