import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight, Search, UserPlus } from 'lucide-react';
import type { Prisma, Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, Input, Select } from '@/components/ui/Field';
import { Button, buttonClasses } from '@/components/ui/Button';
import { CreateUserForm } from '@/components/admin/CreateUserForm';
import { UserRowActions } from '@/components/admin/UserRowActions';
import { roleLabels } from '@/lib/labels';

export const metadata: Metadata = {
  title: 'Users',
  description: 'Search, filter and manage IntelliDesk user accounts.',
};

const PAGE_SIZE = 15;
const ROLES: Role[] = ['ADMIN', 'MANAGER', 'TECHNICAL', 'EMPLOYEE'];

const roleStyles: Record<Role, string> = {
  ADMIN: 'bg-violet-100 text-violet-800',
  MANAGER: 'bg-info-soft text-info',
  TECHNICAL: 'bg-brand-50 text-brand-700',
  EMPLOYEE: 'bg-gray-100 text-gray-700',
};

interface AdminUsersPageProps {
  searchParams: Promise<{
    q?: string;
    role?: string;
    status?: string;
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

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  await requireRole('ADMIN').catch(() => notFound());

  const params = await searchParams;
  const q = params.q?.trim() || undefined;
  const role = ROLES.includes(params.role as Role) ? (params.role as Role) : undefined;
  const status =
    params.status === 'active' || params.status === 'inactive' ? params.status : undefined;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);

  const clauses: Prisma.UserWhereInput[] = [];
  if (q) {
    clauses.push({
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ],
    });
  }
  if (role) clauses.push({ role });
  if (status) clauses.push({ isActive: status === 'active' });

  const where: Prisma.UserWhereInput = clauses.length > 0 ? { AND: clauses } : {};

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const users = await prisma.user.findMany({
    where,
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { memberships: true } },
    },
  });

  const current = { q, role, status };
  const hasFilters = Boolean(q || role || status);
  const countLabel = total === 1 ? '1 user' : `${total} users`;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Users"
        description={`${countLabel} in the workspace. Search, filter, and manage accounts.`}
      />

      <form
        method="get"
        action="/admin/users"
        className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Field id="q" label="Search">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <Input
                  id="q"
                  name="q"
                  type="search"
                  defaultValue={q ?? ''}
                  placeholder="Name or email"
                  className="pl-9"
                />
              </div>
            </Field>
          </div>

          <Field id="role" label="Role">
            <Select id="role" name="role" defaultValue={role ?? ''}>
              <option value="">All roles</option>
              {ROLES.map((option) => (
                <option key={option} value={option}>
                  {roleLabels[option]}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="status" label="Status">
            <Select id="status" name="status" defaultValue={status ?? ''}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">Search by name or email, then select Apply.</p>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <Link href="/admin/users" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
                Clear filters
              </Link>
            )}
            <Button type="submit" size="sm">
              Apply filters
            </Button>
          </div>
        </div>
      </form>

      <Card className="p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Create user
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            New accounts receive a temporary password and must change it at first sign in.
          </p>
        </div>
        <CreateUserForm />
      </Card>

      {users.length === 0 ? (
        <EmptyState
          icon={<UserPlus className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />}
          title={hasFilters ? 'No users match your filters' : 'No users yet'}
          description={
            hasFilters
              ? 'Try removing a filter or searching for a different name or email.'
              : 'Create the first user with the form above.'
          }
          action={
            hasFilters ? (
              <Link href="/admin/users" className={buttonClasses({ variant: 'secondary' })}>
                Clear filters
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <caption className="sr-only">All users, their roles, status and categories</caption>
              <thead className="bg-gray-50">
                <tr>
                  {['Name', 'Email', 'Role', 'Status', 'Categories', 'Created', 'Actions'].map(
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
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-ink">
                      {user.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {user.email}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge className={roleStyles[user.role]}>{roleLabels[user.role]}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge
                        className={
                          user.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-700'
                        }
                      >
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {user._count.memberships}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <UserRowActions
                        user={{
                          id: user.id,
                          name: user.name,
                          role: user.role,
                          isActive: user.isActive,
                        }}
                      />
                    </td>
                  </tr>
                ))}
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
                  href={`/admin/users${buildQuery(current, { page: String(page - 1) })}`}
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
                  href={`/admin/users${buildQuery(current, { page: String(page + 1) })}`}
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
