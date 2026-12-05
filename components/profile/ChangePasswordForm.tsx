'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { changePasswordAction } from '@/app/actions/profile';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

export function ChangePasswordForm({ heading = true }: { heading?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await changePasswordAction(formData);
      if (result.error) {
        setError(result.error);
      } else if (result.success) {
        setSuccess('Password changed.');
        router.refresh();
      }
    } catch {
      setError('Could not change your password. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      {heading && (
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Change password
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Use at least 8 characters. You will stay signed in after changing it.
          </p>
        </div>
      )}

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

      <Field id="currentPassword" label="Current password" required>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>

      <Field id="newPassword" label="New password" required hint="At least 8 characters">
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>

      <Field id="confirmPassword" label="Confirm new password" required>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>

      <Button type="submit" loading={loading}>
        {loading ? 'Updating...' : 'Update password'}
      </Button>
    </form>
  );
}
