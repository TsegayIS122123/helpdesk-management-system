import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken, COOKIE_NAME } from '@/lib/auth/token';

export function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const authenticated = token ? verifyToken(token) : false;

  const path = request.nextUrl.pathname;
  const publicPaths = ['/auth/login', '/auth/register'];
  const isPublicPath = publicPaths.some((p) => path.startsWith(p));
  const isProtectedPath = path.startsWith('/dashboard') || path.startsWith('/tickets');

  if (!authenticated && isProtectedPath) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  if (authenticated && isPublicPath) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
