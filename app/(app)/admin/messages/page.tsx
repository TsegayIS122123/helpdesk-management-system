import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronDown, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { formatDate, timeAgo } from '@/lib/utils/helpers';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonClasses } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'Messages',
  description: 'Read messages submitted through the public contact form.',
};

const PAGE_SIZE = 15;

interface AdminMessagesPageProps {
  searchParams: Promise<{ page?: string }>;
}

function pageHref(page: number): string {
  return page > 1 ? `/admin/messages?page=${page}` : '/admin/messages';
}

export default async function AdminMessagesPage({ searchParams }: AdminMessagesPageProps) {
  await requireRole('ADMIN').catch(() => notFound());

  const params = await searchParams;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);

  const total = await prisma.contactMessage.count();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const countLabel = total === 1 ? '1 message' : `${total} messages`;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Messages"
        description={`${countLabel} submitted through the public contact form.`}
      />

      {messages.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />}
          title="No messages yet"
          description="Messages sent through the contact form will appear here."
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {messages.map((message) => {
              const fullDate = formatDate(message.createdAt);
              return (
                <li
                  key={message.id}
                  className="rounded-xl border border-gray-200 bg-white shadow-sm"
                >
                  <details className="group">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{message.subject}</p>
                        <p className="mt-0.5 text-sm text-gray-500">
                          {message.name} · {message.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <time
                          dateTime={new Date(message.createdAt).toISOString()}
                          title={fullDate}
                          className="text-xs text-gray-500"
                        >
                          {timeAgo(message.createdAt)}
                        </time>
                        <ChevronDown
                          className="h-4 w-4 text-gray-400 transition-transform group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </div>
                    </summary>
                    <div className="border-t border-gray-100 p-4">
                      <p className="whitespace-pre-wrap text-sm text-gray-700">
                        {message.message}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span>{fullDate}</span>
                        <a href={`mailto:${message.email}`} className="hover:text-brand-700">
                          Reply to {message.email}
                        </a>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>

          <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <p aria-live="polite" className="text-sm text-gray-500">
              Showing {from}–{to} of {countLabel}
            </p>
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <Link
                  href={pageHref(page - 1)}
                  className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                  Previous
                </Link>
              ) : (
                <span className={buttonClasses({ variant: 'secondary', size: 'sm' }) + ' opacity-40'}>
                  <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                  Previous
                </span>
              )}
              <span className="text-sm text-gray-500">
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={pageHref(page + 1)}
                  className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                >
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span className={buttonClasses({ variant: 'secondary', size: 'sm' }) + ' opacity-40'}>
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
