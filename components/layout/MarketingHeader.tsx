import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { buttonClasses } from '@/components/ui/Button';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

const navLinkClasses =
  'rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-gray-100';

export interface MarketingHeaderProps {
  isLoggedIn?: boolean;
}

export default function MarketingHeader({ isLoggedIn = false }: MarketingHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center rounded-lg" aria-label="IntelliDesk home">
            <Logo />
          </Link>
          <nav className="hidden gap-1 lg:flex" aria-label="Main">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className={navLinkClasses}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {isLoggedIn ? (
            <Link href="/dashboard" className={buttonClasses({})}>
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link href="/auth/login" className={buttonClasses({ variant: 'ghost' })}>
                Sign in
              </Link>
              <Link href="/auth/register" className={buttonClasses({})}>
                Get started
              </Link>
            </>
          )}
        </div>

        <details className="relative lg:hidden">
          <summary className="cursor-pointer list-none rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
            Menu
          </summary>
          <nav
            className="absolute right-0 top-full z-50 mt-2 flex w-56 flex-col gap-1 rounded-xl border border-gray-200 bg-white p-2 shadow-lg"
            aria-label="Mobile"
          >
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className={navLinkClasses}>
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-gray-200 pt-2">
              {isLoggedIn ? (
                <Link href="/dashboard" className={buttonClasses({})}>
                  Go to dashboard
                </Link>
              ) : (
                <>
                  <Link href="/auth/login" className={buttonClasses({ variant: 'secondary' })}>
                    Sign in
                  </Link>
                  <Link href="/auth/register" className={buttonClasses({})}>
                    Get started
                  </Link>
                </>
              )}
            </div>
          </nav>
        </details>
      </div>
    </header>
  );
}
