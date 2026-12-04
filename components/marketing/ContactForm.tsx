'use client';

import { useRef, useState } from 'react';
import { submitContactAction } from '@/app/actions/contact';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';

type Status = 'idle' | 'loading' | 'sent' | 'error';

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setStatus('loading');

    const formData = new FormData(event.currentTarget);

    try {
      const result = await submitContactAction(formData);

      if (result.error) {
        setError(result.error);
        setStatus('error');
        return;
      }

      formRef.current?.reset();
      setStatus('sent');
    } catch {
      setError('Something went wrong. Please try again.');
      setStatus('error');
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {status === 'sent' ? (
        <div
          role="status"
          className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800"
        >
          Thank you. Your message was sent.
        </div>
      ) : null}

      <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
        <Field id="name" label="Name" required>
          <Input id="name" name="name" autoComplete="name" required maxLength={100} />
        </Field>

        <Field id="email" label="Email" required>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
          />
        </Field>

        <Field id="subject" label="Subject" required>
          <Input id="subject" name="subject" required maxLength={150} />
        </Field>

        <Field id="message" label="Message" required hint="10 to 2000 characters.">
          <Textarea id="message" name="message" required minLength={10} maxLength={2000} />
        </Field>

        <div aria-hidden="true" className="sr-only">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <Button type="submit" loading={status === 'loading'} className="w-full">
          {status === 'loading' ? 'Sending...' : 'Send message'}
        </Button>
      </form>
    </div>
  );
}
