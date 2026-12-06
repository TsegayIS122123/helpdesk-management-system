import type { Metadata } from 'next';
import { getTickets } from '@/app/actions/tickets';
import { getAuthenticatedUser } from '@/app/actions/auth';
import { getActiveCategories } from '@/app/actions/categories';
import { getUsersByRole } from '@/app/actions/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  PlusCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LayoutList,
  Columns3,
  X,
} from 'lucide-react';
import { FilterBar, type FilterField } from '@/components/ui/FilterBar';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClasses } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import {
  priorityLabels,
  priorityOrder,
  statusChartColors,
  statusLabels,
  statusOrder,
} from '@/lib/labels';
import { timeAgo } from '@/lib/utils/helpers';
import { cn } from '@/lib/cn';
import type { Priority, Status } from '@prisma/client';

export const metadata: Metadata = {
  title: 'Tickets',
  description: 'Browse, search and filter the help desk tickets you are allowed to see.',
};

const LIST_PAGE_SIZE = 10;
const BOARD_LIMIT = 60;

const validStatus = new Set<Status>(statusOrder);
const validPriority = new Set<Priority>(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'priority', label: 'Priority' },
  { value: 'updated', label: 'Recently updated' },
];

interface TicketsPageProps {
  searchParams: Promise<{
    q?: string;
    search?: string;
    status?: string;
    priority?: string;
    category?: string;
    assignee?: string;
    sort?: string;
    view?: string;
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

  const search = (params.q ?? params.search)?.trim() || undefined;
  const status = validStatus.has(params.status as Status) ? params.status : undefined;
  const priority = validPriority.has(params.priority as Priority) ? params.priority : undefined;
  const category = params.category?.trim() || undefined;
  const assignee = params.assignee?.trim() || undefined;
  const sort = params.sort?.trim() || undefined;
  const view = params.view === 'board' ? 'board' : 'list';
  const isManager = user.role === 'MANAGER';
  const isTechnical = user.role === 'TECHNICAL';
  const canCreateTicket = user.role === 'EMPLOYEE' || user.role === 'MANAGER';

  const page = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);
  const limit = view === 'board' ? BOARD_LIMIT : LIST_PAGE_SIZE;

  const [categories, technicians] = await Promise.all([
    getActiveCategories(),
    isManager ? getUsersByRole('TECHNICAL') : Promise.resolve([]),
  ]);

  const filterArgs = {
    q: search,
    status,
    priority,
    category,
    assignee: isManager ? assignee : undefined,
    sort,
    limit,
  };

  let result = await getTickets({ ...filterArgs, page });
  if (page > result.totalPages && result.totalPages >= 1) {
    result = await getTickets({ ...filterArgs, page: result.totalPages });
  }

  const { tickets, total, totalPages, sort: activeSort } = result;
  const currentPage = Math.min(page, totalPages);

  const current: Record<string, string | undefined> = {
    q: search,
    status,
    priority,
    category,
    assignee: isManager ? assignee : undefined,
    sort: activeSort === 'newest' ? undefined : activeSort,
    view: view === 'board' ? 'board' : undefined,
  };

  const hasActiveFilters = Boolean(search || status || priority || category || (isManager && assignee));

  const chips: { key: string; label: string }[] = [];
  if (search) chips.push({ key: 'q', label: `Search: "${search}"` });
  if (status) chips.push({ key: 'status', label: statusLabels[status as Status] });
  if (priority) chips.push({ key: 'priority', label: priorityLabels[priority as Priority] });
  if (category) {
    const match = categories.find((item) => item.slug === category || item.id === category);
    chips.push({ key: 'category', label: `Category: ${match?.name ?? category}` });
  }
  if (isManager && assignee) {
    const match = technicians.find((item) => item.id === assignee);
    chips.push({
      key: 'assignee',
      label: `Assignee: ${assignee === 'unassigned' ? 'Unassigned' : (match?.name ?? 'Selected user')}`,
    });
  }

  const countLabel = total === 1 ? '1 ticket' : `${total} tickets`;
  const roleMessage = isManager
    ? hasActiveFilters
      ? `${countLabel} match your filters`
      : `${countLabel} across your categories`
    : isTechnical
      ? hasActiveFilters
        ? `${countLabel} match your filters`
        : `${countLabel} assigned to you`
      : hasActiveFilters
        ? `${countLabel} match your filters`
        : `${countLabel} you have submitted`;

  const filterFields: FilterField[] = [
    {
      type: 'search',
      name: 'q',
      label: 'Search',
      placeholder: 'Title or description',
    },
    {
      type: 'select',
      name: 'status',
      label: 'Status',
      options: statusOrder.map((item) => ({ value: item, label: statusLabels[item] })),
      allLabel: 'All statuses',
    },
    {
      type: 'select',
      name: 'priority',
      label: 'Priority',
      options: priorityOrder.map((item) => ({ value: item, label: priorityLabels[item] })),
      allLabel: 'All priorities',
    },
    {
      type: 'select',
      name: 'category',
      label: 'Category',
      options: categories.map((item) => ({ value: item.slug, label: item.name })),
      allLabel: 'All categories',
    },
    ...(isManager
      ? [
          {
            type: 'select' as const,
            name: 'assignee',
            label: 'Assignee',
            options: [
              { value: 'unassigned', label: 'Unassigned' },
              ...technicians.map((item) => ({ value: item.id, label: item.name })),
            ],
            allLabel: 'All assignees',
          },
        ]
      : []),
    {
      type: 'select',
      name: 'sort',
      label: 'Sort by',
      options: SORT_OPTIONS,
      allLabel: 'Default (newest first)',
    },
  ];

