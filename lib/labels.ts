import type { Priority, Role, Status } from '@prisma/client';

export const roleLabels: Record<Role, string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  TECHNICAL: 'Technical staff',
  EMPLOYEE: 'Employee',
};

export const roleDescriptions: Record<Role, string> = {
  ADMIN: 'Manage users, categories and system health.',
  MANAGER: 'Oversee tickets, assign work and track team workload.',
  TECHNICAL: 'Work through the tickets assigned to you.',
  EMPLOYEE: 'Track the requests you have submitted.',
};

export const statusLabels: Record<Status, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const statusOrder: Status[] = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export const priorityLabels: Record<Priority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const priorityOrder: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const statusChartColors: Record<Status, string> = {
  OPEN: 'var(--color-chart-3)',
  ASSIGNED: 'var(--color-chart-2)',
  IN_PROGRESS: 'var(--color-chart-4)',
  RESOLVED: 'var(--color-chart-1)',
  CLOSED: 'var(--color-chart-5)',
};

export const priorityChartColors: Record<Priority, string> = {
  LOW: 'var(--color-chart-5)',
  MEDIUM: 'var(--color-chart-2)',
  HIGH: 'var(--color-chart-3)',
  CRITICAL: 'var(--color-chart-4)',
};

export function formatHours(hours: number | null): string {
  if (hours === null || Number.isNaN(hours) || hours <= 0) return '—';
  if (hours < 1) {
    const minutes = Math.max(1, Math.round(hours * 60));
    return `${minutes} min`;
  }
  if (hours < 48) {
    return `${Math.round(hours * 10) / 10} h`;
  }
  return `${Math.round((hours / 24) * 10) / 10} days`;
}
