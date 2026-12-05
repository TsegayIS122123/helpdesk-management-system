export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface DonutProps {
  segments: DonutSegment[];
  ariaLabel: string;
  centerLabel?: string;
  centerValue?: string | number;
  emptyMessage?: string;
}

export function Donut({
  segments,
  ariaLabel,
  centerLabel,
  centerValue,
  emptyMessage = 'No data to display yet.',
}: DonutProps) {
  const visible = segments.filter((segment) => segment.value > 0);
  const total = visible.reduce((sum, segment) => sum + segment.value, 0);

  if (visible.length === 0 || total === 0) {
    return <p className="text-sm text-gray-500">{emptyMessage}</p>;
  }

  const { arcs } = visible.reduce<{
    offset: number;
    arcs: (DonutSegment & { percentage: number; offset: number })[];
  }>(
    (accumulator, segment) => {
      const percentage = (segment.value / total) * 100;
      return {
        offset: accumulator.offset + percentage,
        arcs: [
          ...accumulator.arcs,
          { ...segment, percentage, offset: accumulator.offset },
        ],
      };
    },
    { offset: 0, arcs: [] },
  );

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center">
      <svg viewBox="0 0 100 100" className="h-40 w-40 shrink-0" role="img" aria-label={ariaLabel}>
        <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="12" />
        {arcs.map((arc) => (
          <circle
            key={arc.label}
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={arc.color}
            strokeWidth="12"
            pathLength={100}
            strokeDasharray={`${arc.percentage} ${100 - arc.percentage}`}
            strokeDashoffset={-arc.offset}
            transform="rotate(-90 50 50)"
          />
        ))}
        {centerValue !== undefined && (
          <text
            x="50"
            y="49"
            textAnchor="middle"
            fill="#1f2937"
            style={{ fontSize: 16, fontWeight: 700 }}
          >
            {centerValue}
          </text>
        )}
        {centerLabel && (
          <text x="50" y="60" textAnchor="middle" fill="#6b7280" style={{ fontSize: 7 }}>
            {centerLabel}
          </text>
        )}
      </svg>

      <ul className="grid w-full grid-cols-1 gap-x-6 gap-y-2 text-sm sm:w-auto">
        {visible.map((segment) => (
          <li key={segment.label} className="flex items-center justify-between gap-4 sm:justify-start">
            <span className="flex items-center gap-2 text-gray-700">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
              {segment.label}
            </span>
            <span className="font-semibold text-ink">
              {segment.value}
              <span className="ml-1 text-xs font-normal text-gray-500">
                ({Math.round((segment.value / total) * 100)}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
