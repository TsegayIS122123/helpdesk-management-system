import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Check,
  Database,
  Server,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Role } from '@prisma/client';
import packageJson from '@/package.json';
import { env } from '@/lib/env';
import { checkDatabaseHealth } from '@/lib/health';
import { requireRole } from '@/lib/auth/session';
import { COOKIE_MAX_AGE } from '@/lib/auth/token';
import { roleLabels } from '@/lib/labels';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export const metadata: Metadata = {
  title: 'System',
  description: 'Runtime health, platform settings and the role permissions matrix.',
};

const COLUMNS: Role[] = ['EMPLOYEE', 'TECHNICAL', 'MANAGER', 'ADMIN'];

type MatrixValues = Record<Role, boolean>;

interface MatrixRow {
  capability: string;
  values: MatrixValues;
}

const MATRIX: MatrixRow[] = [
  {
    capability: 'Create tickets',
    values: { EMPLOYEE: true, TECHNICAL: false, MANAGER: true, ADMIN: false },
  },
  {
    capability: 'View own tickets',
    values: { EMPLOYEE: true, TECHNICAL: true, MANAGER: true, ADMIN: false },
  },
  {
    capability: 'View tickets in category',
    values: { EMPLOYEE: false, TECHNICAL: false, MANAGER: true, ADMIN: false },
  },
  {
    capability: 'Assign tickets',
    values: { EMPLOYEE: false, TECHNICAL: false, MANAGER: true, ADMIN: false },
  },
  {
    capability: 'Change priority',
    values: { EMPLOYEE: false, TECHNICAL: false, MANAGER: true, ADMIN: false },
  },
  {
    capability: 'Change status',
    values: { EMPLOYEE: true, TECHNICAL: true, MANAGER: true, ADMIN: false },
  },
  {
    capability: 'Comment on tickets',
    values: { EMPLOYEE: true, TECHNICAL: true, MANAGER: true, ADMIN: false },
  },
  {
    capability: 'Manage users',
    values: { EMPLOYEE: false, TECHNICAL: false, MANAGER: false, ADMIN: true },
  },
  {
    capability: 'Manage categories',
    values: { EMPLOYEE: false, TECHNICAL: false, MANAGER: true, ADMIN: true },
  },
  {
    capability: 'Read audit log',
    values: { EMPLOYEE: false, TECHNICAL: false, MANAGER: false, ADMIN: true },
  },
  {
    capability: 'Read ticket contents',
    values: { EMPLOYEE: true, TECHNICAL: true, MANAGER: true, ADMIN: false },
  },
];

export default async function AdminSystemPage() {
  await requireRole('ADMIN').catch(() => notFound());

  const database = await checkDatabaseHealth();
  const databaseOk = database.ok;
  const databaseLatencyMs = database.latencyMs;

  const aiEnabled = process.env.AI_ENABLED === 'true';
  const sessionDays = Math.round(COOKIE_MAX_AGE / 86_400);
  const selfRegistration = env.ALLOW_SELF_REGISTRATION === 'true' ? 'Allowed' : 'Disabled';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="System"
        description="Runtime health, platform settings and the roles matrix. Read-only; no secrets are shown."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
            <Server className="h-4 w-4" aria-hidden="true" />
            Runtime
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-gray-700">
                <Database className="h-4 w-4 text-gray-400" aria-hidden="true" />
                Database
              </dt>
              <dd className="flex items-center gap-2">
                <Badge
                  className={
                    databaseOk ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }
                >
                  {databaseOk ? 'Connected' : 'Unreachable'}
                </Badge>
                {databaseOk && databaseLatencyMs !== null ? (
                  <span className="text-xs text-gray-500">{databaseLatencyMs} ms</span>
                ) : null}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-gray-700">Environment</dt>
              <dd className="font-mono text-xs text-gray-600">
                {process.env.NODE_ENV ?? 'unknown'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-gray-700">App version</dt>
              <dd className="font-mono text-xs text-gray-600">{packageJson.version}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-gray-700">Node.js</dt>
              <dd className="font-mono text-xs text-gray-600">{process.version}</dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            Platform
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-gray-700">Self-registration</dt>
              <dd>
                <Badge
                  className={
                    selfRegistration === 'Allowed'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-700'
                  }
                >
                  {selfRegistration}
                </Badge>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-gray-700">Session lifetime</dt>
              <dd className="font-medium text-ink">
                {sessionDays} day{sessionDays === 1 ? '' : 's'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-gray-700">AI features</dt>
              <dd>
                <Badge
                  className={
                    aiEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
                  }
                >
                  {aiEnabled ? 'On' : 'Off'}
                </Badge>
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-gray-500">
            {aiEnabled
              ? 'AI features are enabled for this deployment.'
              : 'AI features are not enabled in this build.'}
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Roles and permissions
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Technical staff see tickets assigned to them. Managers see tickets in the categories they
          belong to. Administrators manage accounts, categories and the audit log but cannot read
          ticket contents.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
              <caption className="sr-only">Permission matrix by role and capability</caption>
            <thead className="bg-gray-50">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                >
                  Capability
                </th>
                {COLUMNS.map((role) => (
                  <th
                    key={role}
                    scope="col"
                    className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500"
                  >
                    {roleLabels[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MATRIX.map((row) => (
                <tr key={row.capability}>
                  <th
                    scope="row"
                    className="whitespace-nowrap px-4 py-2.5 text-left text-sm font-medium text-ink"
                  >
                    {row.capability}
                  </th>
                  {COLUMNS.map((role) => {
                    const allowed = row.values[role];
                    return (
                      <td key={role} className="px-4 py-2.5 text-center">
                        <span
                          className={
                            allowed
                              ? 'inline-flex items-center gap-1 text-sm text-green-700'
                              : 'inline-flex items-center gap-1 text-sm text-gray-500'
                          }
                        >
                          {allowed ? (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <X className="h-4 w-4" aria-hidden="true" />
                          )}
                          {allowed ? 'Yes' : 'No'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
