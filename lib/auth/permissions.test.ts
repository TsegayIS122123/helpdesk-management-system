import { describe, it, expect } from 'vitest';
import {
  canViewTicket,
  canCreateTicket,
  canAssign,
  canChangePriority,
  canBeAssignee,
  canComment,
  allowedNextStatuses,
  canTransition,
  ticketVisibilityWhere,
  canCreateCategory,
  canEditCategory,
  canAddMember,
  canRemoveMember,
  type Actor,
  type Assignee,
  type TicketRef,
} from './permissions';

const IT = 'cat-it';
const HR = 'cat-hr';

const employee: Actor = { id: 'emp1', role: 'EMPLOYEE', categoryIds: [] };
const otherEmployee: Actor = { id: 'emp2', role: 'EMPLOYEE', categoryIds: [] };
const tech: Actor = { id: 'tech1', role: 'TECHNICAL', categoryIds: [IT] };
const otherTech: Actor = { id: 'tech2', role: 'TECHNICAL', categoryIds: [IT] };
const managerIT: Actor = { id: 'm1', role: 'MANAGER', categoryIds: [IT] };
const managerHR: Actor = { id: 'm2', role: 'MANAGER', categoryIds: [HR] };
const admin: Actor = { id: 'a1', role: 'ADMIN', categoryIds: [] };

const ticket = (over: Partial<TicketRef> = {}): TicketRef => ({
  createdById: 'emp1',
  assignedToId: 'tech1',
  categoryId: IT,
  status: 'ASSIGNED',
  ...over,
});

describe('canViewTicket', () => {
  it('lets an employee see their own ticket only', () => {
    expect(canViewTicket(employee, ticket())).toBe(true);
    expect(canViewTicket(otherEmployee, ticket())).toBe(false);
  });

  it('lets a technician see only tickets assigned to them', () => {
    expect(canViewTicket(tech, ticket())).toBe(true);
    expect(canViewTicket(otherTech, ticket())).toBe(false);
  });

  it('lets a manager see tickets in their categories only', () => {
    expect(canViewTicket(managerIT, ticket())).toBe(true);
    expect(canViewTicket(managerHR, ticket())).toBe(false);
  });

  it('never lets an admin see a ticket', () => {
    expect(canViewTicket(admin, ticket())).toBe(false);
    expect(canViewTicket(admin, ticket({ createdById: 'a1', assignedToId: 'a1' }))).toBe(false);
  });
});

describe('canCreateTicket', () => {
  it('allows employees and managers', () => {
    expect(canCreateTicket(employee)).toBe(true);
    expect(canCreateTicket(managerIT)).toBe(true);
  });

  it('denies technicians and admins', () => {
    expect(canCreateTicket(tech)).toBe(false);
    expect(canCreateTicket(admin)).toBe(false);
  });
});

describe('canAssign and canChangePriority', () => {
  it('allows a manager on their own category', () => {
    expect(canAssign(managerIT, ticket())).toBe(true);
    expect(canChangePriority(managerIT, ticket())).toBe(true);
  });

  it('denies a manager from another category', () => {
    expect(canAssign(managerHR, ticket())).toBe(false);
    expect(canChangePriority(managerHR, ticket())).toBe(false);
  });

  it('denies employees, technicians and admins', () => {
    expect(canAssign(employee, ticket())).toBe(false);
    expect(canAssign(tech, ticket())).toBe(false);
    expect(canAssign(admin, ticket())).toBe(false);
    expect(canChangePriority(employee, ticket())).toBe(false);
    expect(canChangePriority(tech, ticket())).toBe(false);
    expect(canChangePriority(admin, ticket())).toBe(false);
  });
});

describe('canBeAssignee', () => {
  const activeITTech: Assignee = { role: 'TECHNICAL', isActive: true, categoryIds: [IT] };

  it('allows an active technician who is a member of the ticket category', () => {
    expect(canBeAssignee(activeITTech, ticket())).toBe(true);
  });

  it('denies a technician who is not a member of the category', () => {
    expect(
      canBeAssignee({ role: 'TECHNICAL', isActive: true, categoryIds: [HR] }, ticket())
    ).toBe(false);
  });

  it('denies an inactive technician', () => {
    expect(
      canBeAssignee({ role: 'TECHNICAL', isActive: false, categoryIds: [IT] }, ticket())
    ).toBe(false);
  });

  it('denies a non-technician role', () => {
    expect(
      canBeAssignee({ role: 'EMPLOYEE', isActive: true, categoryIds: [IT] }, ticket())
    ).toBe(false);
  });
});

describe('technician transitions', () => {
  it('moves ASSIGNED to IN_PROGRESS and IN_PROGRESS to RESOLVED', () => {
    expect(canTransition(tech, ticket({ status: 'ASSIGNED' }), 'IN_PROGRESS')).toBe(true);
    expect(canTransition(tech, ticket({ status: 'IN_PROGRESS' }), 'RESOLVED')).toBe(true);
  });

  it('cannot move RESOLVED to CLOSED', () => {
    expect(canTransition(tech, ticket({ status: 'RESOLVED' }), 'CLOSED')).toBe(false);
    expect(allowedNextStatuses(tech, ticket({ status: 'RESOLVED' }))).toEqual([]);
  });

  it('gives a non-assigned technician no allowed statuses', () => {
    expect(allowedNextStatuses(otherTech, ticket({ status: 'ASSIGNED' }))).toEqual([]);
    expect(allowedNextStatuses(otherTech, ticket({ status: 'IN_PROGRESS' }))).toEqual([]);
  });
});

