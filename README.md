# 🎫 IntelliDesk — Helpdesk Management System

**Live Demo:** [https://intellidesk-xi.vercel.app](https://intellidesk-xi.vercel.app)
*(Note: The database is hosted on Neon. The live site includes demo data for testing purposes.)*

[![Next.js](https://img.shields.io/badge/Next.js-16.2.11-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.4-blue?style=flat&logo=react)](https://reactjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22.0-2D3748?style=flat&logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=flat&logo=postgresql)](https://www.postgresql.org/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat&logo=tailwindcss)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)

A production-ready help desk for internal IT, HR, Facilities and other requests — built with Next.js 16 (App Router), React 19, TypeScript, Tailwind 4 and Prisma 5 over PostgreSQL.

## 🎯 What IntelliDesk is

IntelliDesk is a role-based ticketing system for internal requests. Employees submit requests; managers triage and assign them; technical staff work and resolve them. Every ticket follows a controlled status lifecycle and every change is recorded in an audit log. Authentication uses a JWT stored in an HTTP-only cookie and is verified against the database on every request.

## ✨ Features (what exists)

### 🔐 Authentication & authorization
- Login and self-registration pages (register creates Employees only).
- HTTP-only JWT cookie set after login; revoked by clearing the cookie on logout (POST to `/auth/logout`).
- Middleware verifies the token and the user still exists and is active in the database before rendering protected routes.
- Role and category-scoped ticket visibility through `lib/auth/permissions.ts` (`ticketVisibilityWhere`, `canViewTicket`, `allowedNextStatuses`).

### 👔 Manager
- View all tickets across the categories they belong to.
- Assign tickets to technical staff within the same category.
- Change ticket priority and status (reassign back to OPEN, reopen RESOLVED).
- Dashboard: total tickets in their categories, unassigned, in progress, resolved in range, volume trend, status/priority/category breakdowns, team workload.

### 🔧 Technical
- View tickets assigned to them and act on allowed next statuses (ASSIGNED → IN_PROGRESS → RESOLVED).
- Category-filtered assignee list when a manager assigns.
- Dashboard: assigned, in progress, resolved in range, highest-priority queue, priority distribution.

### 👤 Employee
- Create tickets (OPEN).
- View own submitted tickets.
- Confirm resolution and close a ticket when RESOLVED.
- Dashboard: open and resolved counts, needs-attention list, recent tickets.

### 🧑‍💼 Admin
- Manage users (search, filter, create, role/status changes).
- Manage categories (create, activate/deactivate, add/remove members).
- Audit log viewer and system status page.
- Dashboard: total users, active users, active categories, tickets across all categories, users by role, recent audit activity. Admin does not read ticket contents.

### 📝 Audit
- Administrative changes and support actions (assign, status changes, comments) are recorded in `AuditLog` with an actor, action, entity and entityId.

### ⚡ Quality & deploy hardening
- Login throttling: failed attempts write an `AuditLog` row; 5 failures in 15 minutes lock the email out. Pure decision in `lib/auth/throttle.ts` and tested.
- Security response headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` for camera, microphone and geolocation. No CSP.
- `/api/health` returns `{ status: "ok" }` / `{ status: "error" }` after a trivial DB query.

## 📁 Screenshots

| Page | Description |
|------|-------------|
| `/dashboard` | Role-specific dashboard (Employee, Technical, Manager, Admin) with metrics, charts, and context-aware lists. |
| `/tickets` | Ticket list with live search, filters, status/priority badges, and pagination. |
| `/tickets/[id]` | Ticket detail with activity timeline and threaded comments. |
| `/admin/users` | User management — search, filter, create, and role/status changes. |
| `/categories` | Category and member management. |
| `/admin/audit` | Audit log of administrative and support actions. |

## 🏗️ Architecture

- **Next.js 16 App Router** with route groups `(marketing)`, `(auth)` and `(app)`.
- **Server Components** for data fetching; **Server Actions** for mutations (`app/actions/*`).
- **Prisma 5** over PostgreSQL for the database layer.
- **JWT in an HTTP-only cookie** (`lib/auth/token.ts`), verified in `lib/auth/session.ts` and re-checked against the database (user must exist and be active).
- **Category-based permissions**: ticket visibility and allowed status transitions are scoped by role and, for managers, by category membership (`lib/auth/permissions.ts`).
- Middleware (`proxy.ts`) protects `/dashboard`, `/tickets`, `/team`, `/categories`, `/admin`, `/profile` and enforces role rules before rendering.
- `global-error.tsx` is the root fallback; `app/(app)/error.tsx` and per-segment `loading.tsx` files cover the authenticated workspace.

## 🔐 Permissions

| Action | Manager | Technical | Employee | Admin |
|--------|----------:|----------:|----------:|------:|
| View all tickets (in your categories) | ✅ | ❌ | ❌ | ❌ (no ticket contents) |
| View assigned tickets | ✅ | ✅ | ❌ | ❌ |
| View own tickets | ✅ | ✅ | ✅ | ❌ |
| Create ticket | ✅ | ❌ | ✅ | ❌ |
| Assign ticket (in the same category) | ✅ | ❌ | ❌ | ❌ |
| Change priority | ✅ | ❌ | ❌ | ❌ |
| Change status (allowed next statuses) | ✅ | ✅ (assigned tickets) | ❌ | ❌ |
| Reopen / reassign | ✅ | ❌ | ❌ | ❌ |
| Confirm resolution & close (when RESOLVED) | ✅ | ❌ | ✅ (own ticket) | ❌ |
| Add comments | ✅ | ✅ (assigned) | ✅ (own) | ❌ |
| Manage users | ✅ (MANAGER role) | ❌ | ❌ | ✅ |
| Manage categories | ✅ (your categories) | ❌ | ❌ | ✅ |
| View audit log | ✅ | ✅ (own actions) | ❌ | ✅ |

Status transitions that exist:

- OPEN → ASSIGNED (Manager), OPEN → CLOSED (Manager)
- ASSIGNED → IN_PROGRESS (Technical), ASSIGNED → OPEN (Manager)
- IN_PROGRESS → RESOLVED (Technical), IN_PROGRESS → ASSIGNED (Manager)
- RESOLVED → CLOSED (Employee), RESOLVED → OPEN (Manager)
- CLOSED → OPEN (Manager)

Self-registration creates Employees only. Other roles are created by an Admin.

## 🔒 Security notes

**What exists**

- Passwords hashed with bcrypt (10 rounds).
- JWT stored in an `httpOnly`, `sameSite: "lax"` cookie; `secure` is only set in production.
- Token is verified in middleware (`proxy.ts`) and again in `getSession()`; a deactivated user cannot sign in.
- Middleware returns a real 404 (rewrite to `/_not-found`) for a role that is not allowed on a route, and a 307 to `/auth/login` when there is no token on a protected route.
- Input validated with Zod on both client and server.
- Database access goes through Prisma (SQL injection mitigated).

**Known limits (honest, current state)**

- JWT cannot be revoked until it expires. A deactivated user is blocked because `getSession()` checks `isActive` in the database on every request, but a valid token still exists until it expires.
- Login throttling is per email (5 failed attempts in 15 minutes), stored in `AuditLog`.
- No Content-Security-Policy header is set.
- No rate limiting beyond the login email throttle.

## 🚀 Local setup

### Prerequisites

- **Node.js** 18 or higher
- **PostgreSQL** 15 and **pgAdmin** (recommended for viewing data) — or any PostgreSQL client. No Docker setup is provided.

### Step-by-step

1. Clone and install

```bash
git clone <repo-url>
cd helpdesk-management-system
npm install
```

2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`. The defaults use a local PostgreSQL database `helpdesk` on `localhost:5432` with user `postgres` and password `password`. `DIRECT_URL` is the same as `DATABASE_URL` locally; in production use the non-pooled connection string for Prisma migrations and CLI.

3. Create the database and migrate

```bash
npx prisma migrate dev --name init
```

If you prefer a push-only setup (no migration history):

```bash
npx prisma db push
```

4. Create the admin account

```bash
npm run admin:create
```

This prompts for the admin email and password (or uses `ADMIN_EMAIL`/`ADMIN_PASSWORD` from `.env`) and writes a hashed password.

5. Seed demo data (optional)

```bash
npm run db:seed
```

This adds demo users (manager1/manager2, tech1–3, emp1–3, all with password `password123`) and sample categories. manager1 is on all categories; manager2 on HR and Other; technical users on IT and Facilities.

6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Default credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@company.com | set by `npm run admin:create` |
| Manager | manager1@company.com | password123 |
| Manager | manager2@company.com | password123 |
| Technical | tech1@company.com | password123 |
| Technical | tech2@company.com | password123 |
| Technical | tech3@company.com | password123 |
| Employee | emp1@company.com | password123 |
| Employee | emp2@company.com | password123 |
| Employee | emp3@company.com | password123 |

## 📜 Scripts

| Script | Purpose |
|--------|--------|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Start the production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (no emit) |
| `npm test` | Vitest |
| `npm run db:push` | Push schema to the database |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:seed` | Seed demo data (`tsx prisma/seed.ts`) |
| `npm run db:studio` | Open Prisma Studio |
| `npm run admin:create` | Create the admin account (`tsx prisma/create-admin.ts`) |

`postinstall` runs `prisma generate` automatically.

## 🧪 Testing

```bash
npm test
```

Runs Vitest. Current suites:

- `lib/auth/permissions.test.ts` — permission and visibility functions.
- `lib/auth/throttle.test.ts` — login lockout logic (`isLockedOut`, window).

## 🌐 Deployment overview

1. Set production environment variables (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ALLOW_SELF_REGISTRATION`).
2. Run `npx prisma migrate deploy` (or `prisma db push`) against the production database.
3. Create the admin with `npm run admin:create` (or provision via your deployment).
4. Build and start: `npm run build && npm run start`.
5. Point a reverse proxy / platform to the Node server (health check at `/api/health`).

## 🔮 Roadmap (planned)

- Phase 7: AI triage — classification/suggestions via a separate AI service. **Planned, not built.**
- Phase 8: Similar tickets.
- Phase 9: Knowledge-base assistant.
- Phase 10: Summaries, insights, real-time.

No AI feature is active yet and no ticket data is sent to any AI provider.

## 🙏 Acknowledgments

This project was developed for an internship challenge.

## 📞 Contact

- **Email**: tsegayassefa27@gmail.com
- **GitHub**: TsegayIS122123
- **LinkedIn**: Tsegay Assefa

---

**Built by Tsegay Assefa.**
