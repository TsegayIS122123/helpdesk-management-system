import {
  forwardRef,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, children, required, htmlFor, ...props }, ref) => (
    <label ref={ref} className={cn('block text-sm font-medium text-ink', className)} htmlFor={htmlFor} {...props}>
      {children}
      {required && <span className="ml-1 text-red-600">*</span>}
    </label>
  ),
);
Label.displayName = 'Label';

const controlClasses =
  'h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-ink placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 disabled:cursor-not-allowed disabled:opacity-50';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(controlClasses, className)} {...props} />,
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(controlClasses, 'min-h-[112px] resize-y', className)} {...props} />
  ),
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select ref={ref} className={cn(controlClasses, 'appearance-none pr-10', className)} {...props}>
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

export interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
  id: string;
  required?: boolean;
  children: ReactNode;
}

export function Field({ label, error, hint, id, required, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <Label id={`label-${id}`} htmlFor={id} required={required}>
          {label}
        </Label>
      ) : null}
      {children}
      {hint ? (
        <p id={`hint-${id}`} className="text-sm text-gray-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`error-${id}`} role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
