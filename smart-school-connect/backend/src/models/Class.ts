import { Schema, Types, model } from 'mongoose';
import { cleanJson } from './plugins';

export interface IClass {
  name: string;
  grade: number;
  section: string;
  teacherIds: Types.ObjectId[];
}

const classSchema = new Schema<IClass>(
  {
    name: { type: String, required: true, trim: true },
    grade: { type: Number, required: true },
    section: { type: String, required: true, trim: true },
    teacherIds: [{ type: Schema.Types.ObjectId, ref: 'User', index: true }],
  },
  { timestamps: true }
);
cleanJson(classSchema);

export const ClassModel = model<IClass>('Class', classSchema);
