export interface TrendDay {
  label: string;
  created: number;
  resolved: number;
}

export interface TrendBarsProps {
  days: TrendDay[];
  ariaLabel: string;
  emptyMessage?: string;
}

export function TrendBars({ days, ariaLabel, emptyMessage = 'No activity to display yet.' }: TrendBarsProps) {
  const totalCreated = days.reduce((sum, day) => sum + day.created, 0);
  const totalResolved = days.reduce((sum, day) => sum + day.resolved, 0);

  if (totalCreated === 0 && totalResolved === 0) {
    return <p className="text-sm text-gray-500">{emptyMessage}</p>;
  }

  const max = Math.max(...days.map((day) => Math.max(day.created, day.resolved)), 1);
  const labelStep = days.length > 20 ? Math.ceil(days.length / 10) : 1;

  return (
    <div role="img" aria-label={ariaLabel}>
      <div className="flex h-40 items-end gap-1">
        {days.map((day, index) => (
          <div key={`${day.label}-${index}`} className="flex h-full flex-1 flex-col justify-end">
            <div className="flex h-full items-end justify-center gap-0.5">
              <div
                className="w-1/2 max-w-2 rounded-t bg-[var(--color-chart-1)]"
                style={{ height: `${(day.created / max) * 100}%` }}
                title={`${day.label}: ${day.created} created`}
              />
              <div
                className="w-1/2 max-w-2 rounded-t bg-[var(--color-chart-2)]"
                style={{ height: `${(day.resolved / max) * 100}%` }}
                title={`${day.label}: ${day.resolved} resolved`}
              />
            </div>
            <span className="mt-1 h-3 truncate text-center text-[10px] leading-3 text-gray-400">
              {index % labelStep === 0 ? day.label : ''}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-gray-600">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--color-chart-1)]" aria-hidden="true" />
          Created <span className="font-semibold text-ink">{totalCreated}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--color-chart-2)]" aria-hidden="true" />
          Resolved <span className="font-semibold text-ink">{totalResolved}</span>
        </span>
      </div>
    </div>
  );
}
