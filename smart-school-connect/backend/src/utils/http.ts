import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { Types } from 'mongoose';

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

// Consistent success envelope: { ok: true, data }
export const sendOk = (res: Response, data: unknown, status = 200) => res.status(status).json({ ok: true, data });

export const toObjectId = (v: string | Types.ObjectId) => new Types.ObjectId(v);
export const sameId = (a: unknown, b: unknown) => String(a) === String(b);
export const uniqueIds = (ids: unknown[]) => [...new Set(ids.map(String))].map((s) => new Types.ObjectId(s));
