import type { Metadata } from 'next';
import { NewTicketForm } from './NewTicketForm';

export const metadata: Metadata = {
  title: 'New ticket',
  description: 'Create a new help desk ticket with the category, priority and description you need.',
};

export default function NewTicketPage() {
  return <NewTicketForm />;
}