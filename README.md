# Role-Based Project & Task Management System

Laravel REST API for organizations to manage projects, assign tasks, track work logs, audit activity, and send deadline notifications.

## Features

- Sanctum token authentication with login, logout, and password reset endpoints.
- RBAC for Admin, Project Manager, and Employee.
- Normalized MySQL schema for users, roles, projects, tasks, task assignments, work logs, replies, notifications, and audit logs.
- Project, task, work-log, dashboard, report, search/filter, and audit APIs.
- Deadline reminder and overdue alert jobs, scheduled every 15 minutes.
- Request validation, policies, pagination, audit logging, and scoped queries.
- Docker Compose setup with PHP, MySQL, queue worker, scheduler, and Mailpit.
- PHPUnit feature tests covering RBAC boundaries.

## Quick Start

### Backend

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec app composer install
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate --seed
docker compose exec app php artisan test
```

API base URL: `http://localhost:8000/api`

### Frontend

```bash
npm install
npm run build
```

For local frontend development:

```bash
npm run dev
```

Use `npm run dev` while working on UI changes so Vite hot-reloads the frontend automatically. `npm run build` is only required for production or preview builds.

Seeded users:

- `admin@example.com` / `password`
- `manager@example.com` / `password`
- `employee@example.com` / `password`

## Main Endpoints

- `POST /api/login`
- `POST /api/logout`
- `POST /api/password/forgot`
- `POST /api/password/reset`
- `GET /api/dashboard`
- `apiResource /api/users`
- `apiResource /api/projects`
- `POST /api/projects/{project}/archive`
- `apiResource /api/tasks`
- `PATCH /api/tasks/{task}/status`
- `GET /api/tasks/{task}/timeline`
- `GET|POST /api/tasks/{task}/work-logs`
- `POST /api/work-logs/{workLog}/replies`
- `GET /api/reports/projects`
- `GET /api/reports/employees`
- `GET /api/audit-logs`

## Scheduler

The scheduler runs `deadlines:scan` every 15 minutes. It dispatches:

- employee reminders at 48h, 24h, 12h, and 1h before deadline
- employee and manager overdue alerts after deadline
- manager upcoming-task alerts for assigned projects

In production, run:

```bash
php artisan schedule:run
php artisan queue:work
```

## Security Notes

- All protected endpoints use Sanctum auth.
- Authorization is enforced with policies and role middleware.
- Request classes validate input and constrain assignable users by role.
- Users are never hard-deleted by ordinary flows; accounts are deactivated.
- Audit logs capture important mutations and auth events.
- Attachments are validated by type and size and stored outside the public path by default.
