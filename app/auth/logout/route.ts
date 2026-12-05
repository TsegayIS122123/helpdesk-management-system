import { NextResponse } from 'next/server';
import { COOKIE_NAME } from '@/lib/auth/token';

export async function POST(request: Request) {
  const response = NextResponse.redirect(new URL('/auth/login', request.url));
  response.cookies.delete(COOKIE_NAME);
  return response;
}

export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL('/auth/login', request.url));
  response.cookies.delete(COOKIE_NAME);
  return response;
}
