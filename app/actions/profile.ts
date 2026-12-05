'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth/session';
import { writeAudit } from '@/lib/audit';

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be 80 characters or fewer'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Choose a new password that is different from your current one',
    path: ['newPassword'],
  });

export async function updateNameAction(
  formData: FormData,
): Promise<{ error?: string; success?: boolean }> {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const parsed = nameSchema.safeParse({
    name: String(formData.get('name') ?? ''),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  try {
    await prisma.user.update({
      where: { id: session.id },
      data: { name: parsed.data.name },
    });

    revalidatePath('/profile');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    console.error('Update name error:', error);
    return { error: 'Could not update your name' };
  }
}

export async function changePasswordAction(
  formData: FormData,
): Promise<{ error?: string; success?: boolean }> {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const parsed = passwordSchema.safeParse({
    currentPassword: String(formData.get('currentPassword') ?? ''),
    newPassword: String(formData.get('newPassword') ?? ''),
    confirmPassword: String(formData.get('confirmPassword') ?? ''),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  try {
    const account = await prisma.user.findUnique({
      where: { id: session.id },
      select: { password: true },
    });

    if (!account) return { error: 'Account not found' };

    const valid = await bcrypt.compare(parsed.data.currentPassword, account.password);
    if (!valid) return { error: 'Current password is incorrect' };

    const hashed = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: session.id },
      data: { password: hashed, mustChangePassword: false },
    });

    await writeAudit({
      actorId: session.id,
      action: 'user.password_changed',
      entity: 'User',
      entityId: session.id,
    });

    revalidatePath('/profile');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    console.error('Change password error:', error);
    return { error: 'Could not change your password' };
  }
}
