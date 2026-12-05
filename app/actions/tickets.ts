'use server';

import { Priority, Prisma, Role, Status } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { priorityOrder, statusOrder } from '@/lib/labels';
import { getSession, type SessionUser } from '@/lib/auth/session';
import {
  canAssign,
  canBeAssignee,
  canChangePriority,
  canComment,
  canCreateTicket,
  canTransition,
  canViewTicket,
  ticketVisibilityWhere,
  type Actor,
} from '@/lib/auth/permissions';

const createTicketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  categoryId: z.string().min(1, 'Category is required'),
  priority: z.nativeEnum(Priority),
});

const commentSchema = z
  .string()
  .trim()
  .min(1, 'Comment cannot be empty')
  .max(2000, 'Comment is too long');

const statusValues = Object.values(Status) as string[];
const priorityValues = Object.values(Priority) as string[];

const TICKET_LIST_INCLUDE = {
  createdBy: { select: { id: true, name: true, email: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  category: { select: { id: true, name: true, slug: true } },
  comments: { select: { id: true } },
} satisfies Prisma.TicketInclude;

const TICKET_DETAIL_INCLUDE = {
  createdBy: { select: { id: true, name: true, email: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  category: { select: { id: true, name: true, slug: true } },
  comments: {
    include: { author: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: 'desc' },
  },
  activities: {
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.TicketInclude;

const emptyStats = {
  total: 0,
  open: 0,
  assigned: 0,
  inProgress: 0,
  resolved: 0,
  closed: 0,
  highPriority: 0,
  critical: 0,
};

function toActor(session: SessionUser): Actor {
  return {
    id: session.id,
    role: session.role,
    categoryIds: session.categoryIds,
  };
}

export type TicketListItem = Prisma.TicketGetPayload<{
  include: typeof TICKET_LIST_INCLUDE;
}>;

export type TicketSort = 'newest' | 'oldest' | 'priority' | 'updated';
export type DashboardRange = 7 | 30 | 90;

export interface TrendPoint {
  label: string;
  created: number;
  resolved: number;
}

export interface TeamWorkloadRow {
  id: string;
  name: string;
  email: string;
  assigned: number;
  inProgress: number;
  resolved: number;
  total: number;
}

export interface EmployeeDashboard {
  role: 'EMPLOYEE';
  range: DashboardRange;
  counts: Record<string, number>;
  total: number;
  needsAction: TicketListItem[];
  recent: TicketListItem[];
}

export interface TechnicalDashboard {
  role: 'TECHNICAL';
  range: DashboardRange;
  counts: Record<string, number>;
  total: number;
  resolvedInRange: number;
  byPriority: { priority: Priority; count: number }[];
  queue: TicketListItem[];
}

export interface ManagerDashboard {
  role: 'MANAGER';
  range: DashboardRange;
  total: number;
  unassigned: number;
  inProgress: number;
  resolvedInRange: number;
  avgResolutionHours: number | null;
  byStatus: { status: Status; count: number }[];
  byCategory: { name: string; count: number }[];
  byPriority: { priority: Priority; count: number }[];
  trend: TrendPoint[];
  needsAssignment: TicketListItem[];
  teamWorkload: TeamWorkloadRow[];
}

export interface AdminDashboard {
  role: 'ADMIN';
  range: DashboardRange;
  users: number;
  activeUsers: number;
  activeCategories: number;
  totalTickets: number;
  usersByRole: { role: Role; count: number }[];
  recentAudit: {
    id: string;
    action: string;
    entity: string;
    actorName: string | null;
    createdAt: Date;
  }[];
  databaseOk: boolean;
}

export type DashboardData =
  | EmployeeDashboard
  | TechnicalDashboard
  | ManagerDashboard
  | AdminDashboard;

const DAY_MS = 86_400_000;

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function buildTrend(
  range: DashboardRange,
  createdTickets: { createdAt: Date }[],
  resolvedTickets: { resolvedAt: Date | null }[],
): TrendPoint[] {
  const bucketDays = range === 90 ? 7 : 1;
  const bucketCount = range === 90 ? 13 : range;
  const today = startOfDay(new Date());
  const start = new Date(today);
  start.setDate(start.getDate() - (bucketCount * bucketDays - 1));

  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = new Date(start);
    bucketStart.setDate(start.getDate() + index * bucketDays);
    return {
      start: bucketStart,
      created: 0,
      resolved: 0,
      label: bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    };
  });

  const bucketIndex = (date: Date) => {
    const diffDays = Math.floor((startOfDay(date).getTime() - start.getTime()) / DAY_MS);
    if (diffDays < 0) return -1;
    return Math.floor(diffDays / bucketDays);
  };

  for (const ticket of createdTickets) {
    const index = bucketIndex(ticket.createdAt);
    if (index >= 0 && index < buckets.length) buckets[index].created += 1;
  }

  for (const ticket of resolvedTickets) {
    if (!ticket.resolvedAt) continue;
    const index = bucketIndex(ticket.resolvedAt);
    if (index >= 0 && index < buckets.length) buckets[index].resolved += 1;
  }

  return buckets.map(({ label, created, resolved }) => ({ label, created, resolved }));
}

async function loadTeamWorkload(actor: Actor): Promise<TeamWorkloadRow[]> {
  const technicians = await prisma.user.findMany({
    where: {
      role: 'TECHNICAL',
      isActive: true,
      memberships: { some: { categoryId: { in: actor.categoryIds } } },
    },
    select: {
      id: true,
      name: true,
      email: true,
      assignedTickets: {
        where: { categoryId: { in: actor.categoryIds } },
        select: { status: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  return technicians.map((technician) => {
    let assigned = 0;
    let inProgress = 0;
    let resolved = 0;

    for (const ticket of technician.assignedTickets) {
      if (ticket.status === 'ASSIGNED') assigned += 1;
      else if (ticket.status === 'IN_PROGRESS') inProgress += 1;
      else if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') resolved += 1;
    }

    return {
      id: technician.id,
      name: technician.name,
      email: technician.email,
      assigned,
      inProgress,
      resolved,
      total: technician.assignedTickets.length,
    };
  });
}

export async function getTickets(filters?: {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  q?: string;
  assignee?: string;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<{
  tickets: TicketListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  sort: TicketSort;
}> {
  const session = await getSession();
  if (!session) {
    return { tickets: [], total: 0, page: 1, limit: 10, totalPages: 1, sort: 'newest' };
  }

  const actor = toActor(session);
  const clauses: Prisma.TicketWhereInput[] = [];

  const status = filters?.status?.trim();
  if (status && statusValues.includes(status)) {
    clauses.push({ status: status as Status });
  }

  const priority = filters?.priority?.trim();
  if (priority && priorityValues.includes(priority)) {
    clauses.push({ priority: priority as Priority });
  }

  const category = filters?.category?.trim();
  if (category) {
    const slug = category.toLowerCase().replace(/_/g, '-');
    clauses.push({
      category: { OR: [{ id: category }, { slug: category }, { slug }] },
    });
  }

  const assignee = filters?.assignee?.trim();
  if (assignee && actor.role === 'MANAGER') {
    if (assignee === 'unassigned') {
      clauses.push({ assignedToId: null });
    } else {
      clauses.push({ assignedToId: assignee });
    }
  }

  const search = (filters?.q ?? filters?.search)?.trim();
  if (search) {
    clauses.push({
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  const validSorts: TicketSort[] = ['newest', 'oldest', 'priority', 'updated'];
  const sort = validSorts.includes(filters?.sort as TicketSort)
    ? (filters?.sort as TicketSort)
    : 'newest';

  const orderBy: Prisma.TicketOrderByWithRelationInput[] =
    sort === 'oldest'
      ? [{ createdAt: 'asc' }]
      : sort === 'priority'
        ? [{ priority: 'desc' }, { createdAt: 'desc' }]
        : sort === 'updated'
          ? [{ updatedAt: 'desc' }]
          : [{ createdAt: 'desc' }];

  const page = Math.max(1, Math.floor(filters?.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(filters?.limit ?? 10)));

  const where = { AND: [ticketVisibilityWhere(actor), ...clauses] } as Prisma.TicketWhereInput;

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      include: TICKET_LIST_INCLUDE,
      orderBy,
      take: limit,
      skip: (page - 1) * limit,
    }),
    prisma.ticket.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return { tickets, total, page, limit, totalPages, sort };
}

export async function getTicketById(id: string) {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const actor = toActor(session);
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: TICKET_DETAIL_INCLUDE,
  });

  if (!ticket || !canViewTicket(actor, ticket)) {
    throw new Error('Ticket not found or you do not have access');
  }

  return ticket;
}

export async function getTicketStats() {
  const session = await getSession();
  if (!session) return emptyStats;

  const where = ticketVisibilityWhere(toActor(session));

  const totalCount = await prisma.ticket.count({ where });
  const statusCounts = await prisma.ticket.groupBy({
    by: ['status'],
    where,
    _count: { status: true },
  });
  const priorityCounts = await prisma.ticket.groupBy({
    by: ['priority'],
    where,
    _count: { priority: true },
  });

  const statusMap: Record<string, number> = {};
  statusCounts.forEach((item) => {
    statusMap[item.status] = item._count.status || 0;
  });

  const priorityMap: Record<string, number> = {};
  priorityCounts.forEach((item) => {
    priorityMap[item.priority] = item._count.priority || 0;
  });

  return {
    total: totalCount || 0,
    open: statusMap['OPEN'] || 0,
    assigned: statusMap['ASSIGNED'] || 0,
    inProgress: statusMap['IN_PROGRESS'] || 0,
    resolved: statusMap['RESOLVED'] || 0,
    closed: statusMap['CLOSED'] || 0,
    highPriority: priorityMap['HIGH'] || 0,
    critical: priorityMap['CRITICAL'] || 0,
  };
}
export async function getDashboardData(rangeInput: number = 30): Promise<DashboardData | null> {
  const session = await getSession();
  if (!session) return null;

  const range: DashboardRange = rangeInput === 7 || rangeInput === 90 ? rangeInput : 30;
  const actor = toActor(session);
  const where = ticketVisibilityWhere(actor);
  const since = new Date(Date.now() - range * DAY_MS);

  const countsFrom = (rows: { status: Status; _count: { status: number } }[]) => {
    const counts: Record<string, number> = {};
    rows.forEach((row) => {
      counts[row.status] = row._count.status || 0;
    });
    return counts;
  };

  try {
    if (actor.role === 'EMPLOYEE') {
      const [statusCounts, total, needsAction, recent] = await Promise.all([
        prisma.ticket.groupBy({ by: ['status'], where, _count: { status: true } }),
        prisma.ticket.count({ where }),
        prisma.ticket.findMany({
          where: { AND: [where, { status: 'RESOLVED' }] },
          include: TICKET_LIST_INCLUDE,
          orderBy: { updatedAt: 'desc' },
          take: 5,
        }),
        prisma.ticket.findMany({
          where,
          include: TICKET_LIST_INCLUDE,
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
      ]);

      return {
        role: 'EMPLOYEE',
        range,
        counts: countsFrom(statusCounts),
        total,
        needsAction,
        recent,
      };
    }

    if (actor.role === 'TECHNICAL') {
      const [statusCounts, priorityCounts, queue, resolvedInRange] = await Promise.all([
        prisma.ticket.groupBy({ by: ['status'], where, _count: { status: true } }),
        prisma.ticket.groupBy({ by: ['priority'], where, _count: { priority: true } }),
        prisma.ticket.findMany({
          where,
          include: TICKET_LIST_INCLUDE,
          orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
          take: 5,
        }),
        prisma.ticket.count({
          where: { AND: [where, { status: 'RESOLVED', resolvedAt: { gte: since } }] },
        }),
      ]);

      const counts = countsFrom(statusCounts);
      const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
      const priorityMap = new Map(priorityCounts.map((row) => [row.priority, row._count.priority || 0]));

      return {
        role: 'TECHNICAL',
        range,
        counts,
        total,
        resolvedInRange,
        byPriority: priorityOrder.map((priority) => ({
          priority,
          count: priorityMap.get(priority) ?? 0,
        })),
        queue,
      };
    }

    if (actor.role === 'MANAGER') {
      const [
        total,
        unassigned,
        inProgress,
        statusCounts,
        priorityCounts,
        categoryCounts,
        createdTickets,
        resolvedTickets,
        needsAssignment,
        teamWorkload,
      ] = await Promise.all([
        prisma.ticket.count({ where }),
        prisma.ticket.count({ where: { AND: [where, { assignedToId: null }] } }),
        prisma.ticket.count({ where: { AND: [where, { status: 'IN_PROGRESS' }] } }),
        prisma.ticket.groupBy({ by: ['status'], where, _count: { status: true } }),
        prisma.ticket.groupBy({ by: ['priority'], where, _count: { priority: true } }),
        prisma.ticket.groupBy({ by: ['categoryId'], where, _count: { categoryId: true } }),
        prisma.ticket.findMany({
          where: { AND: [where, { createdAt: { gte: since } }] },
          select: { createdAt: true },
        }),
        prisma.ticket.findMany({
          where: { AND: [where, { resolvedAt: { gte: since } }] },
          select: { createdAt: true, resolvedAt: true },
        }),
        prisma.ticket.findMany({
          where: { AND: [where, { assignedToId: null }, { status: 'OPEN' }] },
          include: TICKET_LIST_INCLUDE,
          orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
          take: 5,
        }),
        loadTeamWorkload(actor),
      ]);

      const categoryIds = categoryCounts.map((row) => row.categoryId);
      const categories = categoryIds.length
        ? await prisma.category.findMany({
            where: { id: { in: categoryIds } },
            select: { id: true, name: true },
          })
        : [];
      const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

      const statusMap = new Map(statusCounts.map((row) => [row.status, row._count.status || 0]));
      const priorityMap = new Map(
        priorityCounts.map((row) => [row.priority, row._count.priority || 0]),
      );

      const resolutionHours = resolvedTickets
        .filter((ticket) => ticket.resolvedAt)
        .map((ticket) => (ticket.resolvedAt!.getTime() - ticket.createdAt.getTime()) / 3_600_000);

      return {
        role: 'MANAGER',
        range,
        total,
        unassigned,
        inProgress,
        resolvedInRange: resolvedTickets.length,
        avgResolutionHours:
          resolutionHours.length > 0
            ? resolutionHours.reduce((sum, value) => sum + value, 0) / resolutionHours.length
            : null,
        byStatus: statusOrder.map((status) => ({
          status,
          count: statusMap.get(status) ?? 0,
        })),
        byCategory: categoryCounts
          .map((row) => ({
            name: categoryNames.get(row.categoryId) ?? 'Unknown category',
            count: row._count.categoryId || 0,
          }))
          .sort((a, b) => b.count - a.count),
        byPriority: priorityOrder.map((priority) => ({
          priority,
          count: priorityMap.get(priority) ?? 0,
        })),
        trend: buildTrend(range, createdTickets, resolvedTickets),
        needsAssignment,
        teamWorkload,
      };
    }

    // ADMIN: aggregate counts only, never expose ticket contents.
    const [users, activeUsers, activeCategories, totalTickets, usersByRoleRaw, recentAudit] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { isActive: true } }),
        prisma.category.count({ where: { isActive: true } }),
        prisma.ticket.count(),
        prisma.user.groupBy({ by: ['role'], _count: { role: true } }),
        prisma.auditLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { actor: { select: { name: true } } },
        }),
      ]);

    let databaseOk = true;
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      databaseOk = false;
    }

    const roleCounts = new Map(
      usersByRoleRaw.map((row) => [row.role, row._count.role || 0]),
    );

    return {
      role: 'ADMIN',
      range,
      users,
      activeUsers,
      activeCategories,
      totalTickets,
      usersByRole: (['ADMIN', 'MANAGER', 'TECHNICAL', 'EMPLOYEE'] as Role[]).map((role) => ({
        role,
        count: roleCounts.get(role) ?? 0,
      })),
      recentAudit: recentAudit.map((entry) => ({
        id: entry.id,
        action: entry.action,
        entity: entry.entity,
        actorName: entry.actor?.name ?? null,
        createdAt: entry.createdAt,
      })),
      databaseOk,
    };
  } catch (error) {
    console.error('Dashboard data error:', error);
    return null;
  }
}

export async function getTeamWorkload(): Promise<TeamWorkloadRow[]> {
  const session = await getSession();
  if (!session || session.role !== 'MANAGER') return [];
  return loadTeamWorkload(toActor(session));
}

export async function createTicketAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const actor = toActor(session);
  if (!canCreateTicket(actor)) {
    return { error: 'You are not allowed to create tickets' };
  }

  const parsed = createTicketSchema.safeParse({
    title: String(formData.get('title') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
    categoryId: String(formData.get('categoryId') ?? '').trim(),
    priority: String(formData.get('priority') ?? 'MEDIUM').trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  try {
    const category = await prisma.category.findFirst({
      where: { id: parsed.data.categoryId, isActive: true },
      select: { id: true },
    });
    if (!category) {
      return { error: 'Invalid category' };
    }

    const ticket = await prisma.ticket.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        categoryId: parsed.data.categoryId,
        priority: parsed.data.priority,
        status: 'OPEN',
        createdById: session.id,
        activities: {
          create: {
            action: 'created',
            details: `Ticket created by ${session.email}`,
            userId: session.id,
          },
        },
      },
      include: TICKET_DETAIL_INCLUDE,
    });

    revalidatePath('/dashboard');
    revalidatePath('/tickets');

    return { success: true, ticket };
  } catch (error) {
    console.error('Create ticket error:', error);
    return { error: 'Something went wrong' };
  }
}

export async function updateTicketAction(ticketId: string, formData: FormData) {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const actor = toActor(session);

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: {
        id: true,
        status: true,
        priority: true,
        createdById: true,
        assignedToId: true,
        categoryId: true,
      },
    });

    if (!ticket || !canViewTicket(actor, ticket)) {
      return { error: 'Ticket not found' };
    }

    const rawStatus = String(formData.get('status') ?? '').trim();
    const rawPriority = String(formData.get('priority') ?? '').trim();
    const rawAssignee = String(formData.get('assignedToId') ?? '').trim();

    let nextStatus: Status | null = null;
    if (rawStatus) {
      const parsed = z.nativeEnum(Status).safeParse(rawStatus);
      if (!parsed.success) return { error: 'Invalid status' };
      if (parsed.data !== ticket.status) nextStatus = parsed.data;
    }

    let nextPriority: Priority | null = null;
    if (rawPriority) {
      const parsed = z.nativeEnum(Priority).safeParse(rawPriority);
      if (!parsed.success) return { error: 'Invalid priority' };
      if (parsed.data !== ticket.priority) nextPriority = parsed.data;
    }

    const nextAssigneeId =
      rawAssignee && rawAssignee !== ticket.assignedToId ? rawAssignee : null;

    if (nextStatus && !canTransition(actor, ticket, nextStatus)) {
      return {
        error: `You cannot change the status from ${ticket.status} to ${nextStatus}`,
      };
    }

    if (nextPriority && !canChangePriority(actor, ticket)) {
      return { error: 'You cannot change the priority' };
    }

    let assigneeName = '';
    if (nextAssigneeId) {
      if (!canAssign(actor, ticket)) {
        return { error: 'You cannot assign this ticket' };
      }

      const assignee = await prisma.user.findUnique({
        where: { id: nextAssigneeId },
        select: {
          name: true,
          role: true,
          isActive: true,
          memberships: { select: { categoryId: true } },
        },
      });

      const assigneeRef = assignee
        ? {
            role: assignee.role,
            isActive: assignee.isActive,
            categoryIds: assignee.memberships.map((m) => m.categoryId),
          }
        : null;

      if (!assigneeRef || !canBeAssignee(assigneeRef, ticket)) {
        return { error: 'Selected user cannot be assigned to this ticket' };
      }

      assigneeName = assignee?.name ?? '';
    }

    // Assigning an open ticket moves it to ASSIGNED automatically.
    if (nextAssigneeId && (nextStatus ?? ticket.status) === 'OPEN') {
      nextStatus = 'ASSIGNED';
    }

    if (nextStatus === 'ASSIGNED' && !(nextAssigneeId ?? ticket.assignedToId)) {
      return { error: 'Assign a technical user first' };
    }

    if (!nextStatus && !nextPriority && !nextAssigneeId) {
      return { error: 'No changes to save' };
    }

    const data: Prisma.TicketUpdateInput = {};
    const activities: { action: string; details: string; userId: string }[] = [];
    const now = new Date();

    if (nextStatus) {
      data.status = nextStatus;
      activities.push({
        action: 'STATUS_CHANGED',
        details: `${ticket.status} -> ${nextStatus}`,
        userId: session.id,
      });

      if (nextStatus === 'OPEN') {
        data.assignedTo = { disconnect: true };
        data.resolvedAt = null;
        data.closedAt = null;
      } else if (nextStatus === 'RESOLVED') {
        data.resolvedAt = now;
      } else if (nextStatus === 'CLOSED') {
        data.closedAt = now;
      }
    }

    if (nextPriority) {
      data.priority = nextPriority;
      activities.push({
        action: 'PRIORITY_CHANGED',
        details: `${ticket.priority} -> ${nextPriority}`,
        userId: session.id,
      });
    }

    if (nextAssigneeId) {
      data.assignedTo = { connect: { id: nextAssigneeId } };
      activities.push({
        action: 'ASSIGNED',
        details: assigneeName ? `Assigned to ${assigneeName}` : 'Assigned',
        userId: session.id,
      });
    }

    await prisma.$transaction([
      prisma.ticket.update({ where: { id: ticketId }, data }),
      ...activities.map((activity) =>
        prisma.activity.create({
          data: { ...activity, ticketId },
        }),
      ),
    ]);

    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath('/tickets');
    revalidatePath('/dashboard');

    return { success: true };
  } catch (error) {
    console.error('Update ticket error:', error);
    return { error: 'Something went wrong' };
  }
}

export async function addCommentAction(ticketId: string, formData: FormData) {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const actor = toActor(session);

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: {
        id: true,
        status: true,
        createdById: true,
        assignedToId: true,
        categoryId: true,
      },
    });

    if (!ticket || !canComment(actor, ticket)) {
      return { error: 'Ticket not found' };
    }

    const parsed = commentSchema.safeParse(String(formData.get('content') ?? ''));
    if (!parsed.success) {
      return { error: parsed.error.errors[0].message };
    }

    await prisma.$transaction([
      prisma.comment.create({
        data: {
          content: parsed.data,
          ticketId,
          authorId: session.id,
        },
      }),
      prisma.activity.create({
        data: {
          action: 'COMMENT_ADDED',
          details: `Comment added by ${session.email}`,
          ticketId,
          userId: session.id,
        },
      }),
    ]);

    revalidatePath(`/tickets/${ticketId}`);

    return { success: true };
  } catch (error) {
    console.error('Add comment error:', error);
    return { error: 'Something went wrong' };
  }
}
