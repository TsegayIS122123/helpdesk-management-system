import { getTickets } from '@/app/actions/tickets';
import { getAuthenticatedUser } from '@/app/actions/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { PlusCircle, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import TicketFilters from '@/components/tickets/TicketFilters';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClasses } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import type { Status, Priority } from '@prisma/client';

const PAGE_SIZE = 10;

const statusOptions: { value: string; label: string }[] = [
  { value: '', label: 'All Status' },
  { value: 'OPEN', label: 'Open' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

const priorityOptions: { value: string; label: string }[] = [
  { value: '', label: 'All Priority' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

const validStatus = new Set<Status>(statusOptions.filter((o) => o.value).map((o) => o.value as Status));
const validPriority = new Set<Priority>(priorityOptions.filter((o) => o.value).map((o) => o.value as Priority));

interface TicketsPageProps {
  searchParams: Promise<{
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
    page?: string;
  }>;
}

function buildQuery(
  current: Record<string, string | undefined>,
  overrides: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...current, ...overrides })) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export default async function TicketsPage({ searchParams }: TicketsPageProps) {
  const params = await searchParams;

  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');

  const page = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);
  const filters = {
    status: validStatus.has(params.status as Status) ? params.status : undefined,
    priority: validPriority.has(params.priority as Priority) ? params.priority : undefined,
    category: params.category,
    search: params.search,
  };

  const { tickets, total } = await getTickets({ ...filters, page, limit: PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const canCreateTicket = user.role === 'EMPLOYEE' || user.role === 'MANAGER';
  const canManageAll = user.role === 'MANAGER';
  const isTechnical = user.role === 'TECHNICAL';

  const roleMessage = canManageAll
    ? `Showing ${tickets.length} of ${total} tickets`
    : isTechnical
      ? `Showing ${tickets.length} of ${total} tickets assigned to you`
      : `Showing ${tickets.length} of ${total} of your tickets`;

  const baseQuery = {
    status: params.status,
    priority: params.priority,
    category: params.category,
    search: params.search,
  };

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
          icon={<Inbox className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />}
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
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Ticket #
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Title
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Category
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Priority
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Assignee
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tickets.map((ticket) => (
                    <tr key={ticket.id} className="transition-colors hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-gray-900">
                        <Link href={`/tickets/${ticket.id}`} className="hover:text-brand-700">
                          #{ticket.number}
                        </Link>
                      </td>
                      <td className="max-w-[20rem] px-4 py-3">
                        <Link href={`/tickets/${ticket.id}`} className="block text-sm font-medium text-ink hover:text-brand-700">
                          <span className="line-clamp-2">{ticket.title}</span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {ticket.category?.name?.replace(/_/g, ' ') || 'Uncategorized'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {ticket.assignedTo ? ticket.assignedTo.name : <span className="text-gray-400">Unassigned</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile card list */}
          <div className="flex flex-col gap-3 md:hidden">
            {tickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/tickets/${ticket.id}`}
                className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">#{ticket.number}</span>
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                    <p className="mt-1 text-sm font-medium text-ink">{ticket.title}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {ticket.category?.name?.replace(/_/g, ' ') || 'Uncategorized'}
                      {ticket.assignedTo ? ` · ${ticket.assignedTo.name}` : ' · Unassigned'}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between border-t border-gray-200 pt-4"
            >
              <p className="text-sm text-gray-500">
                Page {currentPage} of {totalPages} · {total} ticket{total === 1 ? '' : 's'}
              </p>
              <div className="flex items-center gap-2">
                {currentPage > 1 ? (
                  <Link
                    href={`/tickets${buildQuery(baseQuery, { page: String(currentPage - 1) })}`}
                    className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                    Previous
                  </Link>
                ) : (
                  <span className={buttonClasses({ variant: 'secondary', size: 'sm' }) + ' opacity-40'}>
                    <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                    Previous
                  </span>
                )}

                <div className="hidden items-center gap-1 sm:flex">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => Math.abs(p - currentPage) <= 2 || p === 1 || p === totalPages)
                    .map((p, idx, arr) => (
                      <span key={p} className="flex items-center gap-1">
                        {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-gray-400">…</span>}
                        {p === currentPage ? (
                          <span
                            aria-current="page"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-sm font-medium text-white"
                          >
                            {p}
                          </span>
                        ) : (
                          <Link
                            href={`/tickets${buildQuery(baseQuery, { page: String(p) })}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-sm text-ink hover:bg-gray-50"
                          >
                            {p}
                          </Link>
                        )}
                      </span>
                    ))}
                </div>

                {currentPage < totalPages ? (
                  <Link
                    href={`/tickets${buildQuery(baseQuery, { page: String(currentPage + 1) })}`}
                    className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                  >
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className={buttonClasses({ variant: 'secondary', size: 'sm' }) + ' opacity-40'}>
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                  </span>
                )}
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}