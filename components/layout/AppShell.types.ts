import type { Role } from '@prisma/client';

export interface AppShellUser {
  name: string;
  email: string;
  role: Role;
}

export interface AppShellProps {
  user: AppShellUser;
  children: React.ReactNode;
}
