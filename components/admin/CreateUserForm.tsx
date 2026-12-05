'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Check } from 'lucide-react';
import type { Role } from '@prisma/client';
import { createUserAction } from '@/app/actions/admin-users';
import { roleLabels } from '@/lib/labels';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';

const ROLE_OPTIONS: Role[] = ['EMPLOYEE', 'TECHNICAL', 'MANAGER', 'ADMIN'];

export function CreateUserForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setTemporaryPassword(null);
    setCopied(false);

    try {
      const result = await createUserAction(formData);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setTemporaryPassword(result.temporaryPassword);
      formRef.current?.reset();
      router.refresh();
    } catch {
      setError('Could not create the user. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function copyPassword() {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
    } catch {
      setError('Could not copy the password. Copy it manually.');
    }
  }

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {temporaryPassword && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          <p className="font-medium">User created.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="rounded bg-white px-2 py-1 font-mono text-base text-ink">
              {temporaryPassword}
            </code>
            <Button type="button" variant="secondary" size="sm" onClick={copyPassword}>
              {copied ? (
                <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <p className="mt-2 text-green-700">
            This password is shown only once. The user must change it at first sign in.
          </p>
          <button
            type="button"
            onClick={() => {
              setTemporaryPassword(null);
              setCopied(false);
            }}
            className="mt-2 text-xs font-medium text-green-800 underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field id="name" label="Name" required>
          <Input id="name" name="name" minLength={2} maxLength={100} required />
        </Field>
        <Field id="email" label="Email" required>
          <Input id="email" name="email" type="email" autoComplete="off" required />
        </Field>
        <Field id="role" label="Role" required>
          <Select id="role" name="role" defaultValue="EMPLOYEE">
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {roleLabels[role]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="flex items-center justify-end">
        <Button type="submit" loading={loading}>
          {loading ? 'Creating...' : 'Create user'}
        </Button>
      </div>
    </form>
  );
}
