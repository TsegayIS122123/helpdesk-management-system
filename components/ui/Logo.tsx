import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/cn';

export interface LogoProps {
  light?: boolean;
  className?: string;
}

export function Logo({ light = false, className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="28" height="28" rx="8" fill={light ? '#ffffff' : 'var(--color-brand-700)'} />
        <path
          d="M8 10h12M8 14h8M8 18h10"
          stroke={light ? '#ffffff' : '#ffffff'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="20" cy="18" r="3" fill={light ? '#ffffff' : '#a7f3d0'} />
      </svg>
      <span style={{ color: light ? '#ffffff' : 'var(--color-ink)' }}>{BRAND.name}</span>
    </span>
  );
}
