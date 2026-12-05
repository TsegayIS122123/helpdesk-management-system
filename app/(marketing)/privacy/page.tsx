import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'What IntelliDesk stores, which cookie it uses, who can see the data, how long it is kept and where AI stands today.',
};

const sections = [
  {
    title: 'What we collect',
    items: [
      'Your name and email address, from the registration form.',
      'Your password, stored only as a hash and never shown again.',
      'The tickets you create, the comments you write and the activity recorded on each ticket.',
      'The messages sent through the contact form: name, email, subject and message.',
    ],
  },
  {
    title: 'Cookies',
    items: [
      'One session cookie, httpOnly, so the browser never exposes it to scripts.',
      'The cookie lasts 7 days, then you sign in again.',
      'No analytics cookies and no advertising cookies.',
    ],
  },
  {
    title: 'How data is used',
    items: [
      'To sign you in and keep your session valid.',
      'To show each person the tickets their role and categories allow.',
      'To keep the history of a ticket readable for the people who worked on it.',
      'To reply to messages sent through the contact form.',
    ],
  },
  {
    title: 'Who can see it',
    items: [
      'Employees see only the tickets they created.',
      'Technical staff see only the tickets assigned to them.',
      'Managers see the tickets in the categories they belong to.',
      'Administrators manage users and categories without reading ticket contents.',
    ],
  },
  {
    title: 'Retention and requests',
    items: [
      'Ticket data stays while the ticket exists, so the history remains complete.',
      'Contact messages are stored in the same database as the rest of the app.',
      'To ask about your data, use the contact form and describe your request.',
    ],
  },
  {
    title: 'AI',
    items: [
      'No ticket data is sent to any AI provider today.',
      'AI assistance is planned, not active.',
      'This page will be updated before any AI feature launches.',
    ],
  },
  {
    title: 'Demo notice',
    items: [
      'This is a portfolio project, not a production service.',
      'Do not enter confidential or real personal data.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <section className="bg-forest text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Privacy</h1>
          <p className="mt-4 max-w-2xl text-base text-gray-200">
            What IntelliDesk stores, who can see it and what happens to it.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        {sections.map((section) => (
          <div key={section.title} className="mb-10 last:mb-0">
            <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {section.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {section.items.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-gray-600 sm:text-base">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <p className="mt-10 border-t border-gray-200 pt-6 text-sm text-gray-500">
          Last updated: December 2026
        </p>
      </section>
    </>
  );
}
