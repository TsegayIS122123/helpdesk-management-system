import type { Metadata } from 'next';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export const metadata: Metadata = {
  title: 'Solutions',
  description:
    'How each role uses IntelliDesk: employees, technical staff, managers and administrators, with what each role can and cannot see.',
};

const roles = [
  {
    title: 'Employee',
    can: [
      'Create a request and choose its category',
      'Follow the status of your own tickets',
      'Comment on your tickets and confirm the resolution',
    ],
    cannot: [
      "See other people's tickets",
      'Assign tickets or change their priority',
      'Open the administrator area',
    ],
  },
  {
    title: 'Technical Staff',
    can: [
      'See the tickets assigned to you',
      'Move a ticket to In progress and then Resolved',
      'Comment on the tickets you work on',
    ],
    cannot: [
      'See tickets that are not assigned to you',
      'Assign work to other people',
      'Change the priority of a ticket',
    ],
  },
  {
    title: 'Manager',
    can: [
      'See the tickets in the categories you belong to',
      'Assign a ticket to technical staff in that category',
      'Set the priority and move the status forward',
    ],
    cannot: [
      'See tickets outside your categories',
      'Manage user accounts',
      'Read data from the administrator area',
    ],
  },
  {
    title: 'Administrator',
    can: [
      'Manage users and categories',
      'Create accounts for managers, technical staff and administrators',
      'Keep the platform secure and available',
    ],
    cannot: [
      'Read the contents of a ticket',
      'Read comments or ticket history',
      'Resolve or close a ticket on behalf of a team',
    ],
  },
];

export default function SolutionsPage() {
  return (
    <>
      <section className="bg-forest text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Solutions</h1>
          <p className="mt-4 max-w-2xl text-base text-gray-200">
            The same desk, seen from four seats. Each role gets the tools it needs and nothing
            beyond them.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:px-8">
        {roles.map((role) => (
          <section key={role.title}>
            <Card>
              <CardHeader>
                <CardTitle>{role.title}</CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                      What you can do
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {role.can.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-gray-700">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                            aria-hidden="true"
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                      What you will not see
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {role.cannot.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-gray-700">
                          <XCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-gray-400"
                            aria-hidden="true"
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>
        ))}
      </div>
    </>
  );
}
