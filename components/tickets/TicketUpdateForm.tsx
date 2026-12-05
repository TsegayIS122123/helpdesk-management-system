"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateTicketAction } from "@/app/actions/tickets";

const statusOptions = ["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const priorityOptions = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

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
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Role-based permissions
  const canAssign = user.role === "MANAGER";
  const canChangeStatus =
    user.role === "MANAGER" ||
    (user.role === "TECHNICAL" && ticket.assignedToId === user.id) ||
    (user.role === "EMPLOYEE" &&
      ticket.createdById === user.id &&
      ticket.status === "RESOLVED");

  const canChangePriority = user.role === "MANAGER";

  // Show nothing if user can't update
  if (!canAssign && !canChangeStatus && !canChangePriority) {
    return null;
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateTicketAction(ticket.id, formData);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result.success) {
        setSuccess("✅ Ticket updated successfully!");
        router.refresh();
        setLoading(false);
      }
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  // Get allowed statuses based on role
  const getAvailableStatuses = () => {
    if (user.role === "MANAGER") {
      return statusOptions;
    }
    if (user.role === "TECHNICAL") {
      // Technical can only move forward: ASSIGNED → IN_PROGRESS → RESOLVED
      const statusFlow = ["ASSIGNED", "IN_PROGRESS", "RESOLVED"];
      const currentIndex = statusFlow.indexOf(ticket.status);
      if (currentIndex === -1) return [ticket.status];
      return [ticket.status, ...statusFlow.slice(currentIndex + 1)];
    }
    if (user.role === "EMPLOYEE" && ticket.status === "RESOLVED") {
      // ✅ Employee can only CLOSE when ticket is RESOLVED
      return ["RESOLVED", "CLOSED"];
    }
    return [ticket.status];
  };

  const availableStatuses = getAvailableStatuses();
  // Check if status can be changed (more than 1 option)
  const canChange = availableStatuses.length > 1;

  return (
    <div className="border-t border-gray-200 pt-6 mt-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        Update Ticket
      </h3>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          ❌ {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm">
          {success}
        </div>
      )}

      <form action={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Status - Role-based */}
          {canChangeStatus && canChange && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                name="status"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-600 focus:border-transparent"
                defaultValue={ticket.status}
              >
                {availableStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replace("_", " ")}
                  </option>
                ))}
              </select>
              {user.role === "TECHNICAL" && (
                <p className="text-xs text-gray-500 mt-1">
                  You can only move tickets forward in the workflow
                </p>
              )}
              {user.role === "EMPLOYEE" && ticket.status === "RESOLVED" && (
                <p className="text-xs text-green-600 mt-1">
                  ✅ Confirm this ticket is resolved by closing it
                </p>
              )}
            </div>
          )}

          {/* Assignment - Manager only */}
          {canAssign && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assign To
              </label>
              <select
                name="assignedToId"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-600 focus:border-transparent"
                defaultValue={ticket.assignedToId || ""}
              >
                <option value="">Unassigned</option>
                {technicalUsers.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.name} ({tech.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Priority - Manager only */}
          {canChangePriority && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <select
                name="priority"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-600 focus:border-transparent"
                defaultValue={ticket.priority}
              >
                {priorityOptions.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-brand-700 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-brand-800 transition disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update Ticket"}
        </button>
      </form>
    </div>
  );
}
