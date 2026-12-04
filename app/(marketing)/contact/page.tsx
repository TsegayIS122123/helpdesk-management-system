import type { Metadata } from 'next';
import { ContactForm } from '@/components/marketing/ContactForm';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Send a message to the IntelliDesk project: questions, feedback or a privacy request.',
};

export default function ContactPage() {
  return (
    <>
      <section className="bg-forest text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Contact</h1>
          <p className="mt-4 max-w-2xl text-base text-gray-200">
            A question about the project, a problem with your account or feedback on the design.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Send a message
            </h2>
            <p className="mt-4 max-w-lg text-base text-gray-600">
              Use the form to ask a question or send feedback. Include what you were doing and what
              you expected to happen, and the message will make sense on its own.
            </p>
            <p className="mt-4 max-w-lg text-base text-gray-600">We read every message.</p>
            <p className="mt-8 max-w-lg text-sm text-gray-500">
              This is a portfolio project. Please do not send confidential or real personal data.
            </p>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
