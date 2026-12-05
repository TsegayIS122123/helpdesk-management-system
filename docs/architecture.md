# Architecture

## Current Stack

- Next.js 16.2.11 (App Router, Turbopack)
- React 19.2.4
- TypeScript 5
- Tailwind CSS 4
- Prisma 5.22
- PostgreSQL 15
- JWT in an HTTP-only cookie, verified against the database
- Server Actions for mutations
- Vitest for tests

## Route groups

- `(marketing)` — public landing pages (/, /about, /features, /solutions, /pricing, /contact, /privacy).
- `(auth)` — login, register, logout.
- `(app)` — authenticated workspace (dashboard, tickets, team, categories, admin/*, profile).

## Data flow

1. Browser submits login or register to a Server Action in `app/actions/auth.ts`.
2. On success the action signs a JWT (`lib/auth/token.ts`) and sets an HTTP-only cookie.
3. On every protected request, `proxy.ts` (middleware) reads the cookie, verifies the JWT and enforces role rules before rendering.
4. Pages call `getSession()` (`lib/auth/session.ts`) which re-validates the token against the database (user must exist and be active) and enriches the session with category IDs and `mustChangePassword`.
5. Mutations use Server Actions that re-check authorization with `lib/auth/permissions.ts` (`ticketVisibilityWhere`, `canViewTicket`, `allowedNextStatuses`).

## Security

- Passwords hashed with bcrypt at 10 rounds (`app/actions/auth.ts`).
- JWT cookie: `httpOnly: true`, `sameSite: "lax"`, `secure` only in production.
- Login throttling: failed attempts write an `AuditLog` row; 5 in 15 minutes lock the email out (`lib/auth/throttle.ts`, pure function tested with Vitest).
- Security response headers set in `next.config.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. No CSP.
- Health check: `GET /api/health` returns `{ status: "ok" }` (200) or `{ status: "error" }` (503) after a trivial DB query (`app/api/health/route.ts`).

## Known limits

- A JWT cannot be revoked until it expires. A deactivated user is blocked because `getSession()` checks `isActive` in the database on every request, but the valid token still exists until expiry.
- Login throttling is per email.
- No Content-Security-Policy header is set.

## AI (planned)

AI is planned as a separate service called from Next.js. Not implemented. Marked as planned. No ticket data is sent to any AI provider.
