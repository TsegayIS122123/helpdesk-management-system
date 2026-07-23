'use server';

import { PrismaClient } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'secret-key';

// Validation Schemas
const createTicketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.enum(['IT_SUPPORT', 'FACILITIES', 'HR', 'OTHER']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
});

const updateTicketSchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  assignedToId: z.string().optional(),
});

// ============================================
// AUTH HELPER - FIXED WITH AWAIT
// ============================================

async function getAuthUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) throw new Error('Unauthorized');
    
    const decoded = jwt.verify(token, JWT_SECRET) as any;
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

// ... existing code ...

export async function createTicketAction(formData: FormData) {
  const user = await getAuthUser();
  
  const rawData = {
    title: formData.get('title'),
    description: formData.get('description'),
    category: formData.get('category'),
    priority: formData.get('priority') || 'MEDIUM',
  };

  const result = createTicketSchema.safeParse(rawData);
  if (!result.success) {
    return { error: result.error.errors[0].message };
  }

  try {
    const count = await prisma.ticket.count();
    const ticketId = `TKT-${String(count + 1).padStart(3, '0')}`;

    const ticket = await prisma.ticket.create({
      data: {
        ticketId,
        title: result.data.title,
        description: result.data.description,
        category: result.data.category,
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
        createdBy: true,
        assignedTo: true,
        comments: {
          include: { author: true },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: { user: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    revalidatePath('/dashboard');
    revalidatePath('/tickets');
    
    // ✅ Ensure we return the ticket with its ID
    return { success: true, ticket };
  } catch (error) {
    console.error('Create ticket error:', error);
    return { error: 'Failed to create ticket' };
  }
}

// ... rest of the code ...

export async function updateTicketAction(ticketId: string, formData: FormData) {
  const user = await getAuthUser();
  
  const status = formData.get('status') as string;
  const priority = formData.get('priority') as string;
  const assignedToId = formData.get('assignedToId') as string;

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { createdBy: true, assignedTo: true },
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
      const assignedUser = await prisma.user.findUnique({ where: { id: assignedToId } });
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
        createdBy: true,
        assignedTo: true,
        comments: {
          include: { author: true },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: { user: true },
          orderBy: { createdAt: 'desc' },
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
        author: true,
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
        createdBy: true,
        assignedTo: true,
        comments: {
          include: { author: true },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: { user: true },
          orderBy: { createdAt: 'desc' },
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
        createdBy: true,
        assignedTo: true,
        comments: {
          include: { author: true },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: { user: true },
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

export async function getTicketStats() {
  try {
    const user = await getAuthUser();
    
    const where: any = {};
    
    if (user.role === 'EMPLOYEE') {
      where.createdById = user.id;
    } else if (user.role === 'TECHNICAL') {
      where.assignedToId = user.id;
    }

    const [total, open, assigned, inProgress, resolved, closed, highPriority, critical] = await Promise.all([
      prisma.ticket.count({ where }),
      prisma.ticket.count({ where: { ...where, status: 'OPEN' } }),
      prisma.ticket.count({ where: { ...where, status: 'ASSIGNED' } }),
      prisma.ticket.count({ where: { ...where, status: 'IN_PROGRESS' } }),
      prisma.ticket.count({ where: { ...where, status: 'RESOLVED' } }),
      prisma.ticket.count({ where: { ...where, status: 'CLOSED' } }),
      prisma.ticket.count({ where: { ...where, priority: 'HIGH' } }),
      prisma.ticket.count({ where: { ...where, priority: 'CRITICAL' } }),
    ]);

    return {
      total,
      open,
      assigned,
      inProgress,
      resolved,
      closed,
      highPriority,
      critical,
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