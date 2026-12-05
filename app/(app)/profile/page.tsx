import type { Metadata } from 'next';
import { getAuthenticatedUser } from '@/app/actions/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { UpdateNameForm } from '@/components/profile/UpdateNameForm';
import { ChangePasswordForm } from '@/components/profile/ChangePasswordForm';
import { roleDescriptions, roleLabels } from '@/lib/labels';

export const metadata: Metadata = {
  title: 'Profile',
  description: 'Manage your IntelliDesk account details and password.',
};

export default async function ProfilePage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');

  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { createdAt: true, isActive: true, mustChangePassword: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Profile"
        description="Manage your account details and keep your password up to date."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Account</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Name</dt>
              <dd className="mt-0.5 font-medium text-ink">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Email</dt>
              <dd className="mt-0.5 text-ink">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Role</dt>
              <dd className="mt-0.5 text-ink">
                {roleLabels[user.role]}
                <span className="mt-1 block text-xs text-gray-500">{roleDescriptions[user.role]}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Status</dt>
              <dd className="mt-0.5">
                <span
                  className={
                    account?.isActive
                      ? 'font-medium text-green-700'
                      : 'font-medium text-red-700'
                  }
                >
                  {account?.isActive ? 'Active' : 'Inactive'}
                </span>
              </dd>
            </div>
            {account && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Member since
                </dt>
                <dd className="mt-0.5 text-ink">
                  {new Date(account.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card className="p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Display name
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              This is how your name appears on tickets, comments and activity.
            </p>
            <div className="mt-4">
              <UpdateNameForm initialName={user.name} />
            </div>
          </Card>

          <Card className="p-5">
            <ChangePasswordForm />
          </Card>
        </div>
      </div>
    </div>
  );
}
