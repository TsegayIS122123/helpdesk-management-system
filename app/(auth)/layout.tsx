import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { BRAND } from '@/lib/brand';
import { getSession } from '@/lib/auth/session';

const bullets = [
  'One queue for every team',
  'Clear ownership and tracking',
  'AI assistance coming soon',
];

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (session) redirect('/dashboard');

  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-forest p-12 text-white lg:flex">
        <div className="flex items-center">
          <Logo light />
        </div>
        <div className="max-w-md">
          <h1 className="text-4xl font-semibold leading-tight">{BRAND.tagline}</h1>
          <ul className="mt-8 space-y-3 text-sm text-gray-300">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-200" />
                {bullet}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-gray-400">{BRAND.description}</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 lg:w-1/2 lg:pl-16">
        <main id="main" className="w-full max-w-md">
          <div className="mb-6 flex justify-center lg:justify-start">
            <Logo />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
