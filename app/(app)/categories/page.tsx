import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FolderOpen } from 'lucide-react';
import type { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import {
  canCreateCategory,
  canEditCategory,
  canRemoveMember,
  type Actor,
} from '@/lib/auth/permissions';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { CreateCategoryForm } from '@/components/categories/CreateCategoryForm';
import { CategoryCard } from '@/components/categories/CategoryCard';

export const metadata: Metadata = {
  title: 'Categories',
  description: 'Manage the categories and category members used to route help desk tickets.',
};

export default async function CategoriesPage() {
  const user = await requireRole('ADMIN', 'MANAGER').catch(() => notFound());
  const actor: Actor = {
    id: user.id,
    role: user.role,
    categoryIds: user.categoryIds,
  };

  const categories = await prisma.category.findMany({
    where: user.role === 'MANAGER' ? { id: { in: user.categoryIds } } : undefined,
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      isActive: true,
      _count: { select: { tickets: true } },
      members: {
        select: {
          userId: true,
          user: {
            select: { id: true, name: true, email: true, role: true, isActive: true },
          },
        },
      },
    },
  });

  const candidateRoles: Role[] =
    user.role === 'ADMIN' ? ['TECHNICAL', 'MANAGER'] : ['TECHNICAL'];

  const candidates = await prisma.user.findMany({
    where: { isActive: true, role: { in: candidateRoles } },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, email: true, role: true },
  });

  const views = categories.map((category) => {
    const memberIds = new Set(category.members.map((member) => member.userId));

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      isActive: category.isActive,
      ticketCount: category._count.tickets,
      canEdit: canEditCategory(actor, category.id),
      members: category.members
        .map((member) => ({
          id: member.user.id,
          name: member.user.name,
          email: member.user.email,
          role: member.user.role,
          isActive: member.user.isActive,
          canRemove: canRemoveMember(actor, category.id, member.user.role),
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      eligibleUsers: candidates.filter((candidate) => !memberIds.has(candidate.id)),
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Categories"
        description={
          user.role === 'ADMIN'
            ? 'Every ticket category in the workspace.'
            : 'The categories you manage.'
        }
      />

      {canCreateCategory(actor) && (
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Create category
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {user.role === 'MANAGER'
                ? 'You are added as a member of the categories you create.'
                : 'Admins can manage every category but are not added as members automatically.'}
            </p>
          </div>
          <CreateCategoryForm />
        </Card>
      )}

      {views.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />}
          title="No categories found"
          description={
            user.role === 'ADMIN'
              ? 'Create the first category with the form above.'
              : 'You are not a member of any categories yet. Create one to get started.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {views.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      )}
    </div>
  );
}
