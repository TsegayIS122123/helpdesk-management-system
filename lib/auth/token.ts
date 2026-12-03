import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '@/lib/env';

export type TokenPayload = { id: string; email: string; role: Role };

export const COOKIE_NAME = 'token';
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '7d' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as TokenPayload;
  } catch {
    return null;
  }
}
