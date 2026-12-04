import type { Metadata } from 'next';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export const metadata: Metadata = {
  title: 'Features',
  description:
    'What IntelliDesk does today: tickets, categories, assignment, status workflow, priorities, comments, activity history, role based access and dashboard statistics.',
};

const available = [
  {
    title: 'Ticket creation',
    text: 'Employees and managers describe a problem, choose a category and send it to the desk.',
  },
  {
    title: 'Categories',
    text: 'Every ticket belongs to a category, so it reaches the team that resolves that kind of work.',
  },
  {
    title: 'Assignment to technical staff',
    text: 'Managers assign a ticket to technical staff who work in its category.',
  },
  {
    title: 'Status workflow',
    text: 'Open, Assigned, In progress, Resolved and Closed, with only the valid next step offered.',
  },
  {
    title: 'Priorities',
    text: 'Low, Medium, High and Critical, so the urgent work is visible first.',
  },
  {
    title: 'Comments',
    text: 'Everyone who can see a ticket can discuss it in one place instead of in private messages.',
  },
  {
    title: 'Activity timeline',
    text: 'Each change is recorded on the ticket in order, so the history stays readable.',
  },
  {
    title: 'Role based access',
    text: 'Every role sees only the tickets and actions its permissions allow.',
  },
  {
    title: 'Dashboard statistics',
    text: 'A short overview of open, in progress and resolved tickets for the work you can see.',
  },
];

const planned = [
  {
    title: 'AI triage',
    text: 'A suggestion for the category and priority of a new request, reviewed by a person before it is applied.',
  },
  {
    title: 'Similar ticket detection',
    text: 'Earlier tickets with the same problem shown next to a new one, so a known fix is reused.',
  },
  {
    title: 'Knowledge base assistant',
    text: 'Answers built from approved articles, with the sources shown next to the answer.',
  },
  {
    title: 'Notifications',
    text: 'A message when a ticket you follow changes, so nobody has to refresh the page.',
  },
];

export default function FeaturesPage() {
  return (
    <>
      <section className="bg-forest text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Features</h1>
          <p className="mt-4 max-w-2xl text-base text-gray-200">
            Everything below is available in IntelliDesk today. Anything still being built is
            labelled and kept in its own list.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Available now
        </h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {available.map((feature) => (
            <li key={feature.title}>
              <Card className="h-full">
                <CardContent>
                  <h3 className="text-base font-semibold text-ink">{feature.title}</h3>
                  <p className="mt-2 text-sm text-gray-600">{feature.text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Planned</h2>
          <p className="mt-4 max-w-2xl text-base text-gray-600">
            These features are not active yet. When they arrive, a person will still review every
            suggestion before it changes a ticket.
          </p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2">
            {planned.map((feature) => (
              <li key={feature.title}>
                <Card className="h-full">
                  <CardContent>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold text-ink">{feature.title}</h3>
                      <Badge className="shrink-0 bg-brand-50 text-brand-800">Coming soon</Badge>
                    </div>
                    <p className="mt-2 text-sm text-gray-600">{feature.text}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
