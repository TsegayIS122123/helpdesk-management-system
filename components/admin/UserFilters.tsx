'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { Search } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/Field';
import { buttonClasses } from '@/components/ui/Button';
import { roleLabels } from '@/lib/labels';
import type { Role } from '@prisma/client';

const ROLES: Role[] = ['ADMIN', 'MANAGER', 'TECHNICAL', 'EMPLOYEE'];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export interface UserFilterValues {
  q?: string;
  role?: string;
  status?: string;
}

interface UserFiltersProps {
  current: UserFilterValues;
  basePath: string;
}

function buildQuery(current: UserFilterValues, overrides: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  const merged = { ...current, ...overrides };
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  // Always reset page to 1 when filters change
  const query = params.toString();
  return query ? `?${query}` : '';
}

export default function UserFilters({ current, basePath }: UserFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [q, setQ] = useState(current.q ?? '');
  const [role, setRole] = useState(current.role ?? '');
  const [status, setStatus] = useState(current.status ?? '');

  const commit = useCallback(
    (next: UserFilterValues) => {
      const query = buildQuery(next, {});
      startTransition(() => {
        router.replace(query ? `${basePath}${query}` : basePath, { scroll: false });
      });
    },
    [basePath, router],
  );

  // Debounced live search: commits once the user stops typing (300ms).
  const [debouncedQ, setDebouncedQ] = useState(q);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(q), 300);
    return () => window.clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (debouncedQ === current.q) return;
    commit({ q: debouncedQ, role, status });
    // Only react to the search text, not to unrelated state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  const hasActiveFilters = Boolean(q || role || status);

  return (
    <form
      method="get"
      action={basePath}
      onSubmit={(event) => {
        event.preventDefault();
        commit({ q, role, status });
      }}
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
                value={q}
                placeholder="Name or email"
                className="pl-9"
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    commit({ q, role, status });
                  }
                }}
              />
            </div>
          </Field>
        </div>

        <Field id="role" label="Role">
          <Select
            id="role"
            name="role"
            value={role}
            onChange={(event) => {
              const value = event.target.value;
              setRole(value);
              commit({ q, role: value, status });
            }}
          >
            <option value="">All roles</option>
            {ROLES.map((option) => (
              <option key={option} value={option}>
                {roleLabels[option]}
              </option>
            ))}
          </Select>
        </Field>

        <Field id="status" label="Status">
          <Select
            id="status"
            name="status"
            value={status}
            onChange={(event) => {
              const value = event.target.value;
              setStatus(value);
              commit({ q, role, status: value });
            }}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-500" aria-live="polite">
          {isPending ? 'Updating results…' : 'Results update as you change the filters.'}
        </p>
        {hasActiveFilters && (
          <a
            href={basePath}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            Clear filters
          </a>
        )}
      </div>
    </form>
  );
}
