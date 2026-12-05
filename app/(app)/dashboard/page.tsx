import { getAuthenticatedUser } from '@/app/actions/auth';
import { getDashboardData, type TicketListItem } from '@/app/actions/tickets';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  PlusCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  Inbox,
  Users,
  FolderOpen,
  Wrench,
  BarChart3,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonClasses } from '@/components/ui/Button';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import type { Role } from '@prisma/client';

const roleMessages: Record<Role, string> = {
  MANAGER: 'Manage all tickets and team workload',
  TECHNICAL: 'View and manage your assigned tickets',
  EMPLOYEE: 'Track your submitted tickets',
  ADMIN: 'Welcome to IntelliDesk. Use the admin panel to manage users.',
};

interface StatCardProps {
  title: string;
  value: number | string;
  hint?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  accent: string;
}

function StatCard({ title, value, hint, icon: Icon, accent }: StatCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
        </div>
        <div className={`rounded-full p-2.5 ${accent}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm ${className}`}>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</h2>
      {children}
    </div>
  );
}

function TicketMiniList({ tickets, emptyText = 'No tickets yet.' }: { tickets: TicketListItem[]; emptyText?: string }) {
  if (tickets.length === 0) {
    return <p className="text-sm text-gray-500">{emptyText}</p>;
  }
  return (
    <ul className="divide-y divide-gray-100">
      {tickets.map((ticket) => (
        <li key={ticket.id} className="py-2">
          <Link href={`/tickets/${ticket.id}`} className="group block">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium text-ink group-hover:text-brand-700">
                #{ticket.number} · {ticket.title}
              </span>
              <PriorityBadge priority={ticket.priority} />
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
              <StatusBadge status={ticket.status} />
              <span>{ticket.category?.name?.replace(/_/g, ' ') || 'Uncategorized'}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const count = (counts: Record<string, number>, status: string) => counts[status] ?? 0;

export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');

  const data = await getDashboardData();
  if (!data) redirect('/dashboard'); // should not happen; fallback

  const isEmployee = user.role === 'EMPLOYEE';
  const isTechnical = user.role === 'TECHNICAL';
  const isManager = user.role === 'MANAGER';
  const isAdmin = user.role === 'ADMIN';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Welcome back, ${user.name}`} description={roleMessages[user.role]} />

      {isEmployee && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="My Open Tickets"
              value={count(data.counts, 'OPEN') + count(data.counts, 'ASSIGNED')}
              hint="Open or assigned to you"
              icon={AlertTriangle}
              accent="bg-amber-100 text-amber-700"
            />
            <StatCard
              title="My Resolved Tickets"
              value={count(data.counts, 'RESOLVED') + count(data.counts, 'CLOSED')}
              hint="Resolved or closed"
              icon={CheckCircle}
              accent="bg-green-100 text-green-700"
            />
            <StatCard
              title="In Progress"
              value={count(data.counts, 'IN_PROGRESS')}
              icon={Clock}
              accent="bg-violet-100 text-violet-700"
            />
          </div>
          <SectionCard title="My Recent Tickets">
            {data.recent.length === 0 ? (
              <EmptyState
                icon={<Inbox className="h-10 w-10" aria-hidden="true" />}
                title="No tickets yet"
                description="Create your first ticket to start tracking a request."
                action={
                  <Link href="/tickets/new" className={buttonClasses({ variant: 'primary' })}>
                    <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                    Create a ticket
                  </Link>
                }
              />
            ) : (
              <TicketMiniList tickets={data.recent} />
            )}
          </SectionCard>
        </>
      )}

      {isTechnical && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Assigned to Me"
              value={data.total}
              hint="Tickets assigned to you"
              icon={Wrench}
              accent="bg-blue-100 text-blue-700"
            />
            <StatCard
              title="In Progress"
              value={count(data.counts, 'IN_PROGRESS')}
              icon={Clock}
              accent="bg-violet-100 text-violet-700"
            />
            <StatCard
              title="Resolved This Week"
              value={count(data.counts, 'RESOLVED')}
              hint="Resolved tickets"
              icon={CheckCircle}
              accent="bg-green-100 text-green-700"
            />
          </div>
          <SectionCard title="Highest Priority Assigned Tickets">
            <TicketMiniList tickets={data.recent} emptyText="No tickets are assigned to you." />
          </SectionCard>
        </>
      )}

      {isManager && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Total Tickets (My Categories)"
              value={data.total}
              hint="Across your categories"
              icon={BarChart3}
              accent="bg-blue-100 text-blue-700"
            />
            <StatCard
              title="Unassigned"
              value={data.unassigned}
              hint="Open tickets needing assignment"
              icon={Inbox}
              accent="bg-amber-100 text-amber-700"
            />
            <StatCard
              title="In Progress"
              value={data.inProgress}
              icon={Clock}
              accent="bg-violet-100 text-violet-700"
            />
          </div>
          <SectionCard title="Breakdown by Category">
            {data.categoryBreakdown.length === 0 ? (
              <p className="text-sm text-gray-500">No tickets in your categories yet.</p>
            ) : (
              <ul className="space-y-2">
                {data.categoryBreakdown.map((item) => (
                  <li key={item.name} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{item.name}</span>
                    <span className="font-semibold text-ink">{item.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </>
      )}

      {isAdmin && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              title="Total Users"
              value={data.users}
              icon={Users}
              accent="bg-blue-100 text-blue-700"
            />
            <StatCard
              title="Active Categories"
              value={data.activeCategories}
              icon={FolderOpen}
              accent="bg-green-100 text-green-700"
            />
          </div>
          <div className="rounded-xl border border-brand-200 bg-brand-50 p-6">
            <p className="text-lg font-semibold text-ink">
              Welcome to IntelliDesk. Use the admin panel to manage users.
            </p>
          </div>
        </>
      )}
    </div>
  );
}