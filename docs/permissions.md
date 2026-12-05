# Permissions

## Roles

| Role       | Permissions                                                                                                                            |
|------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| EMPLOYEE   | Create tickets; view and comment on own tickets; confirm resolution and close an own ticket when RESOLVED.                            |
| TECHNICAL  | View tickets assigned to them; move ASSIGNED → IN_PROGRESS → RESOLVED; comment on assigned tickets.                                  |
| MANAGER    | View all tickets in categories they belong to; assign to technical users in that category; change priority and status (reassign to OPEN, reopen RESOLVED); reopen and close. |
| ADMIN      | Manage users, categories, category members, audit log and system health. Cannot read ticket contents.                               |

Self-registration creates EMPLOYEE only. Other roles are created by an ADMIN.

## Status transitions

| From | To | Allowed by |
|------|----|------------|
| OPEN | ASSIGNED | Manager |
| OPEN | CLOSED | Manager |
| ASSIGNED | IN_PROGRESS | Technical |
| ASSIGNED | OPEN | Manager |
| IN_PROGRESS | RESOLVED | Technical |
| IN_PROGRESS | ASSIGNED | Manager |
| RESOLVED | CLOSED | Employee (own ticket) |
| RESOLVED | OPEN | Manager |
| CLOSED | OPEN | Manager |

Transitions are enforced by `allowedNextStatuses` in `lib/auth/permissions.ts`.

## Categories

- Admin and Manager can create.
- Manager edits only categories they belong to and can add only TECHNICAL users to them.
- Only Admin adds managers.

## Admin detail (what exists)

- `app/(app)/admin/users` — search name/email, role and status filters, pagination, create user card, row actions (change role, activate/deactivate, reset password).
- `app/(app)/categories` — create/edit category, activate/deactivate with confirmation, role-grouped members, eligible-user add/remove.
- `app/(app)/admin/audit` — audit log viewer with action and actor filters, human labels, relative/full timestamps, safe details.
- `app/(app)/admin/system` — DB latency, environment and version, platform settings, roles matrix.
- `app/(app)/profile` — name and password change for the current user.
- `app/(app)/team` — technical staff workload by status.

## Throttling

`lib/auth/throttle.ts` exports `isLockedOut(failedCount)` and `loginFailureWindowStart`. The decision is pure and tested. Failed logins write an `AuditLog` row with `action = "auth.login_failed"`, sorted by email in a 15-minute sliding window.
