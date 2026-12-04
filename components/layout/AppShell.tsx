'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Home, Ticket, PlusCircle, LogOut } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import type { AppShellProps } from './AppShell.types';

export default function AppShell({ user, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const items = navItemsForRole(user.role);

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-gray-700 bg-forest lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-gray-700 px-4">
          <Logo light />
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
          <NavList items={items} pathname={pathname} />
        </nav>
        <div className="border-t border-gray-700 p-4">
          <div className="mb-3 rounded-lg bg-white/10 px-3 py-2">
            <p className="text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-gray-300">{user.email}</p>
          </div>
          <p className="mb-3 text-sm text-gray-300">{roleLabels[user.role]}</p>
          <SignOutButton />
        </div>
      </aside>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed right-4 top-4 z-30 rounded-lg bg-white p-2 text-ink shadow-lg hover:bg-gray-100 lg:hidden"
        aria-label="Open menu"
        aria-expanded={mobileOpen}
        aria-controls="mobile-nav"
      >
        <Menu className="h-6 w-6" />
      </button>

      <div
        className={`fixed inset-0 z-40 bg-black/50 lg:hidden ${mobileOpen ? 'block' : 'hidden'}`}
        aria-hidden="true"
      >
        <div className="absolute inset-0" onClick={() => setMobileOpen(false)} />
      </div>

      <div
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-forest transition-transform duration-200 lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-700 px-4">
          <Logo light />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-white hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <nav id="mobile-nav" aria-label="Main" className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
          <NavList items={items} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
        </nav>
        <div className="border-t border-gray-700 p-4">
          <p className="mb-3 text-sm text-gray-300">{roleLabels[user.role]}</p>
          <SignOutButton />
        </div>
      </div>

      <div className="flex-1">
        <main id="main" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
          <p className="border-t border-gray-200 pt-4 text-center text-sm text-gray-500">
            IntelliDesk · Help desk management
          </p>
        </footer>
      </div>
    </div>
  );
}

const roleLabels: Record<AppShellProps['user']['role'], string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  TECHNICAL: 'Technical Staff',
  EMPLOYEE: 'Employee',
};

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
}

function navItemsForRole(role: AppShellProps['user']['role']): NavItem[] {
  if (role === 'ADMIN') {
    return [{ href: '/dashboard', label: 'Dashboard', icon: Home }];
  }
  if (role === 'MANAGER') {
    return [
      { href: '/dashboard', label: 'Dashboard', icon: Home },
      { href: '/tickets', label: 'Tickets', icon: Ticket },
      { href: '/tickets/new', label: 'New ticket', icon: PlusCircle },
    ];
  }
  if (role === 'TECHNICAL') {
    return [
      { href: '/dashboard', label: 'Dashboard', icon: Home },
      { href: '/tickets', label: 'My tickets', icon: Ticket },
    ];
  }
  return [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/tickets', label: 'My tickets', icon: Ticket },
    { href: '/tickets/new', label: 'New ticket', icon: PlusCircle },
  ];
}

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') {
    return pathname === '/dashboard';
  }
  return pathname === href;
}

function navLinkClass(active: boolean) {
  return `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    active ? 'bg-white/10 text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'
  }`;
}

function SignOutButton() {
  return (
    <form action="/auth/logout" method="POST">
      <button
        type="submit"
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-white/10 hover:text-red-200"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </button>
    </form>
  );
}

function NavList({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className={navLinkClass(isActive(pathname, item.href))}
            aria-current={isActive(pathname, item.href) ? 'page' : undefined}
            onClick={onNavigate}
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
