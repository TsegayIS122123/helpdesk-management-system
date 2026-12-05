import type { Prisma, Role, Status } from '@prisma/client';

export type Actor = { id: string; role: Role; categoryIds: string[] };

export type TicketRef = {
  createdById: string;
  assignedToId: string | null;
  categoryId: string;
  status: Status;
};

export type Assignee = { role: Role; isActive: boolean; categoryIds: string[] };

const MANAGER_TRANSITIONS: Record<Status, Status[]> = {
  OPEN: ['ASSIGNED', 'CLOSED'],
  ASSIGNED: ['IN_PROGRESS', 'OPEN'],
  IN_PROGRESS: ['RESOLVED', 'ASSIGNED'],
  RESOLVED: ['CLOSED', 'OPEN'],
  CLOSED: ['OPEN'],
};

const isMemberOf = (actor: Actor, categoryId: string) =>
  actor.categoryIds.includes(categoryId);

export function canViewTicket(actor: Actor, ticket: TicketRef): boolean {
  switch (actor.role) {
    case 'EMPLOYEE':
      return ticket.createdById === actor.id;
    case 'TECHNICAL':
      return ticket.assignedToId === actor.id;
    case 'MANAGER':
      return isMemberOf(actor, ticket.categoryId) || ticket.createdById === actor.id;
    default:
      return false;
  }
}

export function ticketVisibilityWhere(actor: Actor): Prisma.TicketWhereInput {
  switch (actor.role) {
    case 'EMPLOYEE':
      return { createdById: actor.id };
    case 'TECHNICAL':
      return { assignedToId: actor.id };
    case 'MANAGER':
      return {
        OR: [{ categoryId: { in: actor.categoryIds } }, { createdById: actor.id }],
      };
    default:
      return { id: { in: [] } };
  }
}

export function canCreateTicket(actor: Actor): boolean {
  return actor.role === 'EMPLOYEE' || actor.role === 'MANAGER';
}

export function canComment(actor: Actor, ticket: TicketRef): boolean {
  return canViewTicket(actor, ticket);
}

export function canAssign(actor: Actor, ticket: TicketRef): boolean {
  return actor.role === 'MANAGER' && isMemberOf(actor, ticket.categoryId);
}

export function canChangePriority(actor: Actor, ticket: TicketRef): boolean {
  return canAssign(actor, ticket);
}

export function canBeAssignee(assignee: Assignee, ticket: TicketRef): boolean {
  return (
    assignee.role === 'TECHNICAL' &&
    assignee.isActive &&
    assignee.categoryIds.includes(ticket.categoryId)
  );
}

export function allowedNextStatuses(actor: Actor, ticket: TicketRef): Status[] {
  switch (actor.role) {
    case 'MANAGER':
      return isMemberOf(actor, ticket.categoryId)
        ? MANAGER_TRANSITIONS[ticket.status]
        : [];
    case 'TECHNICAL':
      if (ticket.assignedToId !== actor.id) return [];
      if (ticket.status === 'ASSIGNED') return ['IN_PROGRESS'];
      if (ticket.status === 'IN_PROGRESS') return ['RESOLVED'];
      return [];
    case 'EMPLOYEE':
      return ticket.createdById === actor.id && ticket.status === 'RESOLVED'
        ? ['CLOSED']
        : [];
    default:
      return [];
  }
}

export function canTransition(actor: Actor, ticket: TicketRef, to: Status): boolean {
  return allowedNextStatuses(actor, ticket).includes(to);
}

export function canCreateCategory(actor: Actor): boolean {
  return actor.role === 'ADMIN' || actor.role === 'MANAGER';
}

export function canEditCategory(actor: Actor, categoryId: string): boolean {
  if (actor.role === 'ADMIN') return true;
  return actor.role === 'MANAGER' && isMemberOf(actor, categoryId);
}

export function canAddMember(
  actor: Actor,
  categoryId: string,
  targetRole: Role,
): boolean {
  if (actor.role === 'ADMIN') {
    return targetRole === 'TECHNICAL' || targetRole === 'MANAGER';
  }
  if (actor.role === 'MANAGER') {
    return targetRole === 'TECHNICAL' && isMemberOf(actor, categoryId);
  }
  return false;
}

export function canRemoveMember(
  actor: Actor,
  categoryId: string,
  targetRole: Role,
): boolean {
  return canAddMember(actor, categoryId, targetRole);
}
