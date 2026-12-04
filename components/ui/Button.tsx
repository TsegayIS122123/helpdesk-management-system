import { forwardRef, type ButtonHTMLAttributes, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-brand-700 hover:bg-brand-800 text-white',
  secondary: 'bg-white border text-ink hover:bg-gray-50',
  ghost: 'bg-transparent text-ink hover:bg-gray-100',
  danger: 'bg-red-700 text-white hover:bg-red-800',
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'h-10 px-4',
  sm: 'h-8 px-3',
};

function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn('animate-spin', className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

export const buttonClasses = ({
  variant,
  size,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) =>
  cn(
    'inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
    variantClasses[variant ?? 'primary'],
    sizeClasses[size ?? 'md'],
  );

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        className={cn(buttonClasses({ variant, size }), className)}
        disabled={isDisabled}
        aria-busy={loading}
        type="button"
        {...props}
      >
        {loading && <Spinner className="mr-2 h-4 w-4" />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';

export type LinkButtonProps = ComponentPropsWithoutRef<'a'> & {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

export function LinkButton({ href, variant = 'primary', size = 'md', className, children, onClick, ...props }: LinkButtonProps) {
  return (
    <a
      href={href}
      className={cn(buttonClasses({ variant, size }), className)}
      onClick={onClick}
      {...props}
    >
      {children}
    </a>
  );
}
