import { PrismaClient } from '@prisma/client'
import { cookies } from 'next/headers'
import jwt from 'jsonwebtoken'
import { redirect } from 'next/navigation'
import DashboardStats from '@/components/dashboard/DashboardStats'
import DashboardCharts from '@/components/dashboard/DashboardCharts'
import RecentTickets from '@/components/dashboard/RecentTickets'

const prisma = new PrismaClient()
const JWT_SECRET = process.env.JWT_SECRET || 'secret-key'

async function getUser() {
  const cookieStore = cookies()
  const token = cookieStore.get('token')

  if (!token) {
    redirect('/auth/login')
  }

  try {
    const decoded = jwt.verify(token.value, JWT_SECRET) as any
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, name: true, role: true },
    })

    if (!user) {
      redirect('/auth/login')
    }

    return user
  } catch {
    redirect('/auth/login')
  }
}

async function getDashboardData(userId: string, role: string) {
  const whereClause = role === 'MANAGER'
    ? {}
    : role === 'TECHNICAL'
    ? { assignedToId: userId }
    : { createdById: userId }

  const tickets = await prisma.ticket.findMany({
    where: whereClause,
    include: {
      createdBy: true,
      assignedTo: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'OPEN').length,
    inProgress: tickets.filter(t => t.status === 'IN_PROGRESS').length,
    resolved: tickets.filter(t => t.status === 'RESOLVED').length,
    closed: tickets.filter(t => t.status === 'CLOSED').length,
    highPriority: tickets.filter(t => t.priority === 'CRITICAL' || t.priority === 'HIGH').length,
  }

  return { tickets, stats }
}

export default async function DashboardPage() {
  const user = await getUser()
  const { tickets, stats } = await getDashboardData(user.id, user.role)

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          Welcome back, {user.name}
        </h1>
        <p className="text-gray-600 mt-1">
          {user.role === 'MANAGER' && 'Manage all tickets and team workload'}
          {user.role === 'TECHNICAL' && 'View and manage your assigned tickets'}
          {user.role === 'EMPLOYEE' && 'Track your submitted tickets'}
        </p>
      </div>

      <DashboardStats stats={stats} role={user.role} />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <DashboardCharts tickets={tickets} />
        <RecentTickets tickets={tickets.slice(0, 5)} />
      </div>
    </div>
  )
}
