'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSession, type SessionUser } from '@/lib/auth/session';
import {
  canAddMember,
  canCreateCategory,
  canEditCategory,
  canRemoveMember,
  type Actor,
} from '@/lib/auth/permissions';
import { writeAudit } from '@/lib/audit';

type ActionResult = { error: string } | { success: true };

const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(60, 'Name must be 60 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(200, 'Description must be 200 characters or fewer')
    .optional(),
});

const categoryIdSchema = z.string().trim().min(1, 'Select a category');

const activeChangeSchema = z.object({
  categoryId: categoryIdSchema,
  active: z.boolean(),
});

const memberChangeSchema = z.object({
  categoryId: categoryIdSchema,
  userId: z.string().trim().min(1, 'Select a user'),
});

function toActor(session: SessionUser): Actor {
  return {
    id: session.id,
    role: session.role,
    categoryIds: session.categoryIds,
  };
}

function revalidateCategoryPages() {
  revalidatePath('/categories');
  revalidatePath('/tickets/new');
  revalidatePath('/tickets');
  revalidatePath('/dashboard');
  revalidatePath('/admin/users');
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'category';
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let suffix = 2;

  while (true) {
    const existing = await prisma.category.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

async function nameIsTaken(name: string, excludeId?: string): Promise<boolean> {
  const existing = await prisma.category.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });
  return Boolean(existing);
}

export async function getActiveCategories() {
  const session = await getSession();
  if (!session) return [];

  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true },
  });
}

export async function createCategoryAction(formData: FormData): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const parsed = categoryFormSchema.safeParse({
    name: String(formData.get('name') ?? ''),
    description: String(formData.get('description') ?? ''),
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const actor = toActor(session);
  if (!canCreateCategory(actor)) {
    return { error: 'You are not allowed to create categories.' };
  }

  const name = parsed.data.name;
  const description = parsed.data.description?.trim() ? parsed.data.description.trim() : null;

  try {
    if (await nameIsTaken(name)) {
      return { error: 'A category with this name already exists.' };
    }

    const slug = await uniqueSlug(name);

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        ...(session.role === 'MANAGER'
          ? { members: { create: { userId: session.id } } }
          : {}),
      },
      select: { id: true },
    });

    await writeAudit({
      actorId: session.id,
      action: 'category.created',
      entity: 'Category',
      entityId: category.id,
      details: { name },
    });

    revalidateCategoryPages();
    return { success: true };
  } catch (error) {
    console.error('Create category error:', error);
    return { error: 'Could not create the category.' };
  }
}

export async function updateCategoryAction(
  categoryIdInput: string,
  formData: FormData,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const parsedId = categoryIdSchema.safeParse(categoryIdInput);
  if (!parsedId.success) {
    return { error: parsedId.error.errors[0].message };
  }

  const parsed = categoryFormSchema.safeParse({
    name: String(formData.get('name') ?? ''),
    description: String(formData.get('description') ?? ''),
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const categoryId = parsedId.data;
  const actor = toActor(session);
  if (!canEditCategory(actor, categoryId)) {
    return { error: 'You cannot edit this category.' };
  }

  const name = parsed.data.name;
  const description = parsed.data.description?.trim() ? parsed.data.description.trim() : null;

  try {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) return { error: 'Category not found.' };

    if (await nameIsTaken(name, categoryId)) {
      return { error: 'A category with this name already exists.' };
    }

    await prisma.category.update({
      where: { id: categoryId },
      data: { name, description },
    });

    await writeAudit({
      actorId: session.id,
      action: 'category.updated',
      entity: 'Category',
      entityId: categoryId,
      details: { name },
    });

    revalidateCategoryPages();
    return { success: true };
  } catch (error) {
    console.error('Update category error:', error);
    return { error: 'Could not update the category.' };
  }
}

export async function setCategoryActiveAction(
  categoryIdInput: string,
  activeInput: boolean,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const parsed = activeChangeSchema.safeParse({
    categoryId: categoryIdInput,
    active: activeInput,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { categoryId, active } = parsed.data;
  const actor = toActor(session);
  if (!canEditCategory(actor, categoryId)) {
    return { error: 'You cannot change this category.' };
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true, name: true, isActive: true },
    });
    if (!category) return { error: 'Category not found.' };
    if (category.isActive === active) {
      return { error: `This category is already ${active ? 'active' : 'inactive'}.` };
    }

    await prisma.category.update({
      where: { id: categoryId },
      data: { isActive: active },
    });

    await writeAudit({
      actorId: session.id,
      action: active ? 'category.activated' : 'category.deactivated',
      entity: 'Category',
      entityId: categoryId,
      details: { name: category.name },
    });

    revalidateCategoryPages();
    return { success: true };
  } catch (error) {
    console.error('Set category active error:', error);
    return { error: 'Could not change the category status.' };
  }
}

export async function addCategoryMemberAction(
  categoryIdInput: string,
  userIdInput: string,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const parsed = memberChangeSchema.safeParse({
    categoryId: categoryIdInput,
    userId: userIdInput,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { categoryId, userId } = parsed.data;
  const actor = toActor(session);

  try {
    const [category, target] = await Promise.all([
      prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true, name: true },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, role: true, isActive: true },
      }),
    ]);

    if (!category) return { error: 'Category not found.' };
    if (!target) return { error: 'User not found.' };
    if (!target.isActive) return { error: 'That user is inactive.' };

    if (!canAddMember(actor, categoryId, target.role)) {
      return { error: 'You cannot add that user to this category.' };
    }

    const existing = await prisma.categoryMember.findUnique({
      where: { userId_categoryId: { userId, categoryId } },
      select: { userId: true },
    });
    if (existing) return { error: 'That user is already a member.' };

    await prisma.categoryMember.create({ data: { userId, categoryId } });

    await writeAudit({
      actorId: session.id,
      action: 'category.member_added',
      entity: 'Category',
      entityId: categoryId,
      details: { category: category.name, user: target.name, role: target.role },
    });

    revalidateCategoryPages();
    return { success: true };
  } catch (error) {
    console.error('Add category member error:', error);
    return { error: 'Could not add the member.' };
  }
}

export async function removeCategoryMemberAction(
  categoryIdInput: string,
  userIdInput: string,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { error: 'Unauthorized' };

  const parsed = memberChangeSchema.safeParse({
    categoryId: categoryIdInput,
    userId: userIdInput,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { categoryId, userId } = parsed.data;
  const actor = toActor(session);

  try {
    const [category, target] = await Promise.all([
      prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true, name: true },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, role: true },
      }),
    ]);

    if (!category) return { error: 'Category not found.' };
    if (!target) return { error: 'User not found.' };

    if (!canRemoveMember(actor, categoryId, target.role)) {
      return { error: 'You cannot remove that user from this category.' };
    }

    const existing = await prisma.categoryMember.findUnique({
      where: { userId_categoryId: { userId, categoryId } },
      select: { userId: true },
    });
    if (!existing) return { error: 'That user is not a member of this category.' };

    await prisma.categoryMember.delete({
      where: { userId_categoryId: { userId, categoryId } },
    });

    await writeAudit({
      actorId: session.id,
      action: 'category.member_removed',
      entity: 'Category',
      entityId: categoryId,
      details: { category: category.name, user: target.name, role: target.role },
    });

    revalidateCategoryPages();
    return { success: true };
  } catch (error) {
    console.error('Remove category member error:', error);
    return { error: 'Could not remove the member.' };
  }
}
