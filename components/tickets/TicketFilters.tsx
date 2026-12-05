import Link from 'next/link';
import { Search } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/Field';
import { Button, buttonClasses } from '@/components/ui/Button';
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

export default function TicketFilters({
  current,
  categories,
  technicians = [],
  showAssignee = false,
}: TicketFiltersProps) {
  const hasActiveFilters =
    current.q || current.status || current.priority || current.category || current.assignee;

  return (
    <form
      method="get"
      action="/tickets"
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      {current.view === 'board' && <input type="hidden" name="view" value="board" />}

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
                defaultValue={current.q ?? ''}
                placeholder="Title or description"
                className="pl-9"
              />
            </div>
          </Field>
        </div>

        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={current.status ?? ''}>
            <option value="">All statuses</option>
            {statusOrder.map((status: Status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </Select>
        </Field>

        <Field id="priority" label="Priority">
          <Select id="priority" name="priority" defaultValue={current.priority ?? ''}>
            <option value="">All priorities</option>
            {priorityOrder.map((priority: Priority) => (
              <option key={priority} value={priority}>
                {priorityLabels[priority]}
              </option>
            ))}
          </Select>
        </Field>

        <Field id="category" label="Category">
          <Select id="category" name="category" defaultValue={current.category ?? ''}>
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
            <Select id="assignee" name="assignee" defaultValue={current.assignee ?? ''}>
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
            <Select id="sort" name="sort" defaultValue={current.sort ?? 'newest'}>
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
        <p className="text-xs text-gray-500">Set your filters, then select Apply.</p>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <Link href="/tickets" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
              Clear filters
            </Link>
          )}
          <Button type="submit" size="sm">
            Apply filters
          </Button>
        </div>
      </div>

      {showAssignee && (
        <div className="mt-3 border-t border-gray-100 pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-5">
              <Field id="sort" label="Sort by">
                <Select id="sort" name="sort" defaultValue={current.sort ?? 'newest'}>
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
