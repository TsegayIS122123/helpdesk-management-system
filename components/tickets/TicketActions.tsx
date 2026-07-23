"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateTicketAction } from "@/app/actions/tickets";

const statusOptions = ["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const priorityOptions = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function TicketActions({ ticket, user, technicalUsers }: any) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canAssign = user.role === "MANAGER";
  const canChangeStatus =
    user.role === "MANAGER" ||
    (user.role === "TECHNICAL" && ticket.assignedToId === user.id) ||
    (user.role === "EMPLOYEE" &&
      ticket.createdById === user.id &&
      ticket.status === "RESOLVED");

  async function handleUpdate(formData: FormData) {
    setLoading(true);
    setError("");

    try {
      const result = await updateTicketAction(ticket.id, formData);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result.success) {
        router.refresh();
        setLoading(false);
      }
    } catch (err) {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  if (!canAssign && !canChangeStatus) {
    return null;
  }

  return (
    <div className="border-t border-gray-200 pt-6 mt-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        Update Ticket
      </h3>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
          {error}
        </div>
      )}

      <form
        action={handleUpdate}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {canChangeStatus && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              name="status"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              defaultValue={ticket.status}
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        )}

        {canAssign && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assign To
            </label>
            <select
              name="assignedToId"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              defaultValue={ticket.assignedToId || ""}
            >
              <option value="">Unassigned</option>
              {technicalUsers.map((tech: any) => (
                <option key={tech.id} value={tech.id}>
                  {tech.name} ({tech.email})
                </option>
              ))}
            </select>
          </div>
        )}

        {canAssign && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority
            </label>
            <select
              name="priority"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update Ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}
