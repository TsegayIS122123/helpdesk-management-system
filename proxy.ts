import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAuthenticated } from '@/app/actions/auth';

export async function middleware(request: NextRequest) {
  // Simple check - just see if token exists (no JWT verification)
  const authenticated = await isAuthenticated();
  const path = request.nextUrl.pathname;

  const publicPaths = ['/auth/login', '/auth/register'];
  const isPublicPath = publicPaths.some(p => path.startsWith(p));
  const isProtectedPath = path.startsWith('/dashboard') || path.startsWith('/tickets');

  // Redirect to login if not authenticated and trying to access protected route
  if (!authenticated && isProtectedPath) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  // Redirect to dashboard if authenticated and trying to access auth pages
  if (authenticated && isPublicPath) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Block API routes (we use Server Actions instead)
  if (path.startsWith('/api/')) {
    return NextResponse.json(
      { error: 'API routes are disabled. Use Server Actions.' },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};