describe('employee transitions', () => {
  it('closes a RESOLVED ticket', () => {
    expect(canTransition(employee, ticket({ status: 'RESOLVED' }), 'CLOSED')).toBe(true);
  });

  it('cannot close ASSIGNED or OPEN tickets', () => {
    expect(canTransition(employee, ticket({ status: 'ASSIGNED' }), 'CLOSED')).toBe(false);
    expect(canTransition(employee, ticket({ status: 'OPEN' }), 'CLOSED')).toBe(false);
  });

  it('gives another employee no allowed statuses', () => {
    expect(allowedNextStatuses(otherEmployee, ticket({ status: 'RESOLVED' }))).toEqual([]);
  });
});

describe('manager transitions', () => {
  it('reopens RESOLVED to OPEN and closes OPEN to CLOSED', () => {
    expect(canTransition(managerIT, ticket({ status: 'RESOLVED' }), 'OPEN')).toBe(true);
    expect(canTransition(managerIT, ticket({ status: 'OPEN' }), 'CLOSED')).toBe(true);
  });

  it('cannot go OPEN to RESOLVED', () => {
    expect(canTransition(managerIT, ticket({ status: 'OPEN' }), 'RESOLVED')).toBe(false);
  });

  it('gives a manager from another category nothing', () => {
    expect(allowedNextStatuses(managerHR, ticket({ status: 'OPEN' }))).toEqual([]);
  });

  it('gives an admin nothing', () => {
    expect(allowedNextStatuses(admin, ticket({ status: 'OPEN' }))).toEqual([]);
  });
});

describe('canComment', () => {
  it('follows ticket visibility', () => {
    expect(canComment(employee, ticket())).toBe(true);
    expect(canComment(otherEmployee, ticket())).toBe(false);
  });
});

describe('ticketVisibilityWhere', () => {
  it('scopes queries by role', () => {
    expect(ticketVisibilityWhere(employee)).toEqual({ createdById: 'emp1' });
    expect(ticketVisibilityWhere(tech)).toEqual({ assignedToId: 'tech1' });
    expect(ticketVisibilityWhere(managerIT)).toEqual({
      OR: [{ categoryId: { in: [IT] } }, { createdById: 'm1' }],
    });
    expect(ticketVisibilityWhere(admin)).toEqual({ id: { in: [] } });
  });
});

describe('canCreateCategory', () => {
  it('allows admins and managers', () => {
    expect(canCreateCategory(admin)).toBe(true);
    expect(canCreateCategory(managerIT)).toBe(true);
    expect(canCreateCategory(managerHR)).toBe(true);
  });

  it('denies technicians and employees', () => {
    expect(canCreateCategory(tech)).toBe(false);
    expect(canCreateCategory(employee)).toBe(false);
  });
});

describe('canEditCategory', () => {
  it('lets an admin edit any category', () => {
    expect(canEditCategory(admin, IT)).toBe(true);
    expect(canEditCategory(admin, HR)).toBe(true);
  });

  it('lets a manager edit only categories they belong to', () => {
    expect(canEditCategory(managerIT, IT)).toBe(true);
    expect(canEditCategory(managerIT, HR)).toBe(false);
  });

  it('denies technicians and employees', () => {
    expect(canEditCategory(tech, IT)).toBe(false);
    expect(canEditCategory(employee, IT)).toBe(false);
  });
});

describe('canAddMember', () => {
  it('lets an admin add technicians and managers only', () => {
    expect(canAddMember(admin, IT, 'TECHNICAL')).toBe(true);
    expect(canAddMember(admin, IT, 'MANAGER')).toBe(true);
    expect(canAddMember(admin, IT, 'EMPLOYEE')).toBe(false);
    expect(canAddMember(admin, IT, 'ADMIN')).toBe(false);
  });

  it('lets a manager add only technicians to their own categories', () => {
    expect(canAddMember(managerIT, IT, 'TECHNICAL')).toBe(true);
    expect(canAddMember(managerIT, HR, 'TECHNICAL')).toBe(false);
    expect(canAddMember(managerIT, IT, 'MANAGER')).toBe(false);
    expect(canAddMember(managerIT, IT, 'EMPLOYEE')).toBe(false);
  });

  it('denies technicians and employees', () => {
    expect(canAddMember(tech, IT, 'TECHNICAL')).toBe(false);
    expect(canAddMember(employee, IT, 'TECHNICAL')).toBe(false);
  });
});

describe('canRemoveMember', () => {
  it('mirrors canAddMember for admins', () => {
    expect(canRemoveMember(admin, IT, 'TECHNICAL')).toBe(true);
    expect(canRemoveMember(admin, IT, 'MANAGER')).toBe(true);
    expect(canRemoveMember(admin, IT, 'EMPLOYEE')).toBe(false);
    expect(canRemoveMember(admin, IT, 'ADMIN')).toBe(false);
  });

  it('mirrors canAddMember for managers', () => {
    expect(canRemoveMember(managerIT, IT, 'TECHNICAL')).toBe(true);
    expect(canRemoveMember(managerIT, HR, 'TECHNICAL')).toBe(false);
    expect(canRemoveMember(managerIT, IT, 'MANAGER')).toBe(false);
  });

  it('denies technicians and employees', () => {
    expect(canRemoveMember(tech, IT, 'TECHNICAL')).toBe(false);
    expect(canRemoveMember(employee, IT, 'TECHNICAL')).toBe(false);
  });
});
