import { getAuthenticatedUser } from "@/app/actions/auth";
import { getTickets, getTicketStats } from "@/app/actions/tickets";
import { redirect } from "next/navigation";
import Link from "next/link";
import DashboardStats from "@/components/dashboard/DashboardStats";
import RecentTickets from "@/components/dashboard/RecentTickets";
import { LogOut, PlusCircle, LayoutDashboard, Ticket } from "lucide-react";

export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/auth/login");

  const tickets = await getTickets();
  const stats = await getTicketStats();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Navigation */}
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
                  className="flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition"
                >
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Dashboard
                </Link>
                <Link
                  href="/tickets"
                  className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg transition"
                >
                  <Ticket className="w-4 h-4 mr-2" />
                  Tickets
                </Link>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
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
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            Welcome back, {user.name}
          </h2>
          <p className="text-gray-600 mt-1">
            {user.role === "MANAGER" && "Manage all tickets and team workload"}
            {user.role === "TECHNICAL" &&
              "View and manage your assigned tickets"}
            {user.role === "EMPLOYEE" && "Track your submitted tickets"}
          </p>
        </div>

        <DashboardStats stats={stats} role={user.role} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2">
            <RecentTickets tickets={tickets.slice(0, 5)} />
          </div>
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4">
                Quick Actions
              </h3>
              <Link
                href="/tickets/new"
                className="flex items-center justify-center w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <PlusCircle className="w-4 h-4 mr-2" />
                New Ticket
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
