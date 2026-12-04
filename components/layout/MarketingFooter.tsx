import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { BRAND } from '@/lib/brand';

const productLinks = [
  { href: '/auth/login', label: 'Sign in' },
  { href: '/auth/register', label: 'Get started' },
  { href: '/#features', label: 'Features' },
  { href: '/#solutions', label: 'Solutions' },
];

export default function MarketingFooter() {
  return (
    <footer className="border-t border-gray-200 bg-forest text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <Logo light className="mb-4" />
            <p className="text-sm text-gray-300">{BRAND.description}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-300">Product</h3>
            <ul className="mt-4 space-y-2">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-300 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-300">Support</h3>
            <ul className="mt-4 space-y-2">
              <li>
                <a
                  href="mailto:support@intellidesk.local"
                  className="text-sm text-gray-300 hover:text-white transition-colors"
                >
                  Contact us
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@intellidesk.local"
                  className="text-sm text-gray-300 hover:text-white transition-colors"
                >
                  Documentation
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-300">Company</h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link
                  href="/#about"
                  className="text-sm text-gray-300 hover:text-white transition-colors"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/#contact"
                  className="text-sm text-gray-300 hover:text-white transition-colors"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-gray-700 pt-6">
          <p className="text-sm text-gray-400 text-center">
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
