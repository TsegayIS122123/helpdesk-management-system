'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '@prisma/client';
import {
  addCategoryMemberAction,
  removeCategoryMemberAction,
  setCategoryActiveAction,
  updateCategoryAction,
} from '@/app/actions/categories';
import { roleLabels } from '@/lib/labels';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';

const ROLE_ORDER: Role[] = ['ADMIN', 'MANAGER', 'TECHNICAL', 'EMPLOYEE'];

export interface CategoryMemberView {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  canRemove: boolean;
}

export interface CategoryEligibleUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface CategoryCardData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  ticketCount: number;
  canEdit: boolean;
  members: CategoryMemberView[];
  eligibleUsers: CategoryEligibleUser[];
}

export function CategoryCard({ category }: { category: CategoryCardData }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function resetMessages() {
    setError('');
    setNotice('');
  }

  async function handleEdit(formData: FormData) {
    setLoading(true);
    resetMessages();
    try {
      const result = await updateCategoryAction(category.id, formData);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setEditing(false);
      setNotice('Category updated.');
      router.refresh();
    } catch {
      setError('Could not update the category. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function changeActive(active: boolean) {
    setLoading(true);
    resetMessages();
    try {
      const result = await setCategoryActiveAction(category.id, active);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setConfirmDeactivate(false);
      setNotice(active ? 'Category activated.' : 'Category deactivated.');
      router.refresh();
    } catch {
      setError('Could not change the category status. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedUserId) return;

    setLoading(true);
    resetMessages();
    try {
      const result = await addCategoryMemberAction(category.id, selectedUserId);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedUserId('');
      setNotice('Member added.');
      router.refresh();
    } catch {
      setError('Could not add the member. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function removeMember(userId: string) {
    setLoading(true);
    resetMessages();
    try {
      const result = await removeCategoryMemberAction(category.id, userId);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setNotice('Member removed.');
      router.refresh();
    } catch {
      setError('Could not remove the member. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-ink">{category.name}</h2>
            <Badge
              className={
                category.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
              }
            >
              {category.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          <p className="mt-1 font-mono text-xs text-gray-500">{category.slug}</p>
        </div>

        {category.canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                resetMessages();
                setEditing((value) => !value);
              }}
            >
              Edit
            </Button>
            {category.isActive ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  resetMessages();
                  setConfirmDeactivate(true);
                }}
              >
                Deactivate
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => changeActive(true)}
                loading={loading}
              >
                Activate
              </Button>
            )}
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      <p className="text-sm text-gray-600">
        {category.description || 'No description provided.'}
      </p>
      <p className="text-sm text-gray-500">
        {category.ticketCount} ticket{category.ticketCount === 1 ? '' : 's'}
      </p>

      {confirmDeactivate && category.isActive && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p>
            Deactivated categories disappear from the new ticket form. Existing tickets keep their
            category.
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDeactivate(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => changeActive(false)}
              loading={loading}
            >
              Deactivate category
            </Button>
          </div>
        </div>
      )}

      {editing && (
        <form
          action={handleEdit}
          className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id={`name-${category.id}`} label="Name" required>
              <Input
                id={`name-${category.id}`}
                name="name"
                defaultValue={category.name}
                minLength={2}
                maxLength={60}
                required
              />
            </Field>
            <Field id={`description-${category.id}`} label="Description">
              <Input
                id={`description-${category.id}`}
                name="description"
                defaultValue={category.description ?? ''}
                maxLength={200}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setEditing(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={loading}>
              Save changes
            </Button>
          </div>
        </form>
      )}

      <div className="border-t border-gray-100 pt-4">
        <h3 className="text-sm font-semibold text-ink">Members</h3>
        {category.members.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">No members yet.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {ROLE_ORDER.map((role) => {
              const group = category.members.filter((member) => member.role === role);
              if (group.length === 0) return null;

              return (
                <div key={role}>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {roleLabels[role]} ({group.length})
                  </h4>
                  <ul className="mt-1 divide-y divide-gray-100">
                    {group.map((member) => (
                      <li
                        key={member.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                      >
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {member.name}
                            {!member.isActive && (
                              <span className="ml-2 text-xs font-normal text-gray-400">
                                Inactive
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-500">{member.email}</p>
                        </div>
                        {member.canRemove && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeMember(member.id)}
                            loading={loading}
                            aria-label={`Remove ${member.name} from ${category.name}`}
                          >
                            Remove
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {category.canEdit && category.eligibleUsers.length > 0 && (
        <form
          onSubmit={handleAddMember}
          className="flex flex-wrap items-end gap-2 border-t border-gray-100 pt-4"
        >
          <div className="min-w-[14rem] flex-1">
            <Field id={`add-member-${category.id}`} label="Add member">
              <Select
                id={`add-member-${category.id}`}
                value={selectedUserId}
                onChange={(event) => setSelectedUserId(event.target.value)}
              >
                <option value="">Select a user</option>
                {category.eligibleUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({roleLabels[user.role]})
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Button type="submit" size="sm" disabled={!selectedUserId} loading={loading}>
            Add member
          </Button>
        </form>
      )}

      {category.canEdit && category.eligibleUsers.length === 0 && (
        <p className="border-t border-gray-100 pt-4 text-xs text-gray-500">
          No eligible active users to add.
        </p>
      )}
    </Card>
  );
}
