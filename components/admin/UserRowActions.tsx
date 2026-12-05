'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, KeyRound, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import type { Role } from '@prisma/client';
import {
  resetUserPasswordAction,
  setUserActiveAction,
  updateUserRoleAction,
} from '@/app/actions/admin-users';
import { roleLabels } from '@/lib/labels';
import { Button } from '@/components/ui/Button';
import { Field, Select } from '@/components/ui/Field';

const ROLE_OPTIONS: Role[] = ['EMPLOYEE', 'TECHNICAL', 'MANAGER', 'ADMIN'];

export interface UserRowActionsProps {
  user: {
    id: string;
    name: string;
    role: Role;
    isActive: boolean;
  };
}

type DialogMode = 'role' | 'active' | 'reset' | null;

export function UserRowActions({ user }: UserRowActionsProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = `user-action-title-${user.id}`;
  const roleSelectId = `new-role-${user.id}`;
  const [mode, setMode] = useState<DialogMode>(null);
  const [selectedRole, setSelectedRole] = useState<Role>(user.role);
  const [confirmStep, setConfirmStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (mode && !dialog.open) dialog.showModal();
    if (!mode && dialog.open) dialog.close();
  }, [mode]);

  function openDialog(nextMode: Exclude<DialogMode, null>) {
    setError('');
    setTemporaryPassword(null);
    setCopied(false);
    setConfirmStep(false);
    setSelectedRole(user.role);
    setMode(nextMode);
  }

  function handleClose() {
    setMode(null);
    setSelectedRole(user.role);
    setConfirmStep(false);
    setError('');
    setTemporaryPassword(null);
    setCopied(false);
    setLoading(false);
  }

  function finish() {
    setMode(null);
    router.refresh();
  }

  async function submitRole() {
    if (selectedRole === user.role) {
      setError('They already have that role.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await updateUserRoleAction(user.id, selectedRole);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      finish();
    } catch {
      setError('Could not update the role. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function submitActive() {
    setLoading(true);
    setError('');
    try {
      const result = await setUserActiveAction(user.id, !user.isActive);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      finish();
    } catch {
      setError('Could not update the account. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function submitReset() {
    setLoading(true);
    setError('');
    try {
      const result = await resetUserPasswordAction(user.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setTemporaryPassword(result.temporaryPassword);
      router.refresh();
    } catch {
      setError('Could not reset the password. Please try again.');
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
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button variant="secondary" size="sm" onClick={() => openDialog('role')}>
          <ShieldCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          Change role
        </Button>
        <Button variant="secondary" size="sm" onClick={() => openDialog('active')}>
          {user.isActive ? (
            <UserX className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <UserCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          )}
          {user.isActive ? 'Deactivate' : 'Activate'}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => openDialog('reset')}>
          <KeyRound className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          Reset password
        </Button>
      </div>

      <dialog
        ref={dialogRef}
        onClose={handleClose}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-gray-200 bg-white p-0 text-left shadow-xl backdrop:bg-gray-900/40"
      >
        {mode && (
          <div className="p-5">
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {mode === 'role' && (
              <div className="space-y-4">
                <div>
                  <h2 id={titleId} className="text-lg font-semibold text-ink">
                    Change role for {user.name}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Their access across tickets and administration changes immediately.
                  </p>
                </div>

                {confirmStep ? (
                  <>
                    <p className="text-sm text-gray-700">
                      Change <span className="font-medium">{user.name}</span> from{' '}
                      <span className="font-medium">{roleLabels[user.role]}</span> to{' '}
                      <span className="font-medium">{roleLabels[selectedRole]}</span>? This takes
                      effect immediately.
                    </p>
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" onClick={() => setConfirmStep(false)}>
                        Back
                      </Button>
                      <Button onClick={submitRole} loading={loading}>
                        Confirm change
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <Field id={roleSelectId} label="New role">
                      <Select
                        id={roleSelectId}
                        value={selectedRole}
                        onChange={(event) => setSelectedRole(event.target.value as Role)}
                        autoFocus
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {roleLabels[role]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" onClick={() => setMode(null)}>
                        Cancel
                      </Button>
                      <Button onClick={() => setConfirmStep(true)}>Review change</Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {mode === 'active' && (
              <div className="space-y-4">
                <div>
                  <h2 id={titleId} className="text-lg font-semibold text-ink">
                    {user.isActive ? 'Deactivate' : 'Activate'} {user.name}
                  </h2>
                  <p className="mt-1 text-sm text-gray-700">
                    {user.isActive
                      ? 'They are signed out immediately and cannot sign in.'
                      : 'They will be able to sign in again immediately.'}
                  </p>
                  {user.isActive && (
                    <p className="mt-2 text-sm text-gray-500">
                      Their tickets and history are kept. Open tickets assigned to a technician must
                      be reassigned first.
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setMode(null)} autoFocus>
                    Cancel
                  </Button>
                  <Button
                    variant={user.isActive ? 'danger' : 'primary'}
                    onClick={submitActive}
                    loading={loading}
                  >
                    {user.isActive ? 'Deactivate account' : 'Activate account'}
                  </Button>
                </div>
              </div>
            )}

            {mode === 'reset' && (
              <div className="space-y-4">
                <div>
                  <h2 id={titleId} className="text-lg font-semibold text-ink">
                    Reset password for {user.name}
                  </h2>
                  {temporaryPassword ? (
                    <p className="mt-1 text-sm text-gray-700">
                      Share this temporary password with {user.name}. They must change it at first
                      sign in.
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-gray-700">
                      This replaces their password with a new temporary one. They must change it at
                      first sign in.
                    </p>
                  )}
                </div>

                {temporaryPassword ? (
                  <>
                    <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                      <div className="flex flex-wrap items-center gap-2">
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
                      <p className="mt-2 text-sm text-green-800">
                        This password is shown only once. The user must change it at first sign in.
                      </p>
                    </div>
                    <div className="flex justify-end">
                      <Button onClick={() => setMode(null)}>Close</Button>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => setMode(null)} autoFocus>
                      Cancel
                    </Button>
                    <Button onClick={submitReset} loading={loading}>
                      Reset password
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
