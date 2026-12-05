import type { Metadata } from 'next';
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
  ShieldCheck,
  Database,
  ScrollText,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonClasses } from '@/components/ui/Button';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { StatCard } from '@/components/charts/StatCard';
import { BarList } from '@/components/charts/BarList';
import { Donut } from '@/components/charts/Donut';
import { TrendBars } from '@/components/charts/TrendBars';
import {
  formatHours,
  priorityChartColors,
  priorityLabels,
  roleDescriptions,
  roleLabels,
  statusChartColors,
  statusLabels,
} from '@/lib/labels';
import { timeAgo } from '@/lib/utils/helpers';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Your current help desk overview, ticket statistics and recent activity.',
};

const ranges = [7, 30, 90] as const;

interface DashboardPageProps {
  searchParams: Promise<{ range?: string }>;
}

function SectionCard({
  title,
  action,
  children,
  className = '',
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-xl border border-gray-200 bg-white p-5 shadow-sm', className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function RangeSelector({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1 text-sm">
      <span className="px-2 text-xs font-medium uppercase tracking-wide text-gray-500">Range</span>
      {ranges.map((range) => (
        <Link
          key={range}
          href={`/dashboard?range=${range}`}
          aria-current={current === range ? 'page' : undefined}
          className={cn(
            'rounded-md px-2.5 py-1 font-medium transition-colors',
            current === range ? 'bg-brand-700 text-white' : 'text-gray-600 hover:bg-gray-100',
          )}
        >
          {range}d
        </Link>
      ))}
    </div>
  );
}

