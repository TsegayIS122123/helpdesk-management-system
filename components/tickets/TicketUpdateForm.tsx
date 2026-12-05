'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateTicketAction } from '@/app/actions/tickets';
import { priorityLabels, priorityOrder, statusLabels, statusOrder } from '@/lib/labels';
import { Button } from '@/components/ui/Button';
import { Label, Select } from '@/components/ui/Field';
import type { Priority, Status } from '@prisma/client';

interface TicketForUpdate {
  id: string;
  status: string;
  priority: string;
  assignedToId?: string | null;
  createdById?: string;
}

interface UpdateUser {
  id: string;
  role: string;
}

interface TechnicalUser {
  id: string;
  name: string;
  email: string;
}

interface TicketUpdateFormProps {
  ticket: TicketForUpdate;
  user: UpdateUser;
  technicalUsers: TechnicalUser[];
}

export default function TicketUpdateForm({
  ticket,
  user,
  technicalUsers,
}: TicketUpdateFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const canAssign = user.role === 'MANAGER';
  const canChangePriority = user.role === 'MANAGER';
  const canChangeStatus =
    user.role === 'MANAGER' ||
    (user.role === 'TECHNICAL' && ticket.assignedToId === user.id) ||
    (user.role === 'EMPLOYEE' && ticket.createdById === user.id && ticket.status === 'RESOLVED');

  const nextStatuses: Status[] = (() => {
    if (user.role === 'MANAGER') return statusOrder;
    if (user.role === 'TECHNICAL') {
      if (ticket.status === 'ASSIGNED') return ['IN_PROGRESS'];
      if (ticket.status === 'IN_PROGRESS') return ['RESOLVED'];
      return [];
    }
    if (user.role === 'EMPLOYEE' && ticket.status === 'RESOLVED') return ['CLOSED'];
    return [];
  })();

  const showStatus = canChangeStatus && nextStatuses.length > 0;
  const showForm = showStatus || canAssign || canChangePriority;

  if (!showForm) {
    return null;
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await updateTicketAction(ticket.id, formData);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result.success) {
        setSuccess('Ticket updated.');
        router.refresh();
        setLoading(false);
      }
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  const defaultStatus =
    user.role === 'MANAGER' ? ticket.status : (nextStatuses[0] ?? ticket.status);

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Update ticket</h2>

      {error && (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <form action={handleSubmit} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {showStatus && (
            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Select id="status" name="status" defaultValue={defaultStatus}>
                {nextStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </Select>
              {user.role === 'TECHNICAL' && (
                <p className="text-xs text-gray-500">
                  You can move this ticket to the next step in the workflow.
                </p>
              )}
              {user.role === 'EMPLOYEE' && (
                <p className="text-xs text-gray-500">Close the ticket once you confirm it is resolved.</p>
              )}
            </div>
          )}

          {canAssign && (
            <div className="space-y-1.5">
              <Label htmlFor="assignedToId">Assign to</Label>
              <Select
                id="assignedToId"
                name="assignedToId"
                defaultValue={ticket.assignedToId ?? ''}
              >
                <option value="">Unassigned</option>
                {technicalUsers.map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.name} ({technician.email})
                  </option>
                ))}
              </Select>
              {technicalUsers.length === 0 && (
                <p className="text-xs text-gray-500">
                  No technical staff are assigned to this category yet.
                </p>
              )}
            </div>
          )}

          {canChangePriority && (
            <div className="space-y-1.5">
              <Label htmlFor="priority">Priority</Label>
              <Select id="priority" name="priority" defaultValue={ticket.priority}>
                {priorityOrder.map((priority: Priority) => (
                  <option key={priority} value={priority}>
                    {priorityLabels[priority]}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <Button type="submit" loading={loading}>
          {loading ? 'Saving...' : 'Save changes'}
        </Button>
      </form>
    </section>
  );
}
