'use server';

import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Prisma, Role, Status } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth/session';
import { writeAudit } from '@/lib/audit';

type ActionResult = { error: string } | { success: true };
type PasswordResult = { error: string } | { success: true; temporaryPassword: string };

const PASSWORD_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function generateTemporaryPassword(length = 14): string {
  const bytes = randomBytes(length);
  let password = '';
  for (let index = 0; index < length; index += 1) {
    password += PASSWORD_ALPHABET[bytes[index] % PASSWORD_ALPHABET.length];
  }
  return password;
}

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be 100 characters or fewer'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address')
    .max(254, 'Email must be 254 characters or fewer'),
  role: z.nativeEnum(Role),
});

const userIdSchema = z.string().trim().min(1, 'Select a user');

const roleChangeSchema = z.object({
  userId: userIdSchema,
  role: z.nativeEnum(Role),
});

const activeChangeSchema = z.object({
  userId: userIdSchema,
  active: z.boolean(),
});

function revalidateUserPages() {
  revalidatePath('/admin/users');
  revalidatePath('/dashboard');
  revalidatePath('/team');
}

async function countOpenAssignedTickets(userId: string): Promise<number> {
  return prisma.ticket.count({
    where: {
      assignedToId: userId,
      status: { notIn: [Status.RESOLVED, Status.CLOSED] },
    },
  });
}

export async function createUserAction(formData: FormData): Promise<PasswordResult> {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') return { error: 'Unauthorized' };

  const parsed = createUserSchema.safeParse({
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    role: String(formData.get('role') ?? ''),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) return { error: 'A user with this email already exists.' };

    const temporaryPassword = generateTemporaryPassword();
    const hashed = await bcrypt.hash(temporaryPassword, 10);

    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        role: parsed.data.role,
        password: hashed,
        mustChangePassword: true,
        isActive: true,
      },
      select: { id: true },
    });

    await writeAudit({
      actorId: session.id,
      action: 'user.created',
      entity: 'User',
      entityId: created.id,
      details: { role: parsed.data.role },
    });

    revalidateUserPages();
    return { success: true, temporaryPassword };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { error: 'A user with this email already exists.' };
    }
    console.error('Create user error:', error);
    return { error: 'Could not create the user.' };
  }
}

export async function updateUserRoleAction(
  userIdInput: string,
  roleInput: Role,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') return { error: 'Unauthorized' };

  const parsed = roleChangeSchema.safeParse({ userId: userIdInput, role: roleInput });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { userId, role } = parsed.data;
  if (userId === session.id) {
    return { error: 'You cannot change your own role.' };
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });
    if (!target) return { error: 'User not found.' };
    if (target.role === role) return { error: 'They already have that role.' };

    if (target.role === Role.ADMIN && target.isActive && role !== Role.ADMIN) {
      const activeAdmins = await prisma.user.count({
        where: { role: Role.ADMIN, isActive: true },
      });
      if (activeAdmins <= 1) {
        return { error: 'You cannot demote the last active administrator.' };
      }
    }

    if (target.role === Role.TECHNICAL) {
      const openTickets = await countOpenAssignedTickets(userId);
      if (openTickets > 0) {
        return { error: `Reassign their ${openTickets} open tickets first.` };
      }
    }

    await prisma.user.update({ where: { id: userId }, data: { role } });

    await writeAudit({
      actorId: session.id,
      action: 'user.role_changed',
      entity: 'User',
      entityId: userId,
      details: { from: target.role, to: role },
    });

    revalidateUserPages();
    return { success: true };
  } catch (error) {
    console.error('Update user role error:', error);
    return { error: 'Could not update the user role.' };
  }
}

export async function setUserActiveAction(
  userIdInput: string,
  activeInput: boolean,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') return { error: 'Unauthorized' };

  const parsed = activeChangeSchema.safeParse({
    userId: userIdInput,
    active: activeInput,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { userId, active } = parsed.data;
  if (userId === session.id && !active) {
    return { error: 'You cannot deactivate your own account.' };
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });
    if (!target) return { error: 'User not found.' };
    if (target.isActive === active) {
      return { error: `That account is already ${active ? 'active' : 'inactive'}.` };
    }

    if (!active && target.role === Role.ADMIN) {
      const activeAdmins = await prisma.user.count({
        where: { role: Role.ADMIN, isActive: true },
      });
      if (activeAdmins <= 1) {
        return { error: 'You cannot deactivate the last active administrator.' };
      }
    }

    if (!active && target.role === Role.TECHNICAL) {
      const openTickets = await countOpenAssignedTickets(userId);
      if (openTickets > 0) {
        return { error: `Reassign their ${openTickets} open tickets first.` };
      }
    }

    await prisma.user.update({ where: { id: userId }, data: { isActive: active } });

    await writeAudit({
      actorId: session.id,
      action: active ? 'user.activated' : 'user.deactivated',
      entity: 'User',
      entityId: userId,
      details: { role: target.role },
    });

    revalidateUserPages();
    return { success: true };
  } catch (error) {
    console.error('Set user active error:', error);
    return { error: 'Could not update the account status.' };
  }
}

export async function resetUserPasswordAction(userIdInput: string): Promise<PasswordResult> {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') return { error: 'Unauthorized' };

  const parsed = userIdSchema.safeParse(userIdInput);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const userId = parsed.data;
  if (userId === session.id) {
    return { error: 'Use your Profile page to change your own password.' };
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!target) return { error: 'User not found.' };

    const temporaryPassword = generateTemporaryPassword();
    const hashed = await bcrypt.hash(temporaryPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashed, mustChangePassword: true },
    });

    await writeAudit({
      actorId: session.id,
      action: 'user.password_reset',
      entity: 'User',
      entityId: userId,
    });

    revalidateUserPages();
    return { success: true, temporaryPassword };
  } catch (error) {
    console.error('Reset user password error:', error);
    return { error: 'Could not reset the password.' };
  }
}
