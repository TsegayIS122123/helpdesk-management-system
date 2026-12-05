import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { truncateText } from '@/lib/utils/helpers';

export interface AuditEntry {
  actorId: string | null;
  action: string;
  entity: string;
  entityId?: string;
  details?: Prisma.InputJsonValue;
}

export async function writeAudit({
  actorId,
  action,
  entity,
  entityId,
  details,
}: AuditEntry): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId,
      action,
      entity,
      entityId: entityId ?? null,
      ...(details === undefined ? {} : { details }),
    },
  });
}

const ACTION_LABELS: Record<string, string> = {
  'admin.bootstrap': 'Admin bootstrapped',
  'user.created': 'User created',
  'user.role_changed': 'Role changed',
  'user.deactivated': 'User deactivated',
  'user.activated': 'User activated',
  'user.password_reset': 'Password reset',
  'user.password_changed': 'Password changed',
  'auth.login_failed': 'Failed sign-in',
  'category.created': 'Category created',
  'category.updated': 'Category updated',
  'category.deactivated': 'Category deactivated',
  'category.activated': 'Category activated',
  'category.member_added': 'Member added',
  'category.member_removed': 'Member removed',
};

function humanize(value: string): string {
  const words = value.replace(/[._]+/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : value;
}

export function auditActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? humanize(action);
}

const SENSITIVE_KEY = /password|hash|secret|token|credential/i;

function asRecord(details: Prisma.JsonValue | null): Record<string, Prisma.JsonValue> | null {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return null;
  return details as Record<string, Prisma.JsonValue>;
}

export function formatAuditDetails(details: Prisma.JsonValue | null): string {
  const record = asRecord(details);
  if (!record) return '—';

  const parts: string[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (SENSITIVE_KEY.test(key)) continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      parts.push(`${humanize(key)}: ${String(value)}`);
    } else if (Array.isArray(value)) {
      const items = value.filter(
        (item): item is string | number => typeof item === 'string' || typeof item === 'number',
      );
      if (items.length > 0) parts.push(`${humanize(key)}: ${items.join(', ')}`);
    }
  }

  return parts.length > 0 ? truncateText(parts.join(' · '), 140) : '—';
}

export function formatAuditTarget(
  entity: string,
  details: Prisma.JsonValue | null,
): string {
  const record = asRecord(details);
  if (!record) return entity;

  for (const key of ['name', 'title', 'category', 'user', 'email']) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) {
      return `${entity} · ${truncateText(value, 60)}`;
    }
  }

  return entity;
}
