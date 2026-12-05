import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  EyeOff,
  History,
  Inbox,
  Laptop,
  Lock,
  Shapes,
  ShieldCheck,
  Sparkles,
  Users,
  UserX,
  Wand2,
  Search,
} from 'lucide-react';
import type { Priority, Status } from '@prisma/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge, StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'One help desk for every team',
  description:
    'IntelliDesk brings IT, Facilities, HR and every other internal request into one workspace, with clear ownership, tracking and a full history.',
};

const sampleTickets: { title: string; status: Status; priority: Priority }[] = [
  { title: 'VPN access for a new laptop', status: 'IN_PROGRESS', priority: 'HIGH' },
  { title: 'Meeting room projector is flickering', status: 'ASSIGNED', priority: 'MEDIUM' },
  { title: 'Replacement access badge', status: 'OPEN', priority: 'LOW' },
  { title: 'Onboarding checklist for Monday', status: 'RESOLVED', priority: 'MEDIUM' },
];

const problems = [
  {
    icon: Inbox,
    title: 'Scattered requests',
    text: 'A request starts in chat, moves to email, and the details get lost along the way.',
  },
  {
    icon: UserX,
    title: 'No clear owner',
    text: 'Nobody is sure who should pick it up, so the request simply waits.'
  },
  {
    icon: EyeOff,
    title: 'No visibility',
    text: 'There is no single place to see what is open, what is late and what was fixed.',
  },
];

const categories = [
  {
    icon: Laptop,
    title: 'IT Support',
    text: 'A laptop that will not start, VPN access, a broken monitor.',
  },
  {
    icon: Building2,
    title: 'Facilities',
    text: 'A flickering light, a broken desk, a meeting room that stays locked.',
  },
  {
    icon: Users,
    title: 'HR',
    text: 'A question about leave, a document request, help with onboarding.',
  },
  {
    icon: Shapes,
    title: 'Other',
    text: 'Anything that does not fit the categories your team already has.',
  },
];

const steps = [
  { title: 'Submit', text: 'An employee describes the problem and chooses a category.' },
  { title: 'Assign', text: 'A manager assigns the ticket to technical staff who work in that category.' },
  { title: 'Resolve', text: 'Technical staff update the progress and mark the work as done.' },
  { title: 'Confirm', text: 'The employee confirms the fix and the ticket is closed.' },
];

const roles = [
  {
    title: 'Employee',
    bullets: [
      'Create requests for the help you need',
      'Follow the progress and add comments',
      'Confirm the resolution when it is done',
    ],
  },
  {
    title: 'Technical Staff',
    bullets: [
      'See the tickets assigned to you',
      'Update progress as you work',
      'Comment on the ticket and resolve it',
    ],
  },
  {
    title: 'Manager',
    bullets: [
      'See the tickets in your categories',
      'Assign tickets to technical staff',
      'Set the priority and move the status forward',
    ],
  },
  {
    title: 'Administrator',
    bullets: [
      'Manage users and categories',
      'Keep the platform secure and running',
      'Support the platform without reading ticket contents',
    ],
  },
];

const security = [
  {
    icon: ShieldCheck,
    title: 'Verified sessions',
    text: 'Every request checks the session against the database, not only the cookie.',
  },
  {
    icon: Users,
    title: 'Role based visibility',
    text: 'People see the tickets their role and categories allow, and nothing more.',
  },
  {
    icon: Lock,
    title: 'Hashed passwords',
    text: 'Passwords are stored as hashes and are never sent back to the browser.',
  },
  {
    icon: History,
    title: 'Full history',
    text: 'Every ticket keeps its activity timeline, so the story stays in one place.',
  },
];

const aiFeatures = [
  {
    icon: Wand2,
    title: 'Smart triage',
    text: 'Suggests a category and a priority for a new request, so it reaches the right team faster.',
  },
  {
    icon: Search,
    title: 'Similar tickets',
    text: 'Finds earlier tickets with the same problem, so a known fix is not discovered twice.',
  },
  {
    icon: BookOpen,
    title: 'Knowledge answers',
    text: 'Answers common questions from approved articles and shows the sources it used.',
  },
];

const faqs = [
  {
    question: 'Who can create an account?',
    answer:
      'Anyone can register and receives an Employee account. Manager, technical staff and administrator accounts are created by an administrator.',
  },
  {
    question: 'Who can see my tickets?',
    answer:
      'As an employee you see only your own tickets. Technical staff see the tickets assigned to them. Managers see the tickets in the categories they belong to. Administrators manage the platform but do not open ticket contents.',
  },
  {
    question: 'Can we add our own categories?',
    answer:
      'Yes. Administrators and managers can add categories, so the desk fits the way your organisation already works.',
  },
  {
    question: 'Is AI used on my tickets today?',
    answer:
      'No. No AI feature is active yet and no ticket data is sent to any AI provider. AI assistance is on the roadmap and will always keep a person in the decision.',
  },
];

