'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createTicketAction } from '@/app/actions/tickets';
import { getAuthenticatedUser } from '@/app/actions/auth';
import { getActiveCategories } from '@/app/actions/categories';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Button, buttonClasses } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

export function NewTicketForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  useEffect(() => {
    const init = async () => {
      const userData = await getAuthenticatedUser();
      if (!userData) {
        router.push('/auth/login');
        return;
      }
      if (userData.role === 'TECHNICAL') {
        setAuthorized(false);
      }

      const catResult = await getActiveCategories();
      setCategories(catResult);
      setCategoriesLoaded(true);
    };
    init();
  }, [router]);

  async function handleSubmit(formData: FormData) {
    setError('');
    setLoading(true);

    try {
      const result = await createTicketAction(formData);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result.success && result.ticket) {
        router.push(`/tickets/${result.ticket.id}`);
        router.refresh();
      } else {
        setError('Failed to create ticket');
        setLoading(false);
      }
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  if (!authorized) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-10 w-10" aria-hidden="true" />}
        headingLevel={1}
        title="Access denied"
        description="Technical staff cannot create tickets. Tickets are created by employees or managers."
        action={
          <Link href="/dashboard" className={buttonClasses({ variant: 'primary' })}>
            Return to dashboard
          </Link>
        }
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader
        title="Create New Ticket"
        description="Describe the issue and we will route it to the right team."
        actions={
          <Link href="/tickets" className={buttonClasses({ variant: 'secondary' })}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to Tickets
          </Link>
        }
      />

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form action={handleSubmit} className="space-y-6">
          <Field id="title" label="Title" required hint="A short summary of the issue">
            <Input
              id="title"
              name="title"
              placeholder="Brief summary of the issue"
              required
              minLength={3}
            />
          </Field>

          <Field id="description" label="Description" required hint="Add the details the team needs">
            <Textarea
              id="description"
              name="description"
              placeholder="Detailed description of the problem"
              required
              minLength={10}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field id="categoryId" label="Category" required>
              {categoriesLoaded && categories.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No categories available. Ask an administrator to add one.
                </p>
              ) : (
                <Select id="categoryId" name="categoryId" required defaultValue="">
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Field id="priority" label="Priority" required>
              <Select id="priority" name="priority" required defaultValue="MEDIUM">
                {priorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Button type="submit" loading={loading} disabled={categoriesLoaded && categories.length === 0} className="w-full">
            {loading ? 'Creating ticket...' : 'Create Ticket'}
          </Button>
        </form>
      </div>
    </div>
  );
}
