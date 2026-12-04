import type { ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={className ? `rounded-xl border border-gray-200 bg-white shadow-sm ${className}` : 'rounded-xl border border-gray-200 bg-white shadow-sm'}>
      {children}
    </div>
  );
}

export interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export function CardHeader({ children, className }: CardHeaderProps) {
  return (
    <div className={className ? `p-5 pb-0 ${className}` : 'p-5 pb-0'}>
      {children}
    </div>
  );
}

export interface CardTitleProps {
  children: ReactNode;
  className?: string;
}

export function CardTitle({ children, className }: CardTitleProps) {
  return (
    <h3 className={className ? `text-lg font-semibold text-ink ${className}` : 'text-lg font-semibold text-ink'}>
      {children}
    </h3>
  );
}

export interface CardContentProps {
  children: ReactNode;
  className?: string;
}

export function CardContent({ children, className }: CardContentProps) {
  return <div className={className ? className : 'p-5'}>{children}</div>;
}
