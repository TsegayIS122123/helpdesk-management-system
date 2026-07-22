'use client'

import { ClipboardList, AlertCircle, CheckCircle, Clock, Activity } from 'lucide-react'

interface DashboardStatsProps {
  stats: {
    total: number
    open: number
    inProgress: number
    resolved: number
    closed: number
    highPriority: number
  }
  role: string
}

export default function DashboardStats({ stats, role }: DashboardStatsProps) {
  const statCards = [
    {
      title: 'Total Tickets',
      value: stats.total,
      icon: ClipboardList,
      color: 'bg-blue-500',
      bg: 'bg-blue-50',
      text: 'text-blue-600',
    },
    {
      title: 'Open',
      value: stats.open,
      icon: AlertCircle,
      color: 'bg-yellow-500',
      bg: 'bg-yellow-50',
      text: 'text-yellow-600',
    },
    {
      title: 'In Progress',
      value: stats.inProgress,
      icon: Clock,
      color: 'bg-purple-500',
      bg: 'bg-purple-50',
      text: 'text-purple-600',
    },
    {
      title: 'Resolved',
      value: stats.resolved,
      icon: CheckCircle,
      color: 'bg-green-500',
      bg: 'bg-green-50',
      text: 'text-green-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((card) => (
        <div
          key={card.title}
          className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">{card.title}</p>
              <p className="text-3xl font-bold mt-2">{card.value}</p>
            </div>
            <div className={`${card.bg} p-3 rounded-full`}>
              <card.icon className={`w-6 h-6 ${card.text}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
