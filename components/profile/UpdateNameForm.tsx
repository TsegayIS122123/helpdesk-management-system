'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateNameAction } from '@/app/actions/profile';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

export function UpdateNameForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await updateNameAction(formData);
      if (result.error) {
        setError(result.error);
      } else if (result.success) {
        setSuccess('Name updated.');
        router.refresh();
      }
    } catch {
      setError('Could not update your name. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form action={handleSubmit} className="space-y-4">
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

      <Field id="name" label="Display name" required>
        <Input
          id="name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={2}
          maxLength={80}
          required
        />
      </Field>

      <Button type="submit" loading={loading} disabled={name.trim() === initialName.trim()}>
        {loading ? 'Saving...' : 'Save name'}
      </Button>
    </form>
  );
}
