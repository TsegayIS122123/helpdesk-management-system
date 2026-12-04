import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import AppShell from '@/components/layout/AppShell';
import type { AppShellUser } from '@/components/layout/AppShell.types';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/auth/login');

  const user: AppShellUser = {
    name: session.name,
    email: session.email,
    role: session.role,
  };

  return (
    <AppShell user={user}>
      {children}
    </AppShell>
  );
}
