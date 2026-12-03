'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { verifyToken, COOKIE_NAME } from '@/lib/auth/token';

// Validation Schemas
const createTicketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  categoryId: z.string().min(1, 'Category is required'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
});

const updateTicketSchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  assignedToId: z.string().optional(),
});

// ============================================
// AUTH HELPER
// ============================================

async function getAuthUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) throw new Error('Unauthorized');
    
    const decoded = verifyToken(token);
    if (!decoded) throw new Error('Unauthorized');
    return decoded;
  } catch (error) {
    console.error('Auth error:', error);
    throw new Error('Unauthorized');
  }
}

function checkPermission(user: any, ticket: any, action: string) {
  if (user.role === 'MANAGER') return true;
  if (user.role === 'TECHNICAL' && ticket.assignedToId === user.id) return true;
  if (user.role === 'EMPLOYEE' && ticket.createdById === user.id) return true;
  throw new Error('Unauthorized');
}

// ============================================
// TICKET ACTIONS
// ============================================

export async function createTicketAction(formData: FormData) {
  const user = await getAuthUser();
  if (!['EMPLOYEE', 'MANAGER'].includes(user.role)) {
    return { error: 'You are not allowed to create tickets' };
  }

  const rawData = {
    title: formData.get('title'),
    description: formData.get('description'),
    categoryId: formData.get('categoryId'),
    priority: formData.get('priority') || 'MEDIUM',
  };

  const result = createTicketSchema.safeParse(rawData);
  if (!result.success) {
    return { error: result.error.errors[0].message };
  }

  const category = await prisma.category.findFirst({
    where: { id: result.data.categoryId, isActive: true },
    select: { id: true },
  });
  if (!category) {
    return { error: 'Invalid category' };
  }

  try {
    const ticket = await prisma.ticket.create({
      data: {
        title: result.data.title,
        description: result.data.description,
        categoryId: result.data.categoryId,
        priority: result.data.priority,
        status: 'OPEN',
        createdById: user.id,
        activities: {
          create: {
            action: 'created',
            details: `Ticket created by ${user.email}`,
            userId: user.id,
          },
        },
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        activities: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    revalidatePath('/dashboard');
    revalidatePath('/tickets');
    
    return { success: true, ticket };
  } catch (error) {
    console.error('Create ticket error:', error);
    return { error: 'Failed to create ticket' };
  }
}

export async function updateTicketAction(ticketId: string, formData: FormData) {
  const user = await getAuthUser();
  
  const status = formData.get('status') as string;
  const priority = formData.get('priority') as string;
  const assignedToId = formData.get('assignedToId') as string;

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { 
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!ticket) throw new Error('Ticket not found');
    checkPermission(user, ticket, 'update');

    // Validate status transitions
    const validTransitions: Record<string, string[]> = {
      'OPEN': ['ASSIGNED'],
      'ASSIGNED': ['IN_PROGRESS', 'OPEN'],
      'IN_PROGRESS': ['RESOLVED', 'ASSIGNED'],
      'RESOLVED': ['CLOSED', 'OPEN'],
      'CLOSED': ['OPEN'],
    };

    if (status && !validTransitions[ticket.status]?.includes(status)) {
      return { error: `Invalid status transition from ${ticket.status} to ${status}` };
    }

    // Role-based restrictions
    if (user.role === 'TECHNICAL' && ticket.assignedToId !== user.id) {
      return { error: 'You can only update tickets assigned to you' };
    }

    if (user.role === 'EMPLOYEE' && ticket.createdById !== user.id) {
      return { error: 'You can only close your own tickets' };
    }

    // ✅ Employee can only CLOSE when RESOLVED
    if (user.role === 'EMPLOYEE' && status && status !== 'CLOSED') {
      return { error: 'You can only close resolved tickets' };
    }

    const updateData: any = {};
    const activityDetails: string[] = [];

    if (status) {
      updateData.status = status;
      activityDetails.push(`Status changed to ${status}`);
    }
    if (priority && user.role === 'MANAGER') {
      updateData.priority = priority;
      activityDetails.push(`Priority changed to ${priority}`);
    }
    if (assignedToId && user.role === 'MANAGER') {
      updateData.assignedToId = assignedToId;
      const assignedUser = await prisma.user.findUnique({ 
        where: { id: assignedToId },
        select: { id: true, name: true, email: true },
      });
      activityDetails.push(`Assigned to ${assignedUser?.name || 'unknown'}`);
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        ...updateData,
        activities: {
          create: {
            action: 'updated',
            details: activityDetails.join(', '),
            userId: user.id,
          },
        },
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        activities: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath('/dashboard');
    revalidatePath('/tickets');
    return { success: true, ticket: updatedTicket };
  } catch (error: any) {
    console.error('Update ticket error:', error);
    return { error: error.message || 'Failed to update ticket' };
  }
}

export async function addCommentAction(ticketId: string, formData: FormData) {
  const user = await getAuthUser();
  const content = formData.get('content') as string;

  if (!content || content.trim().length < 1) {
    return { error: 'Comment cannot be empty' };
  }

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, createdById: true },
    });

    if (!ticket) throw new Error('Ticket not found');

    // Check if user can comment
    if (user.role === 'EMPLOYEE' && ticket.createdById !== user.id) {
      return { error: 'You can only comment on your own tickets' };
    }

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        ticketId,
        authorId: user.id,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await prisma.activity.create({
      data: {
        action: 'commented',
        details: `Comment added by ${user.email}`,
        ticketId,
        userId: user.id,
      },
    });

    revalidatePath(`/tickets/${ticketId}`);
    return { success: true, comment };
  } catch (error) {
    console.error('Add comment error:', error);
    return { error: 'Failed to add comment' };
  }
}

