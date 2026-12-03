import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  ALLOW_SELF_REGISTRATION: z.enum(['true', 'false']).default('true'),
});

export const env = schema.parse(process.env);
