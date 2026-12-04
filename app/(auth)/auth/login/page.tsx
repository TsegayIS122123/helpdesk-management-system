'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { loginAction } from '@/app/actions/auth';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

const demoCredentials = [
  { role: 'Manager', email: 'manager1@company.com' },
  { role: 'Technical', email: 'tech1@company.com' },
  { role: 'Employee', email: 'emp1@company.com' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('email', email);
      formData.append('password', password);

      const result = await loginAction(formData);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result.success) {
        window.location.href = '/dashboard';
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold text-ink">Welcome back</h1>
        <p className="text-sm text-gray-500">Sign in to your helpdesk workspace.</p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field id="email" label="Email">
            <Input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              required
              aria-invalid={error ? true : undefined}
            />
          </Field>

          <Field id="password" label="Password">
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                required
                aria-invalid={error ? true : undefined}
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>

          <Button type="submit" loading={loading} className="w-full">
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        {isDemoMode && (
          <div className="mt-6 border-t border-gray-200 pt-4">
            <p className="mb-2 text-center text-xs font-medium uppercase tracking-wide text-gray-400">
              Quick demo access
            </p>
            <div className="grid grid-cols-3 gap-2">
              {demoCredentials.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => {
                    setEmail(demo.email);
                    setPassword('password123');
                    setError('');
                  }}
                  className="rounded-lg border border-gray-200 px-2 py-2 text-center text-xs font-medium text-ink transition-colors hover:bg-gray-100"
                  aria-label={`Fill demo credentials for ${demo.role}`}
                >
                  <span className="block font-semibold">{demo.role}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-gray-400">
                    {demo.email}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 text-center text-sm text-gray-500">
          Do not have an account?{' '}
          <a href="/auth/register" className="font-medium text-brand-700 hover:text-brand-800">
            Create one
          </a>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-gray-400">
        Secure login with JWT authentication and HTTP-only cookies
      </p>
    </div>
  );
}
