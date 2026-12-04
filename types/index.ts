import { User, Ticket, Comment, Activity, Role, Priority, Status, Category } from '@prisma/client';

export type UserWithRole = User & {
  role: Role;
};

export type TicketWithRelations = Ticket & {
  createdBy: User;
  assignedTo: User | null;
  comments: (Comment & { author: User })[];
  activities: (Activity & { user: User })[];
};

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

export type TicketStats = {
  total: number;
  open: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  closed: number;
  highPriority: number;
  critical: number;
};

export type TicketFilters = {
  status?: Status;
  priority?: Priority;
  category?: Category;
  assignedTo?: string;
  search?: string;
};

export type ServerActionResponse<T = unknown> = {
  success?: boolean;
  error?: string;
  data?: T;
};

export type StatusTransition = {
  from: Status;
  to: Status[];
};