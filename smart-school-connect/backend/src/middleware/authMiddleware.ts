import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/http';

export const COOKIE_NAME = 'ssc_session';
const EIGHT_HOURS = 8 * 60 * 60 * 1000;

const baseCookie = (): CookieOptions => ({
  httpOnly: true, // JavaScript in the browser can never read the session
  secure: env.isProduction, // HTTPS only in production
  sameSite: env.COOKIE_SAMESITE,
  path: '/',
});

export function setSessionCookie(res: Response, user: UserDoc) {
  const token = jwt.sign({ sub: String(user._id), tv: user.tokenVersion }, env.JWT_SECRET, { expiresIn: '8h' });
  res.cookie(COOKIE_NAME, token, { ...baseCookie(), maxAge: EIGHT_HOURS });
}

export const clearSessionCookie = (res: Response) => res.clearCookie(COOKIE_NAME, baseCookie());

interface SessionPayload { sub: string; tv: number }

export function readSession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  try {
    return jwt.verify(token, env.JWT_SECRET) as unknown as SessionPayload;
  } catch {
    return null;
  }
}

// Loads the signed-in user from the database on every request, so a disabled
// account or a logged-out session stops working immediately.
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME] as string | undefined;
  if (!token) throw ApiError.unauthorized();
  const payload = readSession(token);
  const expired = new ApiError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
  if (!payload) throw expired;
  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active' || user.tokenVersion !== payload.tv) throw expired;
  req.user = user;
  next();
});

export const authorize =
  (...roles: Array<UserDoc['role']>) =>
  (req: Request, _res: Response, next: NextFunction) =>
    req.user && roles.includes(req.user.role)
      ? next()
      : next(ApiError.forbidden('Your role does not have access to this.'));
