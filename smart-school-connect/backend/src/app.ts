import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connectDatabase, isDatabaseConnected } from './config/database';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';
import { allowedOrigins, originGuard } from './middleware/securityMiddleware';
import routes from './routes';
import { asyncHandler } from './utils/http';

const app = express();

app.set('trust proxy', 1); // behind Vercel's proxy: correct client IPs for rate limits
app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    // Exact origins only. A wildcard is never used because cookies require credentials.
    origin: (origin, cb) => cb(null, !origin || allowedOrigins().includes(origin.replace(/\/$/, ''))),
    credentials: true,
  })
);
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());
app.use(originGuard);

// Health: confirms the API is up and whether MongoDB answers. Never exposes credentials.
app.get(
  '/api/health',
  asyncHandler(async (_req, res) => {
    let database: 'connected' | 'unavailable' = 'unavailable';
    try {
      await connectDatabase();
      database = isDatabaseConnected() ? 'connected' : 'unavailable';
    } catch {
      database = 'unavailable';
    }
    res.status(database === 'connected' ? 200 : 503).json({ ok: database === 'connected', service: 'smart-school-connect-api', database, time: new Date().toISOString() });
  })
);

// Every other API route needs the database; reuse the cached connection.
app.use(
  '/api',
  asyncHandler(async (_req, _res, next) => {
    await connectDatabase();
    next();
  }),
  routes
);

app.use(notFoundHandler);
app.use(errorHandler);

// Vercel picks up this default export. Local startup lives in start-local.ts (never calls listen here).
export = app;
