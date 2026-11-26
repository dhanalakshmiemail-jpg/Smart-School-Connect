import 'dotenv/config';
import { z } from 'zod';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(5000),
    MONGODB_URI: z.string().min(10, 'MONGODB_URI is required'),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
    FRONTEND_URL: z.string().default('http://localhost:5173'),
    COOKIE_SAMESITE: z.enum(['lax', 'none', 'strict']).default('lax'),
    GEMINI_API_KEY: z.string().optional().default(''),
    GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
    NVIDIA_API_KEY: z.string().optional().default(''),
    NVIDIA_MODEL: z.string().default('nvidia/llama-3.3-nemotron-super-49b-v1'),
    ALLOW_SEED: z.string().optional().default('false'),
  })
  .superRefine((v, ctx) => {
    if (v.NODE_ENV === 'production' && v.JWT_SECRET.length < 32) {
      ctx.addIssue({ code: 'custom', path: ['JWT_SECRET'], message: 'Use at least 32 characters in production' });
    }
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Fail loudly at startup with a readable list (never prints the values).
  const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
  throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
}

const raw = parsed.data;

export const env = {
  ...raw,
  isProduction: raw.NODE_ENV === 'production',
  allowedOrigins: raw.FRONTEND_URL.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
};
