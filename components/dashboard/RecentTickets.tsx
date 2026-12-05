"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface RecentTicket {
  id: string;
  number: number;
  title: string;
  status: string;
  priority: string;
  createdAt: string | Date;
  createdBy: { name: string };
}

interface RecentTicketsProps {
  tickets: RecentTicket[];
}

export default function RecentTickets({ tickets }: RecentTicketsProps) {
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
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800">Recent Tickets</h2>
        <Link
          href="/tickets"
          className="text-sm text-brand-700 hover:text-blue-700 flex items-center"
        >
          View all <ChevronRight className="w-4 h-4 ml-1" />
        </Link>
      </div>
      <div className="space-y-3">
        {tickets.length === 0 ? (
          <p className="text-gray-500 text-sm">No tickets to display</p>
        ) : (
          tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/tickets/${ticket.id}`}
              className="block p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-900">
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
                  </div>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                    {ticket.title}
                  </p>
                  <div className="flex items-center space-x-4 mt-1 text-xs text-gray-500">
                    <span>Created by: {ticket.createdBy.name}</span>
                    <span>
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
