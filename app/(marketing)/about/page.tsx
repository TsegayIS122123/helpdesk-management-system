import type { Metadata } from 'next';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export const metadata: Metadata = {
  title: 'About',
  description:
    'IntelliDesk is a software project that shows how a role-based internal help desk can be designed and built.',
};

const objectives = [
  {
    title: 'One place for every request',
    text: 'Replace the mix of chat, email and memory with a single queue that keeps the details.',
  },
  {
    title: 'Clear ownership',
    text: 'A ticket always has a category and, once assigned, a person responsible for it.',
  },
  {
    title: 'Access that matches the role',
    text: 'People see the work they need to do, and the platform keeps everything else closed.',
  },
];

const principles = [
  {
    title: 'Clarity',
    text: 'Plain language, one meaning per status, and no hidden steps.',
  },
  {
    title: 'Least privilege',
    text: 'Each role starts with the smallest set of permissions that still lets it work.',
  },
  {
    title: 'Accessibility',
    text: 'Keyboard support, visible focus, readable contrast and labels on every field.',
  },
  {
    title: 'Humans decide',
    text: 'Automation may suggest. A person always decides what happens to a ticket.',
  },
];

const roadmap = [
  {
    title: '1. The platform',
    text: 'Tickets, categories, assignment, the status workflow, comments, history and role based access.',
  },
  {
    title: '2. AI assistance',
    text: 'Suggestions for triage, similar tickets and knowledge answers, always reviewed by a person.',
    planned: true,
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="bg-forest text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">About IntelliDesk</h1>
          <p className="mt-4 max-w-2xl text-base text-gray-200">
            IntelliDesk is a software project that shows how a role-based help desk can be
            designed and built.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Why it exists
          </h2>
          <p className="mt-4 text-base text-gray-600">
            It is a portfolio project, not a company product. The goal is to take a common
            problem, requests that get lost between teams, and build the smallest honest system
            that solves it: one queue, a category for every kind of work, an owner for every
            ticket and a history nobody has to reconstruct.
          </p>
        </div>

        <h2 className="mt-12 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Objectives
        </h2>
        <ul className="mt-6 grid gap-6 sm:grid-cols-3">
          {objectives.map((item) => (
            <li key={item.title}>
              <Card className="h-full">
                <CardContent>
                  <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm text-gray-600">{item.text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Design principles
          </h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2">
            {principles.map((item) => (
              <li key={item.title}>
                <Card className="h-full">
                  <CardContent>
                    <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                    <p className="mt-2 text-sm text-gray-600">{item.text}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Roadmap</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2">
          {roadmap.map((step) => (
            <li key={step.title}>
              <Card className="h-full">
                <CardContent>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                    {step.planned ? (
                      <Badge className="shrink-0 bg-brand-50 text-brand-800">Coming soon</Badge>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-gray-600">{step.text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