export async function getTickets(filters?: any) {
  try {
    const user = await getAuthUser();
    
    const where: any = {};
    
    if (user.role === 'EMPLOYEE') {
      where.createdById = user.id;
    } else if (user.role === 'TECHNICAL') {
      where.assignedToId = user.id;
    }

    if (filters?.status) where.status = filters.status;
    if (filters?.priority) where.priority = filters.priority;
    if (filters?.category) where.category = filters.category;
    if (filters?.assignedTo) where.assignedToId = filters.assignedTo;
    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: true,
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        activities: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return tickets;
  } catch (error) {
    console.error('Get tickets error:', error);
    return [];
  }
}

export async function getTicketById(ticketId: string) {
  try {
    const user = await getAuthUser();
    
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: true,
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!ticket) throw new Error('Ticket not found');
    
    if (user.role === 'EMPLOYEE' && ticket.createdById !== user.id) {
      throw new Error('Unauthorized');
    }
    if (user.role === 'TECHNICAL' && ticket.assignedToId !== user.id) {
      throw new Error('Unauthorized');
    }

    return ticket;
  } catch (error) {
    console.error('Get ticket by ID error:', error);
    throw error;
  }
}

// ✅ OPTIMIZED: Uses aggregate and groupBy instead of 8 separate count queries
export async function getTicketStats() {
  try {
    const user = await getAuthUser();
    
    const where: any = {};
    
    if (user.role === 'EMPLOYEE') {
      where.createdById = user.id;
    } else if (user.role === 'TECHNICAL') {
      where.assignedToId = user.id;
    }

    // ✅ Single query for total count
    const totalCount = await prisma.ticket.count({ where });
    const total = totalCount || 0;

    // ✅ Single query for all status counts using groupBy
    const statusCounts = await prisma.ticket.groupBy({
      by: ['status'],
      where,
      _count: {
        status: true,
      },
    });

    // ✅ Single query for all priority counts using groupBy
    const priorityCounts = await prisma.ticket.groupBy({
      by: ['priority'],
      where,
      _count: {
        priority: true,
      },
    });

    // Build status map
    const statusMap: Record<string, number> = {};
    statusCounts.forEach(item => {
      statusMap[item.status] = item._count.status || 0;
    });

    // Build priority map
    const priorityMap: Record<string, number> = {};
    priorityCounts.forEach(item => {
      priorityMap[item.priority] = item._count.priority || 0;
    });

    return {
      total,
      open: statusMap['OPEN'] || 0,
      assigned: statusMap['ASSIGNED'] || 0,
      inProgress: statusMap['IN_PROGRESS'] || 0,
      resolved: statusMap['RESOLVED'] || 0,
      closed: statusMap['CLOSED'] || 0,
      highPriority: priorityMap['HIGH'] || 0,
      critical: priorityMap['CRITICAL'] || 0,
    };
  } catch (error) {
    console.error('Get ticket stats error:', error);
    return {
      total: 0,
      open: 0,
      assigned: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      highPriority: 0,
      critical: 0,
    };
  }
}