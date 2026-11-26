import type { Schema } from 'mongoose';

// Clean JSON output: id instead of _id, and never any secret hashes.
export function cleanJson(schema: Schema) {
  schema.set('toJSON', {
    transform(_doc, ret: Record<string, unknown>) {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
      delete ret.studentPinHash;
      delete ret.tokenVersion;
      return ret;
    },
  });
}
