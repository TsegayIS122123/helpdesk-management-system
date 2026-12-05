import type { Metadata } from 'next';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your IntelliDesk account to manage help desk requests.',
};

export default function LoginPage() {
  return <LoginForm />;
}