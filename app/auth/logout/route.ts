import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    // Delete the token cookie
    const cookieStore = await cookies();
    cookieStore.delete('token');
    
    // Create response with redirect
    const response = NextResponse.redirect(new URL('/auth/login', process.env.NEXTAUTH_URL || 'http://localhost:3000'));
    
    // Also delete cookie in the response (for safety)
    response.cookies.delete('token');
    
    return response;
  } catch (error) {
    console.error('Logout error:', error);
    // If something fails, still try to redirect
    return NextResponse.redirect(new URL('/auth/login', 'http://localhost:3000'));
  }
}