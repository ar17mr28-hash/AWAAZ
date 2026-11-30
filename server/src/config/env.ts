import 'dotenv/config';
import { z } from 'zod';

const DEV_FALLBACK_JWT_SECRET = 'awaaz-local-hackathon-dev-secret-key-2026';

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(4000),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    CLIENT_URL: z.string().default('http://localhost:5173'),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').default('file:./dev.db'),
    JWT_SECRET: z.string().optional().default(''),
    JWT_EXPIRES_IN: z.string().default('7d'),
    AI_PROVIDER: z.enum(['auto', 'openai', 'local']).default('auto'),
    AI_API_KEY: z.string().optional().default(''),
    AI_BASE_URL: z.string().default('https://api.openai.com/v1'),
    AI_MODEL: z.string().default('gpt-4o-mini'),
    WISPR_FLOW_API_KEY: z.string().optional().default(''),
    WISPR_FLOW_API_URL: z.string().optional().default(''),
    UPLOAD_DIR: z.string().default('./uploads'),
    MAX_FILE_SIZE_MB: z.coerce.number().positive().max(20).default(5),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.JWT_SECRET.trim().length < 16) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET (min 16 characters) must be explicitly set in production.',
      });
    }
  })
  .transform((data) => ({
    ...data,
    JWT_SECRET:
      data.JWT_SECRET.trim().length >= 16
        ? data.JWT_SECRET.trim()
        : DEV_FALLBACK_JWT_SECRET,
  }));

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
