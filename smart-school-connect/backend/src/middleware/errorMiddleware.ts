import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Route not found.' } });
};

const fail = (status: number, code: string, message: string, details?: unknown) => ({
  status,
  body: { ok: false, error: { code, message, details } },
});

// Express recognises error handlers by their 4 arguments.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let out;
  if (err instanceof ApiError) out = fail(err.status, err.code, err.message, err.details);
  else if (err instanceof ZodError) out = fail(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', err.flatten().fieldErrors);
  else if (err?.name === 'CastError') out = fail(404, 'NOT_FOUND', 'Record not found.');
  else if (err?.code === 11000) out = fail(409, 'DUPLICATE', 'That value is already in use.');
  else if (err?.type === 'entity.too.large') out = fail(413, 'TOO_LARGE', 'That request is too large.');
  else if (err?.type === 'entity.parse.failed') out = fail(400, 'BAD_JSON', 'The request body is not valid JSON.');
  else {
    // Log server-side only. The browser never receives stack traces or provider errors.
    console.error('[unhandled]', env.isProduction ? err?.message : err);
    out = fail(500, 'SERVER_ERROR', 'Something went wrong on the server. Please try again.');
  }
  res.status(out.status).json(out.body);
};
