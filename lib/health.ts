import { prisma } from '@/lib/prisma';

export interface DatabaseHealth {
  ok: boolean;
  latencyMs: number | null;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealth> {
  try {
    const startedAt = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true, latencyMs: Date.now() - startedAt };
  } catch {
    return { ok: false, latencyMs: null };
  }
}
