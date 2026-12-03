'use server';

import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/app/actions/auth';

export async function getActiveCategories() {
  const user = await getAuthenticatedUser();
  if (!user) return [];

  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true },
  });
}
