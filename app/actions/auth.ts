'use server';

import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { z } from 'zod';
import type { Prisma, Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { env } from '@/lib/env';
import { getSession, type SessionUser } from '@/lib/auth/session';
import { COOKIE_NAME, COOKIE_MAX_AGE, signToken } from '@/lib/auth/token';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

async function setSessionCookie(payload: {
  id: string;
  email: string;
  role: Role;
}) {
  const token = signToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function loginAction(
  formData: FormData,
): Promise<{ error?: string; success?: boolean }> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get('email') ?? '')
      .trim()
      .toLowerCase(),
    password: String(formData.get('password') ?? ''),
  });

  if (!parsed.success) {
    return { error: 'Invalid email or password' };
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        password: true,
      },
    });

    if (!user || !user.isActive) {
      return { error: 'Invalid email or password' };
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return { error: 'Invalid email or password' };
    }

    await setSessionCookie({ id: user.id, email: user.email, role: user.role });
    return { success: true };
  } catch (error) {
    console.error('Login error:', error);
    return { error: 'Something went wrong' };
  }
}

export async function registerAction(
  formData: FormData,
): Promise<{ error?: string; success?: boolean }> {
  if (env.ALLOW_SELF_REGISTRATION !== 'true') {
    return { error: 'Registration is disabled. Contact an administrator.' };
  }

  const parsed = registerSchema.safeParse({
    name: String(formData.get('name') ?? '').trim(),
    email: String(formData.get('email') ?? '')
      .trim()
      .toLowerCase(),
    password: String(formData.get('password') ?? ''),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { name, email, password } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return { error: 'Email already registered' };
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashed, role: 'EMPLOYEE' },
      select: { id: true, email: true, role: true },
    });

    await setSessionCookie({
      id: user.id,
      email: user.email,
      role: user.role,
    });
    return { success: true };
  } catch (error) {
    console.error('Register error:', error);
    return { error: 'Something went wrong' };
  }
}

export async function getAuthenticatedUser(): Promise<SessionUser | null> {
  return getSession();
}

export async function getUsersByRole(role: Role) {
  const session = await getSession();
  if (!session) return [];
  if (session.role !== 'MANAGER' && session.role !== 'ADMIN') return [];

  const where: Prisma.UserWhereInput = { role, isActive: true };
  if (session.role === 'MANAGER') {
    where.memberships = {
      some: { categoryId: { in: session.categoryIds } },
    };
  }

  return prisma.user.findMany({
    where,
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: 'asc' },
  });
}
