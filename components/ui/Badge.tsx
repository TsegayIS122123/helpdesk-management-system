import type { HTMLAttributes, ReactNode } from 'react';
import {
  CheckCircle,
  Circle,
  Clock,
  AlertTriangle,
  ChevronUp,
  CircleDot,
  XCircle,
  AlertOctagon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Status, Priority } from '@prisma/client';

const baseBadge = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode;
}

export function Badge({ className, children, ...props }: BadgeProps) {
  return (
    <span className={cn(baseBadge, 'bg-gray-100 text-gray-800', className)} {...props}>
      {children}
    </span>
  );
}

export interface StatusBadgeProps {
  status: Status;
}

const statusConfig: Record<Status, { icon: typeof CircleDot; label: string; bg: string; text: string }> = {
  OPEN: { icon: Circle, label: 'Open', bg: 'bg-amber-100', text: 'text-amber-800' },
  ASSIGNED: { icon: CircleDot, label: 'Assigned', bg: 'bg-blue-100', text: 'text-blue-800' },
  IN_PROGRESS: { icon: Clock, label: 'In progress', bg: 'bg-violet-100', text: 'text-violet-800' },
  RESOLVED: { icon: CheckCircle, label: 'Resolved', bg: 'bg-green-100', text: 'text-green-800' },
  CLOSED: { icon: XCircle, label: 'Closed', bg: 'bg-slate-100', text: 'text-slate-800' },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { icon: Icon, label, bg, text } = statusConfig[status];
  return (
    <Badge className={cn(bg, text, 'gap-1.5')}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Badge>
  );
}

export interface PriorityBadgeProps {
  priority: Priority;
}

const priorityConfig: Record<
  Priority,
  { icon: typeof AlertTriangle; label: string; bg: string; text: string }
> = {
  LOW: { icon: ChevronUp, label: 'Low', bg: 'bg-slate-100', text: 'text-slate-800' },
  MEDIUM: { icon: AlertTriangle, label: 'Medium', bg: 'bg-blue-100', text: 'text-blue-800' },
  HIGH: { icon: AlertTriangle, label: 'High', bg: 'bg-orange-100', text: 'text-orange-800' },
  CRITICAL: { icon: AlertOctagon, label: 'Critical', bg: 'bg-red-100', text: 'text-red-800' },
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const { icon: Icon, label, bg, text } = priorityConfig[priority];
  return (
    <Badge className={cn(bg, text, 'gap-1.5')}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Badge>
  );
}
