"use client";

import {
  ClipboardList,
  AlertCircle,
  CheckCircle,
  Clock,
  Activity,
} from "lucide-react";

interface DashboardStatsProps {
  stats: {
    total: number;
    open: number;
    assigned: number;
    inProgress: number;
    resolved: number;
    closed: number;
    highPriority: number;
    critical: number;
  };
  role: string;
}

export default function DashboardStats({ stats, role }: DashboardStatsProps) {
  const statCards = [
    {
      title: "Total Tickets",
      value: stats.total,
      icon: ClipboardList,
      color: "bg-blue-500",
      bg: "bg-blue-50",
      text: "text-brand-700",
    },
    {
      title: "Open",
      value: stats.open,
      icon: AlertCircle,
      color: "bg-yellow-500",
      bg: "bg-yellow-50",
      text: "text-yellow-600",
    },
    {
      title: "Assigned",
      value: stats.assigned,
      icon: Activity,
      color: "bg-indigo-500",
      bg: "bg-indigo-50",
      text: "text-indigo-600",
    },
    {
      title: "In Progress",
      value: stats.inProgress,
      icon: Clock,
      color: "bg-purple-500",
      bg: "bg-purple-50",
      text: "text-purple-600",
    },
    {
      title: "Resolved",
      value: stats.resolved,
      icon: CheckCircle,
      color: "bg-green-500",
      bg: "bg-green-50",
      text: "text-green-600",
    },
    {
      title: "Closed",
      value: stats.closed,
      icon: CheckCircle,
      color: "bg-gray-500",
      bg: "bg-gray-50",
      text: "text-gray-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {statCards.map((card) => (
        <div
          key={card.title}
          className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                {card.title}
              </p>
              <p className="text-2xl font-bold mt-1">{card.value}</p>
            </div>
            <div className={`${card.bg} p-2 rounded-full`}>
              <card.icon className={`w-4 h-4 ${card.text}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
