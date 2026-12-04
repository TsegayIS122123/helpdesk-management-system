import { getAuthenticatedUser } from '@/app/actions/auth';
import { getTickets, getTicketStats } from '@/app/actions/tickets';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import DashboardStats from '@/components/dashboard/DashboardStats';
import RecentTickets from '@/components/dashboard/RecentTickets';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClasses } from '@/components/ui/Button';
import { UserCog, Wrench, PlusCircle } from 'lucide-react';
import type { Role } from '@prisma/client';

const roleMessages: Record<Role, string> = {
  MANAGER: 'Manage all tickets and team workload',
  TECHNICAL: 'View and manage your assigned tickets',
  EMPLOYEE: 'Track your submitted tickets',
  ADMIN: 'Welcome to the helpdesk',
};

export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');

  const tickets = await getTickets();
  const stats = await getTicketStats();
  const canCreateTicket = user.role === 'EMPLOYEE' || user.role === 'MANAGER';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Welcome back, ${user.name}`}
        description={roleMessages[user.role]}
        actions={
          canCreateTicket ? (
            <Link href="/tickets/new" className={buttonClasses({ variant: 'primary' })}>
              <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
              New Ticket
            </Link>
          ) : undefined
        }
      />

      <DashboardStats stats={stats} role={user.role} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentTickets tickets={tickets.slice(0, 5)} />
        </div>
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">
              Quick Actions
            </h3>

            {canCreateTicket && (
              <Link
                href="/tickets/new"
                className="flex w-full items-center justify-center rounded-lg bg-brand-700 px-4 py-2 text-white transition-colors hover:bg-brand-800"
              >
                <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                New Ticket
              </Link>
            )}

            {user.role === 'MANAGER' && (
              <p className="mt-3 text-center text-xs text-gray-500">
                <UserCog className="mr-1 inline h-4 w-4" aria-hidden="true" />
                Manager: You can assign and manage all tickets
              </p>
            )}

            {user.role === 'TECHNICAL' && (
              <p className="mt-3 text-center text-xs text-gray-500">
                <Wrench className="mr-1 inline h-4 w-4" aria-hidden="true" />
                Technical: You can work on assigned tickets
              </p>
            )}

            {user.role === 'EMPLOYEE' && (
              <p className="mt-3 text-center text-xs text-gray-500">
                📝 Employee: Create tickets and track progress
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
