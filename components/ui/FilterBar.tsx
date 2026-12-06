'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { buildQuery, readValues } from '@/lib/url-params';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';

export type FilterField =
  | {
      type: 'search';
      name: string;
      label: string;
      placeholder?: string;
    }
  | {
      type: 'select';
      name: string;
      label: string;
      options: { value: string; label: string }[];
      allLabel: string;
    };

export interface FilterBarProps {
  fields: FilterField[];
  ariaLabel: string;
}

export function FilterBar({ fields, ariaLabel }: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const names = fields.map((field) => field.name);
  const currentQuery = searchParams.toString();

  const [values, setValues] = useState<Record<string, string>>(() =>
    readValues(currentQuery, names),
  );
  const [lastSeenQuery, setLastSeenQuery] = useState(currentQuery);
  const [lastCommittedQuery, setLastCommittedQuery] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const queryRef = useRef(currentQuery);
  const searchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    queryRef.current = currentQuery;
  }, [currentQuery]);

  if (currentQuery !== lastSeenQuery) {
    setLastSeenQuery(currentQuery);
    if (currentQuery !== lastCommittedQuery) {
      setValues(readValues(currentQuery, names));
      setLastCommittedQuery(null);
    }
  }

  useEffect(() => {
    return () => {
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  function replaceQuery(query: string) {
    setLastCommittedQuery(query);
    queryRef.current = query;
    const href = `${pathname}${query ? `?${query}` : ''}`;
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  function commitField(name: string, value: string) {
    const currentValue = readValues(queryRef.current, [name])[name].trim();
    if (value.trim() === currentValue) return;

    replaceQuery(buildQuery(queryRef.current, { [name]: value }));
  }

  function updateField(field: FilterField, value: string) {
    setValues((previous) => ({ ...previous, [field.name]: value }));

    if (field.type === 'search') {
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
      searchTimerRef.current = window.setTimeout(() => {
        searchTimerRef.current = null;
        commitField(field.name, value);
      }, 300);
      return;
    }

    commitField(field.name, value);
  }

  function commitSearch(field: FilterField) {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    commitField(field.name, values[field.name] ?? '');
  }

  function clearFilters() {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }

    setValues(Object.fromEntries(names.map((name) => [name, ''])));
    const updates = Object.fromEntries(names.map((name) => [name, null]));
    replaceQuery(buildQuery(queryRef.current, updates));
  }

  const hasActiveFilters = fields.some((field) => (values[field.name] ?? '').trim());

  return (
    <form
      role="search"
      aria-label={ariaLabel}
      onSubmit={(event) => event.preventDefault()}
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => (
          <div key={field.name} className={field.type === 'search' ? 'sm:col-span-2' : undefined}>
            <Field id={field.name} label={field.label}>
              {field.type === 'search' ? (
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                    aria-hidden="true"
                  />
                  <Input
                    id={field.name}
                    name={field.name}
                    type="search"
                    value={values[field.name] ?? ''}
                    placeholder={field.placeholder}
                    className="pl-9"
                    onChange={(event) => updateField(field, event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        commitSearch(field);
                      }
                    }}
                  />
                </div>
              ) : (
                <Select
                  id={field.name}
                  name={field.name}
                  value={values[field.name] ?? ''}
                  onChange={(event) => updateField(field, event.target.value)}
                >
                  <option value="">{field.allLabel}</option>
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p aria-live="polite" className="min-h-4 text-xs text-gray-500">
          {isPending ? 'Updating results…' : ''}
        </p>
        {hasActiveFilters && (
          <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>
    </form>
  );
}
