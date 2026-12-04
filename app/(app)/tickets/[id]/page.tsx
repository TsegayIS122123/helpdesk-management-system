import { getTicketById } from "@/app/actions/tickets";
import { getAuthenticatedUser, getUsersByRole } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, User, Calendar, Tag, AlertCircle } from "lucide-react";
import TicketUpdateForm from "@/components/tickets/TicketUpdateForm";
import CommentSection from "@/components/tickets/CommentSection";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: ticketId } = await params;

  if (!ticketId) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          Invalid ticket ID
        </div>
      </div>
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) redirect("/auth/login");

  let ticket;
  try {
    ticket = await getTicketById(ticketId);
  } catch (error: any) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <Link
            href="/tickets"
            className="text-brand-700 hover:text-brand-800 flex items-center"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Tickets
          </Link>
        </div>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error.message || "Ticket not found. It may have been deleted."}
        </div>
      </div>
    );
  }

  // Get technical users for assignment (only if user is Manager)
  let technicalUsers: { id: string; name: string; email: string; role: string }[] = [];
  if (user.role === "MANAGER") {
    technicalUsers = await getUsersByRole("TECHNICAL");
  }

  // Role-based permissions
  const canManageAll = user.role === "MANAGER";
  const isTechnical = user.role === "TECHNICAL";
  const isEmployee = user.role === "EMPLOYEE";

  // Check if user can view this ticket
  const canViewTicket =
    canManageAll ||
    (isTechnical && ticket.assignedToId === user.id) ||
    (isEmployee && ticket.createdById === user.id);

  if (!canViewTicket) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          You don't have permission to view this ticket.
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    const colors = {
      OPEN: "bg-yellow-100 text-yellow-800",
      ASSIGNED: "bg-blue-100 text-blue-800",
      IN_PROGRESS: "bg-purple-100 text-purple-800",
      RESOLVED: "bg-green-100 text-green-800",
      CLOSED: "bg-gray-100 text-gray-800",
    };
    return colors[status as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      LOW: "text-gray-500",
      MEDIUM: "text-yellow-500",
      HIGH: "text-orange-500",
      CRITICAL: "text-red-500",
    };
    return colors[priority as keyof typeof colors] || "text-gray-500";
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <Link
          href="/tickets"
          className="text-brand-700 hover:text-brand-800 flex items-center"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Tickets
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-gray-800">
                {ticket.title}
              </h1>
              <span
                className={`px-2 py-1 text-xs rounded-full ${getStatusColor(ticket.status)}`}
              >
                {ticket.status}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1 flex items-center">
              <Tag className="w-3 h-3 mr-1" />
              #{ticket.number} •
              <Calendar className="w-3 h-3 ml-2 mr-1" />
              Created {new Date(ticket.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span
              className={`text-sm font-medium ${getPriorityColor(ticket.priority)}`}
            >
              <AlertCircle className="w-4 h-4 inline mr-1" />
              {ticket.priority}
            </span>
            <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
              {ticket.category?.name?.replace(/_/g, ' ') || 'Uncategorized'}
            </span>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm font-medium text-gray-500">Created By</p>
            <div className="flex items-center mt-1">
              <User className="w-4 h-4 text-gray-400 mr-1" />
              <p className="text-sm">{ticket.createdBy.name}</p>
            </div>
            <p className="text-xs text-gray-400 ml-5">
              {ticket.createdBy.email}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Assigned To</p>
            {ticket.assignedTo ? (
              <>
                <div className="flex items-center mt-1">
                  <User className="w-4 h-4 text-gray-400 mr-1" />
                  <p className="text-sm">{ticket.assignedTo.name}</p>
                </div>
                <p className="text-xs text-gray-400 ml-5">
                  {ticket.assignedTo.email}
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-400 mt-1">Not assigned</p>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <h2 className="text-sm font-medium text-gray-500 mb-2">
            Description
          </h2>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-gray-700 whitespace-pre-wrap">
              {ticket.description}
            </p>
          </div>
        </div>

        {/* ✅ UPDATE TICKET SECTION - Role-based */}
        <TicketUpdateForm
          ticket={ticket}
          user={user}
          technicalUsers={technicalUsers}
        />

        {/* Comments Section - Role-based */}
        <CommentSection
          ticketId={ticket.id}
          comments={ticket.comments}
          user={user}
          ticket={ticket}
        />

        {/* Activity Timeline */}
        <div className="mt-8 border-t border-gray-200 pt-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Activity Timeline
          </h3>
          <div className="space-y-3">
            {ticket.activities.length === 0 ? (
              <p className="text-gray-500 text-sm">No activities yet</p>
            ) : (
              ticket.activities.map((activity: any) => (
                <div
                  key={activity.id}
                  className="flex items-start space-x-3 text-sm"
                >
                  <div className="min-w-[80px] text-gray-400">
                    {new Date(activity.createdAt).toLocaleTimeString()}
                  </div>
                  <div className="flex-1">
                    <span className="font-medium">{activity.user.name}</span>
                    <span className="text-gray-600"> {activity.action}</span>
                    {activity.details && (
                      <span className="text-gray-500">
                        : {activity.details}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
