'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createCategoryAction } from '@/app/actions/categories';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

export function CreateCategoryForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await createCategoryAction(formData);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSuccess('Category created.');
      formRef.current?.reset();
      router.refresh();
    } catch {
      setError('Could not create the category. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="name" label="Name" required>
          <Input id="name" name="name" minLength={2} maxLength={60} required />
        </Field>
        <Field id="description" label="Description" hint="Optional, up to 200 characters.">
          <Input id="description" name="description" maxLength={200} />
        </Field>
      </div>

      <div className="flex items-center justify-end">
        <Button type="submit" loading={loading}>
          {loading ? 'Creating...' : 'Create category'}
        </Button>
      </div>
    </form>
  );
}
