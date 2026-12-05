import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import AppShell from '@/components/layout/AppShell';
import { ChangePasswordForm } from '@/components/profile/ChangePasswordForm';
import type { AppShellUser } from '@/components/layout/AppShell.types';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/auth/login');

  const user: AppShellUser = {
    name: session.name,
    email: session.email,
    role: session.role,
  };

  if (session.mustChangePassword) {
    return (
      <AppShell user={user}>
        <div className="mx-auto max-w-lg">
          <div className="rounded-xl border border-amber-200 bg-white p-6 shadow-sm">
            <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Your account requires a new password before you can continue.
            </div>
            <h1 className="mt-4 text-xl font-semibold text-ink">Choose a new password</h1>
            <p className="mt-1 text-sm text-gray-500">
              Enter your current temporary password, then choose a new one. After saving, the rest of
              the workspace becomes available.
            </p>
            <div className="mt-5">
              <ChangePasswordForm heading={false} />
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return <AppShell user={user}>{children}</AppShell>;
}