const sectionClassName = 'mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8';
const h2ClassName = 'text-2xl font-semibold tracking-tight text-ink sm:text-3xl';
const leadClassName = 'mt-4 max-w-2xl text-base text-gray-600';

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-forest text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.35),transparent)]"
        />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8">
          <div>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              One help desk for every team.
            </h1>
            <p className="mt-5 max-w-xl text-base text-gray-200 sm:text-lg">
              IntelliDesk brings IT, Facilities, HR and every other internal request into one
              workspace, with clear ownership, tracking and a full history.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/auth/register" className={buttonClasses({})}>
                Get started
              </Link>
              <Link href="/auth/login" className={buttonClasses({ variant: 'secondary' })}>
                Sign in
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="rounded-xl border border-white/10 bg-white p-4 text-ink shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <p className="text-sm font-semibold text-ink">Recent requests</p>
                <Badge className="bg-gray-100 text-gray-700">Today</Badge>
              </div>
              <ul className="divide-y divide-gray-100">
                {sampleTickets.map((ticket) => (
                  <li key={ticket.title} className="flex items-center justify-between gap-3 py-3">
                    <p className="truncate text-sm text-ink">{ticket.title}</p>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-3 text-right text-xs text-gray-400">Sample data</p>
          </div>
        </div>
      </section>

      {/* The problem */}
      <section className="bg-surface">
        <div className={sectionClassName}>
          <h2 className={h2ClassName}>Requests get lost between emails, chats and hallways.</h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {problems.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Card className="h-full">
                  <CardContent>
                    <Icon className="h-6 w-6 text-brand-700" aria-hidden="true" />
                    <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
                    <p className="mt-2 text-sm text-gray-600">{text}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-surface border-y border-gray-200">
        <div className={sectionClassName}>
          <h2 className={h2ClassName}>One desk for every team</h2>
          <p className={leadClassName}>
            A request belongs to a category, and a category belongs to the people who resolve it.
          </p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Card className="h-full">
                  <CardContent>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
                    <p className="mt-2 text-sm text-gray-600">{text}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
            <li>
              <div className="flex h-full flex-col justify-center rounded-xl border border-dashed border-gray-300 p-5">
                <h3 className="text-base font-semibold text-ink">Your own categories.</h3>
                <p className="mt-2 text-sm text-gray-600">Administrators can add more.</p>
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface">
        <div className={sectionClassName}>
          <h2 className={h2ClassName}>How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title}>
                <Card className="h-full">
                  <CardContent>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-sm font-semibold text-white">
                      {index + 1}
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-ink">{step.title}</h3>
                    <p className="mt-2 text-sm text-gray-600">{step.text}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Roles */}
      <section className="bg-surface border-y border-gray-200">
        <div className={sectionClassName}>
          <h2 className={h2ClassName}>Built for every role</h2>
          <p className={leadClassName}>
            Each role sees the part of the desk it needs, and no more than that.
          </p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map((role) => (
              <li key={role.title}>
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle>{role.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-5">
                    <ul className="space-y-2">
                      {role.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2 text-sm text-gray-600">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                            aria-hidden="true"
                          />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Security */}
      <section className="bg-surface">
        <div className={sectionClassName}>
          <h2 className={h2ClassName}>Secure by design</h2>
          <p className={leadClassName}>These protections are part of the platform today.</p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2">
            {security.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-sm text-gray-600">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* AI */}
      <section className="bg-surface border-y border-gray-200">
        <div className={sectionClassName}>
          <Badge className="bg-brand-50 text-brand-800">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Coming soon
          </Badge>
          <h2 className={`${h2ClassName} mt-4`}>
            AI that helps people decide, never decides for them.
          </h2>
          <p className={leadClassName}>
            Every suggestion is reviewed by a person, who decides what happens to the ticket.
          </p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {aiFeatures.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Card className="h-full">
                  <CardContent>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <Badge className="bg-gray-100 text-gray-700">Coming soon</Badge>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
                    <p className="mt-2 text-sm text-gray-600">{text}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-surface">
        <div className={sectionClassName}>
          <h2 className={h2ClassName}>Questions people ask</h2>
          <div className="mt-8 max-w-3xl divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
            {faqs.map((faq) => (
              <details key={faq.question} className="group p-5">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-base font-medium text-ink">
                  {faq.question}
                  <span
                    aria-hidden="true"
                    className="text-xl leading-none text-brand-700 group-open:hidden"
                  >
                    +
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden text-xl leading-none text-brand-700 group-open:inline"
                  >
                    &minus;
                  </span>
                </summary>
                <p className="mt-3 text-sm text-gray-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-surface text-ink">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Ready to bring every request into one place?
            </h2>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/auth/register" className={buttonClasses({ variant: 'primary' })}>
                Get started
              </Link>
              <Link href="/contact" className={buttonClasses({ variant: 'secondary' })}>
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
