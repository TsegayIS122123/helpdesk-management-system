import { cache } from 'react';
import { cookies } from 'next/headers';
import type { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { COOKIE_NAME, verifyToken } from '@/lib/auth/token';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  categoryIds: string[];
  mustChangePassword: boolean;
};

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      memberships: { select: { categoryId: true } },
    },
  });
  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    categoryIds: user.memberships.map((m) => m.categoryId),
    mustChangePassword: user.mustChangePassword,
  };
});

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new Error('UNAUTHENTICATED');
  return session;
}

export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const session = await requireSession();
  if (!roles.includes(session.role)) throw new Error('FORBIDDEN');
  return session;
}