function TicketMiniList({
  tickets,
  emptyText = 'No tickets yet.',
  showTime = true,
}: {
  tickets: TicketListItem[];
  emptyText?: string;
  showTime?: boolean;
}) {
  if (tickets.length === 0) {
    return <p className="text-sm text-gray-500">{emptyText}</p>;
  }

  return (
    <ul className="divide-y divide-gray-100">
      {tickets.map((ticket) => (
        <li key={ticket.id} className="py-2 first:pt-0 last:pb-0">
          <Link href={`/tickets/${ticket.id}`} className="group block">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium text-ink group-hover:text-brand-700">
                #{ticket.number} · {ticket.title}
              </span>
              <PriorityBadge priority={ticket.priority} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <StatusBadge status={ticket.status} />
              <span>{ticket.category?.name || 'Uncategorized'}</span>
              {showTime && <span>· {timeAgo(ticket.createdAt)}</span>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const parsedRange = Number.parseInt(params.range ?? '30', 10);
  const range = (ranges as readonly number[]).includes(parsedRange) ? parsedRange : 30;

  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');

  const data = await getDashboardData(range);

  if (!data) {
    return (
      <EmptyState
        icon={<Database className="h-10 w-10" aria-hidden="true" />}
        headingLevel={1}
        title="Dashboard unavailable"
        description="We could not load your dashboard data. Please try again in a moment."
        action={
          <Link href={`/dashboard?range=${range}`} className={buttonClasses({ variant: 'primary' })}>
            Retry
          </Link>
        }
      />
    );
  }

  const showRange = data.role === 'MANAGER' || data.role === 'TECHNICAL';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Welcome back, ${user.name}`}
        description={roleDescriptions[user.role]}
        actions={showRange ? <RangeSelector current={range} /> : undefined}
      />

      {data.role === 'EMPLOYEE' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Open requests"
              value={data.counts.OPEN ?? 0}
              hint="Waiting to be picked up"
              icon={AlertTriangle}
              accentClassName="bg-amber-100 text-amber-700"
            />
            <StatCard
              label="In progress"
              value={data.counts.IN_PROGRESS ?? 0}
              hint="Being worked on now"
              icon={Clock}
              accentClassName="bg-violet-100 text-violet-700"
            />
            <StatCard
              label="Resolved or closed"
              value={(data.counts.RESOLVED ?? 0) + (data.counts.CLOSED ?? 0)}
              hint="Completed requests"
              icon={CheckCircle}
              accentClassName="bg-green-100 text-green-700"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SectionCard title="Needs your attention">
              {data.needsAction.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Nothing needs your attention. Resolved tickets you can close will appear here.
                </p>
              ) : (
                <TicketMiniList
                  tickets={data.needsAction}
                  showTime={false}
                  emptyText="Nothing needs your attention."
                />
              )}
            </SectionCard>

            <SectionCard
              title="Recent tickets"
              action={
                <Link href="/tickets" className="text-sm font-medium text-brand-700 hover:text-brand-800">
                  View all
                </Link>
              }
            >
              {data.recent.length === 0 ? (
                <EmptyState
                  icon={<Inbox className="h-10 w-10" aria-hidden="true" />}
                  headingLevel={3}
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
          </div>
        </>
      )}

      {data.role === 'TECHNICAL' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Assigned to you"
              value={data.counts.ASSIGNED ?? 0}
              hint="Ready to start"
              icon={Wrench}
              accentClassName="bg-info-soft text-info"
              href="/tickets?status=ASSIGNED"
            />
            <StatCard
              label="In progress"
              value={data.counts.IN_PROGRESS ?? 0}
              hint="Currently being worked on"
              icon={Clock}
              accentClassName="bg-violet-100 text-violet-700"
              href="/tickets?status=IN_PROGRESS"
            />
            <StatCard
              label={`Resolved in the last ${data.range} days`}
              value={data.resolvedInRange}
              hint="Tickets you completed"
              icon={CheckCircle}
              accentClassName="bg-green-100 text-green-700"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SectionCard title="Your queue" className="lg:col-span-2">
              {data.queue.length === 0 ? (
                <EmptyState
                  icon={<Inbox className="h-10 w-10" aria-hidden="true" />}
                  headingLevel={3}
                  title="Your queue is empty"
                  description="New assignments from your manager will appear here."
                />
              ) : (
                <TicketMiniList tickets={data.queue} emptyText="No tickets assigned to you." />
              )}
            </SectionCard>

            <SectionCard title="By priority">
              <BarList
                ariaLabel={`Your tickets by priority: ${data.byPriority
                  .filter((item) => item.count > 0)
                  .map((item) => `${priorityLabels[item.priority]} ${item.count}`)
                  .join(', ') || 'no tickets'}`}
                emptyMessage="You have no assigned tickets yet."
                items={data.byPriority.map((item) => ({
                  label: priorityLabels[item.priority],
                  value: item.count,
                  color: priorityChartColors[item.priority],
                }))}
              />
            </SectionCard>
          </div>
        </>
      )}

      {data.role === 'MANAGER' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total tickets"
              value={data.total}
              hint="In your categories"
              icon={BarChart3}
              accentClassName="bg-brand-50 text-brand-700"
              href="/tickets"
            />
            <StatCard
              label="Unassigned"
              value={data.unassigned}
              hint="Open tickets without an owner"
              icon={Inbox}
              accentClassName="bg-amber-100 text-amber-700"
              href="/tickets?assignee=unassigned&status=OPEN"
            />
            <StatCard
              label="In progress"
              value={data.inProgress}
              hint="Being worked on"
              icon={Clock}
              accentClassName="bg-violet-100 text-violet-700"
              href="/tickets?status=IN_PROGRESS"
            />
            <StatCard
              label={`Resolved in ${data.range} days`}
              value={data.resolvedInRange}
              hint={`Avg resolution ${formatHours(data.avgResolutionHours)}`}
              icon={CheckCircle}
              accentClassName="bg-green-100 text-green-700"
              href="/tickets?status=RESOLVED"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SectionCard title="Ticket volume" className="lg:col-span-2">
              <TrendBars
                ariaLabel={`Ticket volume over the last ${data.range} days: ${data.trend
                  .reduce((sum, point) => sum + point.created, 0)} created, ${data.trend.reduce(
                  (sum, point) => sum + point.resolved,
                  0,
                )} resolved.`}
                days={data.trend}
                emptyMessage="No ticket activity in this range."
              />
            </SectionCard>

            <SectionCard title="By status">
              <Donut
                ariaLabel={`Tickets by status: ${data.byStatus
                  .filter((item) => item.count > 0)
                  .map((item) => `${statusLabels[item.status]} ${item.count}`)
                  .join(', ') || 'no tickets'}`}
                centerLabel="Tickets"
                centerValue={data.total}
                emptyMessage="No tickets in your categories yet."
                segments={data.byStatus.map((item) => ({
                  label: statusLabels[item.status],
                  value: item.count,
                  color: statusChartColors[item.status],
                }))}
              />
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SectionCard title="By priority">
              <BarList
                ariaLabel={`Tickets by priority: ${data.byPriority
                  .filter((item) => item.count > 0)
                  .map((item) => `${priorityLabels[item.priority]} ${item.count}`)
                  .join(', ') || 'no tickets'}`}
                emptyMessage="No tickets in your categories yet."
                items={data.byPriority.map((item) => ({
                  label: priorityLabels[item.priority],
                  value: item.count,
                  color: priorityChartColors[item.priority],
                }))}
              />
            </SectionCard>

            <SectionCard title="By category">
              <BarList
                ariaLabel={`Tickets by category: ${data.byCategory
                  .map((item) => `${item.name} ${item.count}`)
                  .join(', ') || 'no tickets'}`}
                emptyMessage="No tickets in your categories yet."
                items={data.byCategory.map((item, index) => ({
                  label: item.name,
                  value: item.count,
                  color: `var(--color-chart-${(index % 5) + 1})`,
                }))}
              />
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SectionCard
              title="Needs assignment"
              action={
                <Link
                  href="/tickets?assignee=unassigned&status=OPEN"
                  className="text-sm font-medium text-brand-700 hover:text-brand-800"
                >
                  View queue
                </Link>
              }
            >
              {data.needsAssignment.length === 0 ? (
                <p className="text-sm text-gray-500">Every open ticket has an owner.</p>
              ) : (
                <TicketMiniList
                  tickets={data.needsAssignment}
                  emptyText="Every open ticket has an owner."
                />
              )}
            </SectionCard>

            <SectionCard
              title="Team workload"
              action={
                <Link href="/team" className="text-sm font-medium text-brand-700 hover:text-brand-800">
                  View details
                </Link>
              }
            >
              {data.teamWorkload.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No technical staff are assigned to your categories.
                </p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {data.teamWorkload.map((member) => (
                    <li key={member.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{member.name}</p>
                        <p className="truncate text-xs text-gray-500">{member.email}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-xs text-gray-600">
                        <span title="Assigned">{member.assigned} assigned</span>
                        <span aria-hidden="true">·</span>
                        <span title="In progress">{member.inProgress} active</span>
                        <span aria-hidden="true">·</span>
                        <span title="Resolved">{member.resolved} done</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </>
      )}

      {data.role === 'ADMIN' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total users"
              value={data.users}
              hint={`${data.activeUsers} active`}
              icon={Users}
              accentClassName="bg-brand-50 text-brand-700"
              href="/admin/users"
            />
            <StatCard
              label="Active users"
              value={data.activeUsers}
              hint="Can sign in today"
              icon={ShieldCheck}
              accentClassName="bg-green-100 text-green-700"
              href="/admin/users"
            />
            <StatCard
              label="Active categories"
              value={data.activeCategories}
              hint="Available when creating tickets"
              icon={FolderOpen}
              accentClassName="bg-info-soft text-info"
              href="/categories"
            />
            <StatCard
              label="Total tickets"
              value={data.totalTickets}
              hint="Across all categories"
              icon={BarChart3}
              accentClassName="bg-violet-100 text-violet-700"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SectionCard title="Users by role">
              <BarList
                ariaLabel={`Users by role: ${data.usersByRole
                  .map((item) => `${roleLabels[item.role]} ${item.count}`)
                  .join(', ')}`}
                emptyMessage="No users yet."
                items={data.usersByRole.map((item, index) => ({
                  label: roleLabels[item.role],
                  value: item.count,
                  color: `var(--color-chart-${(index % 5) + 1})`,
                }))}
              />
            </SectionCard>

            <SectionCard
              title="System status"
              action={
                <Link href="/admin/system" className="text-sm font-medium text-brand-700 hover:text-brand-800">
                  Open system
                </Link>
              }
            >
              <ul className="space-y-3 text-sm">
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-gray-700">
                    <Database className="h-4 w-4 text-gray-400" aria-hidden="true" />
                    Database
                  </span>
                  <span
                    className={
                      data.databaseOk
                        ? 'font-medium text-green-700'
                        : 'font-medium text-red-700'
                    }
                  >
                    {data.databaseOk ? 'Connected' : 'Unavailable'}
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-gray-700">
                    <Users className="h-4 w-4 text-gray-400" aria-hidden="true" />
                    Accounts
                  </span>
                  <span className="font-medium text-ink">{data.users} total</span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-gray-700">
                    <BarChart3 className="h-4 w-4 text-gray-400" aria-hidden="true" />
                    Tickets
                  </span>
                  <span className="font-medium text-ink">{data.totalTickets} total</span>
                </li>
              </ul>
            </SectionCard>
          </div>

          <SectionCard
            title="Recent audit activity"
            action={
              <Link href="/admin/audit" className="text-sm font-medium text-brand-700 hover:text-brand-800">
                View audit log
              </Link>
            }
          >
            {data.recentAudit.length === 0 ? (
              <div className="flex items-start gap-3 text-sm text-gray-500">
                <ScrollText className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <p>No audit entries yet. Administrative changes will be recorded here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {data.recentAudit.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{entry.action}</p>
                      <p className="truncate text-xs text-gray-500">
                        {entry.entity}
                        {entry.actorName ? ` · ${entry.actorName}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-gray-500">{timeAgo(entry.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}
