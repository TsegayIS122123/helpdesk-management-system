import { getTickets } from '@/app/actions/tickets';
import { getAuthenticatedUser } from '@/app/actions/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import TicketFilters from '@/components/tickets/TicketFilters';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClasses } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Status, Priority } from '@prisma/client';

const statusLabels: Record<Status, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const priorityLabels: Record<Priority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
  }>;
}) {
  const params = await searchParams;

  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');

  const tickets = await getTickets({
    status: params.status as Status | undefined,
    priority: params.priority as Priority | undefined,
    category: params.category,
    search: params.search,
  });

  const canCreateTicket = user.role === 'EMPLOYEE' || user.role === 'MANAGER';
  const canManageAll = user.role === 'MANAGER';
  const isTechnical = user.role === 'TECHNICAL';

  const roleMessage = canManageAll
    ? `Showing all ${tickets.length} tickets`
    : isTechnical
      ? `Showing ${tickets.length} tickets assigned to you`
      : `Showing ${tickets.length} of your tickets`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tickets"
        description={roleMessage}
        actions={
          canCreateTicket ? (
            <Link href="/tickets/new" className={buttonClasses({ variant: 'primary' })}>
              <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
              New Ticket
            </Link>
          ) : undefined
        }
      />

      <TicketFilters />

      {tickets.length === 0 ? (
        <EmptyState
          title={
            isTechnical
              ? 'No tickets assigned to you'
              : canManageAll
                ? 'No tickets found'
                : 'You have no tickets'
          }
          description={
            canCreateTicket
              ? 'Create your first ticket to get started.'
              : 'There are no tickets to show right now.'
          }
          action={
            canCreateTicket ? (
              <Link href="/tickets/new" className={buttonClasses({ variant: 'secondary' })}>
                Create your first ticket →
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/tickets/${ticket.id}`}
              className="block rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-semibold text-gray-900">#{ticket.number}</span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                      {statusLabels[ticket.status]}
                    </span>
                    <span className="text-xs font-medium text-gray-500">
                      {priorityLabels[ticket.priority]}
                    </span>
                    <span className="text-xs text-gray-500">
                      {ticket.category?.name?.replace('_', ' ') || 'Uncategorized'}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-ink">{ticket.title}</h2>
                  <p className="mt-1 text-sm text-gray-600 line-clamp-2">{ticket.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                    <span>Created by: {ticket.createdBy.name}</span>
                    <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                    {ticket.assignedTo && <span>Assigned to: {ticket.assignedTo.name}</span>}
                    <span>💬 {ticket.comments.length}</span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {canManageAll && (
                    <span className="rounded bg-purple-100 px-2 py-1 text-xs text-purple-700">
                      Manage
                    </span>
                  )}
                  {isTechnical && ticket.assignedToId === user.id && (
                    <span className="rounded bg-blue-100 px-2 py-1 text-xs text-blue-700">
                      Your Ticket
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
