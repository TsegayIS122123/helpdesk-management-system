'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  LayoutDashboard,
  Ticket,
  Users,
  FolderOpen,
  ScrollText,
  MessageSquare,
  Settings,
  PlusCircle,
  LogOut,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { buttonClasses } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import type { AppShellProps } from './AppShell.types';

const roleLabels: Record<AppShellProps['user']['role'], string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  TECHNICAL: 'Technical Staff',
  EMPLOYEE: 'Employee',
};

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

function navItemsForRole(role: AppShellProps['user']['role']): NavItem[] {
  if (role === 'ADMIN') {
    return [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/users', label: 'Users', icon: Users },
      { href: '/categories', label: 'Categories', icon: FolderOpen },
      { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
      { href: '/admin/messages', label: 'Messages', icon: MessageSquare },
      { href: '/admin/system', label: 'System', icon: Settings },
    ];
  }
  if (role === 'MANAGER') {
    return [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/tickets', label: 'Tickets', icon: Ticket },
      { href: '/team', label: 'Team workload', icon: Users },
      { href: '/categories', label: 'Categories', icon: FolderOpen },
    ];
  }
  if (role === 'TECHNICAL') {
    return [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/tickets', label: 'My queue', icon: Ticket },
    ];
  }
  return [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/tickets', label: 'My tickets', icon: Ticket },
  ];
}

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname.startsWith(href);
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AppShell({ user, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback(() => {
    setMobileOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, closeMenu]);

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col bg-forest text-white">
        <SidebarContent user={user} pathname={pathname} />
      </aside>

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 lg:hidden">
          <Logo />
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            className="rounded-lg p-2 text-ink hover:bg-gray-100"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>

        <footer className="px-4 pb-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <p className="border-t border-gray-200 pt-4 text-center text-sm text-gray-500">
              IntelliDesk · Help desk management
            </p>
          </div>
        </footer>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={closeMenu} aria-hidden="true" />
          <div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="absolute inset-y-0 left-0 flex w-64 flex-col bg-forest text-white shadow-xl"
          >
            <SidebarContent
              user={user}
              pathname={pathname}
              onNavigate={closeMenu}
              onClose={closeMenu}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarContent({
  user,
  pathname,
  onNavigate,
  onClose,
}: {
  user: AppShellProps['user'];
  pathname: string;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  const items = navItemsForRole(user.role);
  const canCreateTicket = user.role === 'EMPLOYEE' || user.role === 'MANAGER';

  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <Logo light />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-2 text-white hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
        {canCreateTicket && (
          <Link
            href="/tickets/new"
            onClick={onNavigate}
            className={cn(buttonClasses({ variant: 'primary' }), 'mb-4 w-full')}
          >
            <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
            New ticket
          </Link>
        )}
        <nav aria-label="Main">
          <NavList items={items} pathname={pathname} onNavigate={onNavigate} />
        </nav>
      </div>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/profile"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/10"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
            {getInitials(user.name)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-white">{user.name}</span>
            <span className="block truncate text-xs text-gray-300">{roleLabels[user.role]}</span>
          </span>
        </Link>
        <SignOutButton />
      </div>
    </>
  );
}

function SignOutButton() {
  return (
    <form action="/auth/logout" method="POST" className="mt-1">
      <button
        type="submit"
        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-white/10 hover:text-red-200"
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
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              className={navLinkClass(active)}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
            >
              <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function navLinkClass(active: boolean) {
  return cn(
    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    active ? 'bg-white/10 text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white',
  );
}
