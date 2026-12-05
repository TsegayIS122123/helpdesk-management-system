import type { Metadata } from 'next';
import { getTicketById } from '@/app/actions/tickets';
import { getAuthenticatedUser } from '@/app/actions/auth';
import { prisma } from '@/lib/prisma';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, User, Calendar, Tag, Clock, MessageSquareText } from 'lucide-react';
import TicketUpdateForm from '@/components/tickets/TicketUpdateForm';
import CommentSection from '@/components/tickets/CommentSection';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { buttonClasses } from '@/components/ui/Button';
import { timeAgo } from '@/lib/utils/helpers';

export const metadata: Metadata = {
  title: 'Ticket details',
  description: 'View a help desk ticket, its activity timeline and comments.',
};

const actionLabels: Record<string, string> = {
  created: 'created this ticket',
  STATUS_CHANGED: 'changed the status',
  PRIORITY_CHANGED: 'changed the priority',
  ASSIGNED: 'updated the assignment',
  COMMENT_ADDED: 'added a comment',
};

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: ticketId } = await params;
  if (!ticketId) notFound();

  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');

  let ticket: Awaited<ReturnType<typeof getTicketById>>;
  try {
    ticket = await getTicketById(ticketId);
  } catch {
    notFound();
  }

  let technicalUsers: { id: string; name: string; email: string; role: string }[] = [];
  if (user.role === 'MANAGER') {
    technicalUsers = await prisma.user.findMany({
      where: {
        role: 'TECHNICAL',
        isActive: true,
        memberships: { some: { categoryId: ticket.categoryId } },
      },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: 'asc' },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol className="flex items-center gap-2 text-gray-500">
          <li>
            <Link href="/tickets" className="hover:text-brand-700">
              Tickets
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-ink">#{ticket.number}</li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-ink">{ticket.title}</h1>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              {ticket.category?.name || 'Uncategorized'}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Created {timeAgo(ticket.createdAt)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Updated {timeAgo(ticket.updatedAt)}
            </span>
          </p>
        </div>
        <Link href="/tickets" className={buttonClasses({ variant: 'secondary' })}>
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
          Back to tickets
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card className="p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Description
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {ticket.description}
            </p>
          </Card>

          <TicketUpdateForm ticket={ticket} user={user} technicalUsers={technicalUsers} />

          <Card className="p-5">
            <CommentSection
              ticketId={ticket.id}
              comments={ticket.comments}
              user={user}
              ticket={ticket}
            />
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card className="p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Details</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Created by
                </dt>
                <dd className="mt-1 flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-400" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{ticket.createdBy.name}</span>
                    <span className="block truncate text-xs text-gray-500">
                      {ticket.createdBy.email}
                    </span>
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Assigned to
                </dt>
                <dd className="mt-1">
                  {ticket.assignedTo ? (
                    <span className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">
                          {ticket.assignedTo.name}
                        </span>
                        <span className="block truncate text-xs text-gray-500">
                          {ticket.assignedTo.email}
                        </span>
                      </span>
                    </span>
                  ) : (
                    <span className="text-gray-500">Not assigned yet</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Created
                </dt>
                <dd className="mt-1 text-gray-700">
                  <time dateTime={new Date(ticket.createdAt).toISOString()}>
                    {new Date(ticket.createdAt).toLocaleString()}
                  </time>
                </dd>
              </div>
              {ticket.resolvedAt && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Resolved
                  </dt>
                  <dd className="mt-1 text-gray-700">
                    <time dateTime={new Date(ticket.resolvedAt).toISOString()}>
                      {new Date(ticket.resolvedAt).toLocaleString()}
                    </time>
                  </dd>
                </div>
              )}
              {ticket.closedAt && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Closed
                  </dt>
                  <dd className="mt-1 text-gray-700">
                    <time dateTime={new Date(ticket.closedAt).toISOString()}>
                      {new Date(ticket.closedAt).toLocaleString()}
                    </time>
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              Activity
            </h2>
            {ticket.activities.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No activity recorded yet.</p>
            ) : (
              <ol className="mt-4 space-y-4">
                {ticket.activities.map((activity) => (
                  <li key={activity.id} className="flex gap-3 text-sm">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-gray-700">
                        <span className="font-medium text-ink">{activity.user.name}</span>{' '}
                        {actionLabels[activity.action] ?? activity.action}
                        {activity.details && (
                          <span className="text-gray-500"> · {activity.details}</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        <time
                          dateTime={new Date(activity.createdAt).toISOString()}
                          title={new Date(activity.createdAt).toLocaleString()}
                        >
                          {timeAgo(activity.createdAt)}
                        </time>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
