import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight, ScrollText, Search } from 'lucide-react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { auditActionLabel, formatAuditDetails, formatAuditTarget } from '@/lib/audit';
import { formatDate, timeAgo } from '@/lib/utils/helpers';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, Input, Select } from '@/components/ui/Field';
import { Button, buttonClasses } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'Audit log',
  description: 'Read the record of administrative changes made in IntelliDesk.',
};

const PAGE_SIZE = 20;

interface AdminAuditPageProps {
  searchParams: Promise<{
    action?: string;
    actor?: string;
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
  const query = params.toString();
  return query ? `?${query}` : '';
}

export default async function AdminAuditPage({ searchParams }: AdminAuditPageProps) {
  await requireRole('ADMIN').catch(() => notFound());

  const params = await searchParams;
  const action = params.action?.trim() || undefined;
  const actor = params.actor?.trim() || undefined;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);

  const clauses: Prisma.AuditLogWhereInput[] = [];
  if (action) clauses.push({ action });
  if (actor) clauses.push({ actor: { name: { contains: actor, mode: 'insensitive' } } });
  const where: Prisma.AuditLogWhereInput = clauses.length > 0 ? { AND: clauses } : {};

  const [total, actionRows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      distinct: ['action'],
      select: { action: true },
      orderBy: { action: 'asc' },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const entries = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      action: true,
      entity: true,
      entityId: true,
      details: true,
      createdAt: true,
      actor: { select: { name: true, email: true } },
    },
  });

  const actionOptions = actionRows.map((row) => ({
    value: row.action,
    label: auditActionLabel(row.action),
  }));

  const current = { action, actor };
  const hasFilters = Boolean(action || actor);
  const countLabel = total === 1 ? '1 entry' : `${total} entries`;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Audit log"
        description={`${countLabel} recorded. Filter by action or the person who made the change.`}
      />

      <form
        method="get"
        action="/admin/audit"
        className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="action" label="Action">
            <Select id="action" name="action" defaultValue={action ?? ''}>
              <option value="">All actions</option>
              {actionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="actor" label="Actor name">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <Input
                id="actor"
                name="actor"
                type="search"
                defaultValue={actor ?? ''}
                placeholder="Search by name"
                className="pl-9"
              />
            </div>
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            Records are read-only and shown newest first.
          </p>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <Link href="/admin/audit" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
                Clear filters
              </Link>
            )}
            <Button type="submit" size="sm">
              Apply filters
            </Button>
          </div>
        </div>
      </form>

      {entries.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />}
          title={hasFilters ? 'No entries match your filters' : 'No audit entries yet'}
          description={
            hasFilters
              ? 'Try a different action or actor name.'
              : 'Actions such as user or category changes will be recorded here.'
          }
          action={
            hasFilters ? (
              <Link href="/admin/audit" className={buttonClasses({ variant: 'secondary' })}>
                Clear filters
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <caption className="sr-only">Audit log entries</caption>
              <thead className="bg-gray-50">
                <tr>
                  {['When', 'Action', 'Target', 'Actor', 'Details'].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {entries.map((entry) => {
                  const fullDate = formatDate(entry.createdAt);
                  return (
                    <tr key={entry.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        <time
                          dateTime={new Date(entry.createdAt).toISOString()}
                          title={fullDate}
                        >
                          {timeAgo(entry.createdAt)}
                        </time>
                        <span className="block text-xs text-gray-400">{fullDate}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge className="bg-gray-100 text-gray-700">
                          {auditActionLabel(entry.action)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatAuditTarget(entry.entity, entry.details)}
                        {entry.entityId ? (
                          <span className="block font-mono text-xs text-gray-400">
                            {entry.entityId}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {entry.actor ? (
                          <>
                            <span className="block text-ink">{entry.actor.name}</span>
                            <span className="block text-xs text-gray-400">
                              {entry.actor.email}
                            </span>
                          </>
                        ) : (
                          <span className="text-gray-400">System</span>
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-sm text-gray-500">
                        {formatAuditDetails(entry.details)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3"
          >
            <p className="text-sm text-gray-500">
              Showing {from}–{to} of {countLabel}
            </p>
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <Link
                  href={`/admin/audit${buildQuery(current, { page: String(page - 1) })}`}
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
              <span className="text-sm text-gray-500">
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={`/admin/audit${buildQuery(current, { page: String(page + 1) })}`}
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
        </div>
      )}
    </div>
  );
}