  const baseQuery = { ...current };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tickets"
        description={roleMessage}
        actions={
          <>
            {canCreateTicket && (
              <Link href="/tickets/new" className={buttonClasses({ variant: 'primary' })}>
                <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                New Ticket
              </Link>
            )}
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1 text-sm">
              <Link
                href={`/tickets${buildQuery(baseQuery, { view: undefined, page: undefined })}`}
                aria-current={view === 'list' ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors',
                  view === 'list' ? 'bg-brand-700 text-white' : 'text-gray-600 hover:bg-gray-100',
                )}
              >
                <LayoutList className="h-4 w-4" aria-hidden="true" />
                List
              </Link>
              <Link
                href={`/tickets${buildQuery(baseQuery, { view: 'board', page: undefined })}`}
                aria-current={view === 'board' ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors',
                  view === 'board' ? 'bg-brand-700 text-white' : 'text-gray-600 hover:bg-gray-100',
                )}
              >
                <Columns3 className="h-4 w-4" aria-hidden="true" />
                Board
              </Link>
            </div>
          </>
        }
      />

      <FilterBar ariaLabel="Filter tickets" fields={filterFields} />

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Filters</span>
          {chips.map((chip) => (
            <Link
              key={chip.key}
              href={`/tickets${buildQuery(baseQuery, { [chip.key]: undefined, page: undefined })}`}
              className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:border-gray-300 hover:bg-gray-50"
            >
              {chip.label}
              <X className="h-3 w-3 text-gray-400" aria-hidden="true" />
              <span className="sr-only">Remove filter</span>
            </Link>
          ))}
          <Link
            href={`/tickets${buildQuery(baseQuery, {
              q: undefined,
              status: undefined,
              priority: undefined,
              category: undefined,
              assignee: undefined,
              page: undefined,
            })}`}
            className="text-xs font-medium text-brand-700 hover:text-brand-800"
          >
            Clear all
          </Link>
        </div>
      )}

      {tickets.length === 0 ? (
        <EmptyState
          icon={<Inbox className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />}
          title={hasActiveFilters ? 'No tickets match your filters' : isTechnical ? 'No tickets assigned to you' : isManager ? 'No tickets found' : 'You have no tickets'}
          description={
            hasActiveFilters
              ? 'Try removing a filter or searching for a different term.'
              : canCreateTicket
                ? 'Create your first ticket to get started.'
                : 'There are no tickets to show right now.'
          }
          action={
            hasActiveFilters ? (
              <Link href="/tickets" className={buttonClasses({ variant: 'secondary' })}>
                Clear filters
              </Link>
            ) : canCreateTicket ? (
              <Link href="/tickets/new" className={buttonClasses({ variant: 'primary' })}>
                <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                Create a ticket
              </Link>
            ) : undefined
          }
        />
      ) : view === 'board' ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {statusOrder.map((columnStatus) => {
              const columnTickets = tickets.filter((ticket) => ticket.status === columnStatus);
              return (
                <section
                  key={columnStatus}
                  aria-label={`${statusLabels[columnStatus]} tickets`}
                  className="flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: statusChartColors[columnStatus] }}
                        aria-hidden="true"
                      />
                      {statusLabels[columnStatus]}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      {columnTickets.length}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-3">
                    {columnTickets.length === 0 ? (
                      <p className="px-1 py-6 text-center text-xs text-gray-400">
                        Nothing in this column.
                      </p>
                    ) : (
                      columnTickets.map((ticket) => (
                        <Link
                          key={ticket.id}
                          href={`/tickets/${ticket.id}`}
                          className="block rounded-lg border border-gray-200 bg-white p-3 transition hover:border-brand-300 hover:shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-gray-500">
                              #{ticket.number}
                            </span>
                            <PriorityBadge priority={ticket.priority} />
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-sm font-medium text-ink">
                            {ticket.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {ticket.category?.name || 'Uncategorized'}
                          </p>
                          <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                            <span className="truncate">
                              {ticket.assignedTo ? ticket.assignedTo.name : 'Unassigned'}
                            </span>
                            <span className="shrink-0">{timeAgo(ticket.createdAt)}</span>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
          {total > BOARD_LIMIT && (
            <p aria-live="polite" className="text-center text-sm text-gray-500">
              Showing the first {BOARD_LIMIT} of {countLabel}. Narrow your filters to see more.
            </p>
          )}
        </>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
              <caption className="sr-only">All help desk tickets you are allowed to see</caption>
                <thead className="bg-gray-50">
                  <tr>
                    {['Ticket #', 'Title', 'Category', 'Status', 'Priority', 'Assignee', 'Updated'].map(
                      (heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                        >
                          {heading}
                        </th>
                      ),
                    )}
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
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="block text-sm font-medium text-ink hover:text-brand-700"
                        >
                          <span className="line-clamp-2">{ticket.title}</span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {ticket.category?.name || 'Uncategorized'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {ticket.assignedTo ? (
                          ticket.assignedTo.name
                        ) : (
                          <span className="text-gray-400">Unassigned</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                        {timeAgo(ticket.updatedAt)}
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">#{ticket.number}</span>
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                    <p className="mt-1 text-sm font-medium text-ink">{ticket.title}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {ticket.category?.name || 'Uncategorized'}
                      {ticket.assignedTo ? ` · ${ticket.assignedTo.name}` : ' · Unassigned'}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Updated {timeAgo(ticket.updatedAt)}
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
              <p aria-live="polite" className="text-sm text-gray-500">
                Page {currentPage} of {totalPages} · {countLabel}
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
                        {idx > 0 && arr[idx - 1] !== p - 1 && (
                          <span className="px-1 text-gray-400">…</span>
                        )}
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
