import { cn } from '@/lib/cn';

export interface BarListItem {
  label: string;
  value: number;
  color?: string;
}

export interface BarListProps {
  items: BarListItem[];
  ariaLabel: string;
  emptyMessage?: string;
  className?: string;
}

export function BarList({ items, ariaLabel, emptyMessage = 'No data to display yet.', className }: BarListProps) {
  const visible = items.filter((item) => item.value > 0);
  const total = visible.reduce((sum, item) => sum + item.value, 0);

  if (visible.length === 0) {
    return <p className="text-sm text-gray-500">{emptyMessage}</p>;
  }

  const max = Math.max(...visible.map((item) => item.value), 1);

  return (
    <div role="img" aria-label={ariaLabel} className={className}>
      <ul className="space-y-3">
        {visible.map((item) => {
          const percentage = Math.round((item.value / total) * 100);
          const width = Math.max(4, Math.round((item.value / max) * 100));
          return (
            <li key={item.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-gray-700">{item.label}</span>
                <span className="shrink-0 font-semibold text-ink">
                  {item.value}
                  <span className="ml-1 text-xs font-normal text-gray-500">({percentage}%)</span>
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className={cn('h-2 rounded-full')}
                  style={{ width: `${width}%`, backgroundColor: item.color ?? 'var(--color-chart-1)' }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
