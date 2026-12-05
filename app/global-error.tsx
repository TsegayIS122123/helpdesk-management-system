'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled app error:', error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          color: '#0f172a',
          background: '#f8fafc',
        }}
      >
        <div
          style={{
            maxWidth: '28rem',
            padding: '1.5rem',
            border: '1px solid #e2e8f0',
            borderRadius: '0.75rem',
            background: '#ffffff',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
            textAlign: 'center',
          }}
        >
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem' }}>
            Something went wrong
          </h1>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', lineHeight: 1.5, color: '#475569' }}>
            The application hit an unexpected error. Your data is safe — please try again in a
            moment.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: '0.6rem 1rem',
              border: 'none',
              borderRadius: '0.5rem',
              background: '#047857',
              color: '#ffffff',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}