import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { getSession } from '@/lib/auth/session';

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (session) redirect('/dashboard');

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-surface px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.12),transparent_65%)]"
      />
      <main id="main" className="relative flex w-full max-w-md flex-col items-center">
        <Link href="/" className="mb-6 flex items-center rounded-lg" aria-label="IntelliDesk home">
          <Logo />
        </Link>
        {children}
        <Link href="/" className="mt-6 text-sm text-gray-500 hover:text-ink">
          Back to home
        </Link>
      </main>
    </div>
  );
}
