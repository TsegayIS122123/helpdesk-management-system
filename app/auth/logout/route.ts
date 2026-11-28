import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete('token');
  return NextResponse.redirect(new URL('/auth/login', 'http://localhost:3000'));
}

export async function GET() {
  const cookieStore = await cookies();
  cookieStore.delete('token');
  return NextResponse.redirect(new URL('/auth/login', 'http://localhost:3000'));
}