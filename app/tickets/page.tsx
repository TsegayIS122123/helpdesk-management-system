import { getTickets } from "@/app/actions/tickets";
import { getAuthenticatedUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogOut, PlusCircle, LayoutDashboard, Ticket } from "lucide-react";
import TicketFilters from "@/components/tickets/TicketFilters";

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
  }>;
}) {
  const params = await searchParams;

  const user = await getAuthenticatedUser();
  if (!user) redirect("/auth/login");

  const tickets = await getTickets({
    status: params.status,
    priority: params.priority,
    category: params.category,
    search: params.search,
  });

  // Role-based permissions
  const canCreateTicket = user.role === "EMPLOYEE" || user.role === "MANAGER";
  const canManageAll = user.role === "MANAGER";
  const isTechnical = user.role === "TECHNICAL";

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

  // Get role-specific message
  const getRoleMessage = () => {
    if (canManageAll) return `Showing all ${tickets.length} tickets`;
    if (isTechnical) return `Showing ${tickets.length} tickets assigned to you`;
    return `Showing ${tickets.length} of your tickets`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <h1 className="text-xl font-bold text-gray-800">
                Helpdesk System
              </h1>
              <nav className="flex space-x-4">
                <Link
                  href="/dashboard"
                  className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg transition"
                >
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Dashboard
                </Link>
                <Link
                  href="/tickets"
                  className="flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition"
                >
                  <Ticket className="w-4 h-4 mr-2" />
                  Tickets
                </Link>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <span
                className={`px-2 py-1 text-xs rounded-full ${
                  user.role === "MANAGER"
                    ? "bg-purple-100 text-purple-700"
                    : user.role === "TECHNICAL"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-green-100 text-green-700"
                }`}
              >
                {user.role}
              </span>
              <span className="text-sm text-gray-600">
                Welcome, {user.name}
              </span>
              <form action="/auth/logout" method="POST">
                <button
                  type="submit"
                  className="flex items-center px-3 py-1.5 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  Logout
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Tickets</h1>
            <p className="text-sm text-gray-500 mt-1">{getRoleMessage()}</p>
          </div>
          {/* Role-based New Ticket button */}
          {canCreateTicket && (
            <Link
              href="/tickets/new"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center"
            >
              <PlusCircle className="w-4 h-4 mr-2" />
              New Ticket
            </Link>
          )}
        </div>

        {/* Filters - Available to all roles */}
        <TicketFilters />

        {/* Ticket List */}
        <div className="space-y-4">
          {tickets.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-8 text-center">
              <p className="text-gray-500">
                {isTechnical
                  ? "No tickets assigned to you"
                  : canManageAll
                    ? "No tickets found"
                    : "You have no tickets"}
              </p>
              {canCreateTicket && (
                <Link
                  href="/tickets/new"
                  className="inline-block mt-4 text-blue-600 hover:text-blue-800"
                >
                  Create your first ticket →
                </Link>
              )}
            </div>
          ) : (
            tickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/tickets/${ticket.id}`}
                className="block bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm font-semibold text-gray-900">
                        #{ticket.number}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs rounded-full ${getStatusColor(ticket.status)}`}
                      >
                        {ticket.status.replace("_", " ")}
                      </span>
                      <span
                        className={`text-xs font-medium ${getPriorityColor(ticket.priority)}`}
                      >
                        ● {ticket.priority}
                      </span>
                      <span className="text-xs text-gray-500">
                        {ticket.category?.name?.replace("_", " ") || 'Uncategorized'}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold mt-2">
                      {ticket.title}
                    </h2>
                    <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                      {ticket.description}
                    </p>
                    <div className="flex items-center space-x-4 mt-3 text-sm text-gray-500">
                      <span>Created by: {ticket.createdBy.name}</span>
                      <span>
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </span>
                      {ticket.assignedTo && (
                        <span>Assigned to: {ticket.assignedTo.name}</span>
                      )}
                      <span className="flex items-center space-x-1">
                        <span>💬</span>
                        <span>{ticket.comments.length}</span>
                      </span>
                    </div>
                  </div>
                  {/* Role-based badges */}
                  {canManageAll && (
                    <span className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded ml-2">
                      Manage
                    </span>
                  )}
                  {isTechnical && ticket.assignedToId === user.id && (
                    <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded ml-2">
                      Your Ticket
                    </span>
                  )}
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
