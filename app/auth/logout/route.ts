import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    // Delete the token cookie
    const cookieStore = await cookies();
    cookieStore.delete('token');
    
    // Redirect to login page
    return NextResponse.redirect(new URL('/auth/login', 'http://localhost:3000'));
  } catch (error) {
    console.error('Logout error:', error);
    // Fallback redirect
    return NextResponse.redirect(new URL('/auth/login', 'http://localhost:3000'));
  }
}

// Also handle GET requests (for direct navigation)
export async function GET() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete('token');
    return NextResponse.redirect(new URL('/auth/login', 'http://localhost:3000'));
  } catch (error) {
    return NextResponse.redirect(new URL('/auth/login', 'http://localhost:3000'));
  }
}