import 'dotenv/config';
import { z } from 'zod';
const env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(4310),
    APP_ORIGIN: z.string().url().default('http://localhost:5173'),
    DATABASE_URL: z.string().min(1),
    DATABASE_SSL: z.enum(['verify', 'disable']).optional(),
    JWT_SECRET: z.string().min(32),
    ENCRYPTION_KEY: z.string().regex(/^[a-f\d]{64}$/i),
    DEMO_MODE: z.enum(['true', 'false']).default('false'),
    STORAGE_DIR: z.string().default('.var/reports'),
    AI_PROVIDER: z.enum(['openrouter', 'openai', 'anthropic']).default('openrouter'),
    AI_MODE: z.enum(['auto', 'demonstracao', 'real']).default('auto'),
    OPENROUTER_API_KEY: z.string().default(''),
    OPENROUTER_MODEL: z.string().default('openai/gpt-4.1-mini'),
    EMAIL_ENABLED: z.enum(['true', 'false']).default('false'),
    PROTOCOL_PRESET: z.enum(['demonstracao', 'referenciado']).default('referenciado'),
    OPENAI_API_KEY: z.string().default(''),
    OPENAI_MODEL: z.string().default(''),
    ANTHROPIC_API_KEY: z.string().default(''),
    ANTHROPIC_MODEL: z.string().default(''),
    SMTP_URL: z.string().default(''),
    MAIL_FROM: z.string().default('TEA ASSIST <no-reply@example.com>'),
    PROTOCOL_PATH: z.string().default(''),
  })
  .parse(process.env);
if (env.NODE_ENV === 'production' && env.DEMO_MODE === 'true')
  throw new Error('DEMO_MODE não é permitido em produção.');
export const config = {
  ...env,
  demo: env.DEMO_MODE === 'true',
  production: env.NODE_ENV === 'production',
};

export const emailEnabled = config.EMAIL_ENABLED === 'true';
export function realAnalysisEnabled() {
  const key =
    config.AI_PROVIDER === 'openrouter'
      ? config.OPENROUTER_API_KEY
      : config.AI_PROVIDER === 'openai'
        ? config.OPENAI_API_KEY
        : config.ANTHROPIC_API_KEY;
  return config.AI_MODE === 'real' || (config.AI_MODE === 'auto' && !!key);
}
