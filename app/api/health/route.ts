import { NextResponse } from 'next/server';
import { checkDatabaseHealth } from '@/lib/health';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { ok } = await checkDatabaseHealth();

  return NextResponse.json(
    { status: ok ? 'ok' : 'error' },
    { status: ok ? 200 : 503 },
  );
}
