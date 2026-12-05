'use server';

import { Priority, Prisma, Status } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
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
    include: { author: { select: { id: true, name: true } } },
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

export async function getTickets(filters?: {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ tickets: TicketListItem[]; total: number }> {
  const session = await getSession();
  if (!session) return { tickets: [], total: 0 };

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
    const slug = category.toLowerCase().replace(/_/g, "-");
    clauses.push({
      category: { OR: [{ id: category }, { slug: category }, { slug }] },
    });
  }

  const search = filters?.search?.trim();
  if (search) {
    clauses.push({
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  const page = Math.max(1, Math.floor(filters?.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(filters?.limit ?? 10)));

  const where = { AND: [ticketVisibilityWhere(actor), ...clauses] } as Prisma.TicketWhereInput;

  const tickets = await prisma.ticket.findMany({
    where,
    include: TICKET_LIST_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: (page - 1) * limit,
  });

  const total = await prisma.ticket.count({ where });

  return { tickets, total };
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
export async function getDashboardData() {
  const session = await getSession();
  if (!session) return null;

  const actor = toActor(session);
  const where = ticketVisibilityWhere(actor);

  const empty = {
    tickets: [] as TicketListItem[],
    counts: {} as Record<string, number>,
    total: 0,
    unassigned: 0,
    inProgress: 0,
    categoryBreakdown: [] as { name: string; count: number }[],
    users: 0,
    activeCategories: 0,
    recent: [] as TicketListItem[],
  };

  try {
    const statusCounts = await prisma.ticket.groupBy({
      by: ["status"],
      where,
      _count: { status: true },
    });
    const counts: Record<string, number> = {};
    statusCounts.forEach((item) => {
      counts[item.status] = item._count.status || 0;
    });

    const total = await prisma.ticket.count({ where });

    if (actor.role === "EMPLOYEE") {
      return {
        ...empty,
        counts,
        total,
        recent: (await getTickets({ page: 1, limit: 5 })).tickets,
      };
    }

    if (actor.role === "TECHNICAL") {
      const recent = await prisma.ticket.findMany({
        where,
        include: TICKET_LIST_INCLUDE,
        orderBy: { createdAt: "desc" },
        take: 5,
      });
      return { ...empty, counts, total, recent };
    }

    if (actor.role === "MANAGER") {
      const [categoryBreakdown, unassigned, inProgress] = await Promise.all([
        prisma.ticket.groupBy({
          by: ["categoryId"],
          where,
          _count: { categoryId: true },
        }),
        prisma.ticket.count({ where: { ...where, assignedToId: null } }),
        prisma.ticket.count({ where: { ...where, status: "IN_PROGRESS" } }),
      ]);
      const categories = await prisma.category.findMany({
        where: { id: { in: categoryBreakdown.map((c) => c.categoryId) } },
        select: { name: true },
      });
      const breakdown = categoryBreakdown.map((c, i) => ({
        name: categories[i]?.name ?? "Unknown",
        count: c._count.categoryId || 0,
      }));
      return { ...empty, counts, total, unassigned, inProgress, categoryBreakdown: breakdown };
    }

    // ADMIN: never expose ticket contents.
    const [users, activeCategories] = await Promise.all([
      prisma.user.count(),
      prisma.category.count({ where: { isActive: true } }),
    ]);
    return { ...empty, total, users, activeCategories };
  } catch (error) {
    console.error("Dashboard data error:", error);
    return null;
  }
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
