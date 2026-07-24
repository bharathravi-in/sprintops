import { config as loadEnv } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';

// Load the monorepo-root .env regardless of the process working directory,
// then fall back to a local .env if one exists.
const here = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: resolve(here, '../../../../.env') });
loadEnv();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().default(4000),
  API_BASE_URL: z.string().url().default('http://localhost:4000'),

  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('30d'),

  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  REDIS_URL: z.string().default('redis://localhost:6379'),

  MAIL_FROM: z.string().default('SprintOps <no-reply@sprintops.dev>'),
});

/**
 * Parsed, validated environment. Import `env` everywhere instead of
 * reading process.env directly so misconfiguration fails fast at boot.
 */
export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;
