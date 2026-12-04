import { EmptyState } from '@/components/ui/EmptyState';
import { buttonClasses } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-4">
      <EmptyState
        title="Page not found"
        description="The page you are looking for does not exist or has moved."
        action={
          <a href="/dashboard" className={buttonClasses({ variant: 'primary' })}>
            Go to dashboard
          </a>
        }
      />
    </div>
  );
}