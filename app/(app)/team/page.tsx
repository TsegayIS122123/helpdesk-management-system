import type { Metadata } from 'next';
import { getAuthenticatedUser } from '@/app/actions/auth';
import { getTeamWorkload } from '@/app/actions/tickets';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonClasses } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'Team workload',
  description: 'Technical staff in your categories and their current ticket workload.',
};

export default async function TeamPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect('/auth/login');
  if (user.role !== 'MANAGER') notFound();

  const members = await getTeamWorkload();
  const totals = members.reduce(
    (sum, member) => ({
      assigned: sum.assigned + member.assigned,
      inProgress: sum.inProgress + member.inProgress,
      resolved: sum.resolved + member.resolved,
      total: sum.total + member.total,
    }),
    { assigned: 0, inProgress: 0, resolved: 0, total: 0 },
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Team workload"
        description="Technical staff assigned to your categories and their current ticket load."
      />

      {members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-10 w-10" aria-hidden="true" />}
          title="No technical staff found"
          description="No active technical staff are assigned to your categories yet."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <caption className="sr-only">Technical team workload by ticket status</caption>
              <thead className="bg-gray-50">
                <tr>
                  {['Name', 'Email', 'Assigned', 'In progress', 'Resolved', 'Total', ''].map(
                    (heading, index) => (
                      <th
                        key={`${heading}-${index}`}
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {members.map((member) => (
                  <tr key={member.id} className="transition-colors hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-ink">
                      {member.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {member.email}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {member.assigned}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {member.inProgress}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {member.resolved}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-ink">
                      {member.total}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link
                        href={`/tickets?assignee=${member.id}`}
                        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                      >
                        View tickets
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50">
                <tr>
                  <td className="px-4 py-3 text-sm font-semibold text-ink" colSpan={2}>
                    Team total
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-ink">{totals.assigned}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-ink">{totals.inProgress}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-ink">{totals.resolved}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-ink">{totals.total}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
