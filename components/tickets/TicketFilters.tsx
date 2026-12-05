'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { Search } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/Field';
import { buttonClasses } from '@/components/ui/Button';
import { priorityLabels, priorityOrder, statusLabels, statusOrder } from '@/lib/labels';
import type { Priority, Status } from '@prisma/client';

export interface TicketFilterValues {
  q?: string;
  status?: string;
  priority?: string;
  category?: string;
  assignee?: string;
  sort?: string;
  view?: string;
}

export interface TicketFiltersProps {
  current: TicketFilterValues;
  categories: { id: string; name: string; slug: string }[];
  technicians?: { id: string; name: string; email: string }[];
  showAssignee?: boolean;
}

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'priority', label: 'Priority' },
  { value: 'updated', label: 'Recently updated' },
];

type FilterValues = Required<Omit<TicketFilterValues, 'view'>>;

const toFilterRecord = (values: FilterValues) => ({
  q: values.q || undefined,
  status: values.status || undefined,
  priority: values.priority || undefined,
  category: values.category || undefined,
  assignee: values.assignee || undefined,
  sort: values.sort || undefined,
});

export default function TicketFilters({
  current,
  categories,
  technicians = [],
  showAssignee = false,
}: TicketFiltersProps) {
  // The form is a controlled client component. Remounting it when the URL's filter set
  // changes keeps the inputs in sync with the page without copying state in an effect
  // (and without losing in-progress typing while a search is in flight).
  const filterKey = [
    current.q,
    current.status,
    current.priority,
    current.category,
    current.assignee,
    current.sort,
  ].join('|');

  return (
    <FilterForm
      key={filterKey}
      current={current}
      categories={categories}
      technicians={technicians}
      showAssignee={showAssignee}
    />
  );
}

function FilterForm({
  current,
  categories,
  technicians,
  showAssignee,
}: {
  current: TicketFilterValues;
  categories: { id: string; name: string; slug: string }[];
  technicians: { id: string; name: string; email: string }[];
  showAssignee: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [q, setQ] = useState(current.q ?? '');
  const [status, setStatus] = useState(current.status ?? '');
  const [priority, setPriority] = useState(current.priority ?? '');
  const [category, setCategory] = useState(current.category ?? '');
  const [assignee, setAssignee] = useState(current.assignee ?? '');
  const [sort, setSort] = useState(current.sort ?? 'newest');

  const commit = useCallback(
    (next: FilterValues) => {
      const params = new URLSearchParams();
      for (const [name, value] of Object.entries(toFilterRecord(next))) {
        if (value) params.set(name, value);
      }
      if (current.view === 'board') params.set('view', 'board');
      const query = params.toString();
      startTransition(() => {
        router.replace(query ? `/tickets?${query}` : '/tickets', { scroll: false });
      });
    },
    [current.view, router],
  );

  const applyFilters = useCallback(() => {
    commit({ q, status, priority, category, assignee, sort });
  }, [assignee, category, commit, priority, q, sort, status]);

  // Debounced live search: commits once the user stops typing.
  const [debouncedQ, setDebouncedQ] = useState(q);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(q), 400);
    return () => window.clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (debouncedQ === (current.q ?? '')) return;
    commit({ q: debouncedQ, status, priority, category, assignee, sort });
    // Only react to the search text, not to unrelated state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  const hasActiveFilters = Boolean(q || status || priority || category || assignee);

  return (
    <form
      method="get"
      action="/tickets"
      onSubmit={(event) => {
        event.preventDefault();
        applyFilters();
      }}
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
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
                placeholder="Title or description"
                className="pl-9"
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    applyFilters();
                  }
                }}
              />
            </div>
          </Field>
        </div>

        <Field id="status" label="Status">
          <Select
            id="status"
            name="status"
            value={status}
            onChange={(event) => {
              const value = event.target.value;
              setStatus(value);
              commit({ q, status: value, priority, category, assignee, sort });
            }}
          >
            <option value="">All statuses</option>
            {statusOrder.map((status: Status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </Select>
        </Field>

        <Field id="priority" label="Priority">
          <Select
            id="priority"
            name="priority"
            value={priority}
            onChange={(event) => {
              const value = event.target.value;
              setPriority(value);
              commit({ q, status, priority: value, category, assignee, sort });
            }}
          >
            <option value="">All priorities</option>
            {priorityOrder.map((priority: Priority) => (
              <option key={priority} value={priority}>
                {priorityLabels[priority]}
              </option>
            ))}
          </Select>
        </Field>

        <Field id="category" label="Category">
          <Select
            id="category"
            name="category"
            value={category}
            onChange={(event) => {
              const value = event.target.value;
              setCategory(value);
              commit({ q, status, priority, category: value, assignee, sort });
            }}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </Select>
        </Field>

        {showAssignee ? (
          <Field id="assignee" label="Assignee">
            <Select
              id="assignee"
              name="assignee"
              value={assignee}
              onChange={(event) => {
                const value = event.target.value;
                setAssignee(value);
                commit({ q, status, priority, category, assignee: value, sort });
              }}
            >
              <option value="">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field id="sort" label="Sort by">
            <Select
              id="sort"
              name="sort"
              value={sort}
              onChange={(event) => {
                const value = event.target.value;
                setSort(value);
                commit({ q, status, priority, category, assignee, sort: value });
              }}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-500" aria-live="polite">
          {isPending ? "Updating results…" : "Results update as you change the filters."}
        </p>
        {hasActiveFilters && (
          <Link href="/tickets" className={buttonClasses({ variant: "secondary", size: "sm" })}>
            Clear filters
          </Link>
        )}
      </div>
    </form>
  );
}
