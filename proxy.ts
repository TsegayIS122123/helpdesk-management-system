import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken, COOKIE_NAME } from '@/lib/auth/token';
import type { Role } from '@prisma/client';

const protectedPrefixes = [
  '/dashboard',
  '/tickets',
  '/profile',
  '/team',
  '/categories',
  '/admin',
];

const roleRules: { prefix: string; roles: Role[] }[] = [
  { prefix: '/admin', roles: ['ADMIN'] },
  { prefix: '/team', roles: ['MANAGER'] },
  { prefix: '/categories', roles: ['MANAGER', 'ADMIN'] },
];

function matchesPrefix(path: string, prefix: string) {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const payload = token ? verifyToken(token) : null;

  const path = request.nextUrl.pathname;
  if (path === '/api/health') {
    return NextResponse.next();
  }

  const isProtectedPath = protectedPrefixes.some((prefix) =>
    matchesPrefix(path, prefix),
  );

  if (!payload && isProtectedPath) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  if (payload) {
    const rule = roleRules.find((entry) => matchesPrefix(path, entry.prefix));
    if (rule && !rule.roles.includes(payload.role)) {
      return NextResponse.rewrite(new URL('/_not-found', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|_not-found).*)'],
};
