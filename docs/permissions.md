# Permissions (planned design, implemented in Phase 1)

## Roles

| Role       | Permissions                                                                                                                                                                                                 |
|------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| EMPLOYEE   | Create tickets; view and comment on own tickets; close own ticket when RESOLVED.                                                                                                                            |
| TECHNICAL  | View tickets assigned to them; move ASSIGNED -> IN_PROGRESS -> RESOLVED; comment on assigned tickets.                                                                                                      |
| MANAGER    | View all tickets in categories they belong to; assign to technical users in that category; change priority and status; reopen.                                                                            |
| ADMIN      | Manage users, categories, category members, audit log, health. Cannot read ticket contents.                                                                                                               |

Self-registration creates EMPLOYEE only. Other roles are created by an ADMIN.

## Categories

- Admin and Manager can create.
- Manager edits only categories they belong to and can add only TECHNICAL users to them.
- Only Admin adds managers.
