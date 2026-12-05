import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
  icon?: LucideIcon;
  accentClassName?: string;
}

export function StatCard({
  label,
  value,
  hint,
  href,
  icon: Icon,
  accentClassName,
}: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
        <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
        {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      </div>
      {Icon && (
        <div className={cn('shrink-0 rounded-full p-2.5', accentClassName ?? 'bg-brand-50 text-brand-700')}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
    </div>
  );

  const base = 'rounded-xl border border-gray-200 bg-white p-5 shadow-sm';

  if (href) {
    return (
      <Link
        href={href}
        className={cn(base, 'block transition-colors hover:border-brand-300 hover:shadow-md')}
      >
        {content}
      </Link>
    );
  }

  return <div className={base}>{content}</div>;
}
