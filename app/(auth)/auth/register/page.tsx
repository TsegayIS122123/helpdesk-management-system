import type { Metadata } from 'next';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = {
  title: 'Create an account',
  description: 'Create an IntelliDesk account to submit and track help desk requests.',
};

export default function RegisterPage() {
  return <RegisterForm />;
}