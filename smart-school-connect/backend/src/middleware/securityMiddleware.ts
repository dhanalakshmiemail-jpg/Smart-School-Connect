import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const allowedOrigins = (): string[] =>
  env.isProduction ? env.allowedOrigins : [...new Set([...env.allowedOrigins, 'http://localhost:5173', 'http://127.0.0.1:5173'])];

// Blocks state-changing requests that come from an origin we do not trust (CSRF defence
// for cookie sessions). Requests without an Origin header (curl, server-to-server) pass.
export function originGuard(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && !allowedOrigins().includes(origin.replace(/\/$/, ''))) {
    return next(ApiError.forbidden('This request origin is not allowed.'));
  }
  next();
}

const limiter = (windowMs: number, limit: number, message: string) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ ok: false, error: { code: 'RATE_LIMITED', message } });
    },
  });

export const loginLimiter = limiter(15 * 60 * 1000, 30, 'Too many sign-in attempts. Try again in a few minutes.');
export const aiLimiter = limiter(60 * 1000, 20, 'Too many AI requests. Wait a minute and try again.');
