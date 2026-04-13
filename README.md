## KIT GLOBAL Backend (NestJS + MongoDB)

Documented in code and configurable via `.env`:

- `JWT_ACCESS_TTL=15m` - short-lived access token
- `JWT_REFRESH_TTL=30d` - long-lived refresh token
- `EMAIL_VERIFY_TOKEN_TTL=24h` - verify email token lifetime
- `RESET_PASSWORD_TOKEN_TTL=24h` - reset password token lifetime

## Environment Configuration

The project reads environment variables only from the root `.env` file.

- You must create `.env` manually based on `.env.example`.
- `.env.example` is only a template and is not loaded directly by the app.

## Quick Start (Docker)

1. Create .env file:

2. Run services:

```bash
docker compose up --build
```

3. Open API docs:

- Swagger: `http://localhost:3000/api/docs`
- Health: `http://localhost:3000/api/health`

## Running Tests (Jest)

1. Install dependencies:

```bash
npm install
```

2. Run unit tests:

```bash
npm test
```

3. Run e2e tests:

```bash
npm run test:e2e
```

4. Generate coverage report:

```bash
npm run test:cov
```


## Email and Verification Flow

1. User registers.
2. System sends email verification link (24h TTL).
3. Until verification, login is denied (strict mode).
4. After verification, login returns access + refresh tokens.

## Password Reset Flow

1. `POST /auth/reset-password/request`
2. User receives email with reset link.
3. `POST /auth/reset-password/confirm`
4. Password is updated and active refresh session is invalidated.

## Admin Bootstrap

- App ensures bootstrap admin exists using `ADMIN_EMAIL` from `.env`.
- Bootstrap admin email is marked as verified and role is set to `admin`.
- First access flow is standard reset password via `POST /auth/reset-password/request`.
- Analytics endpoint is protected by admin role guard.

## Error Localization (RU/EN/UK)

The API supports localized messages by `Accept-Language` header:

- `en`
- `ru`
- `uk`

Response includes stable error `key` so client can map translations reliably.

## Migrations

Custom migration runner executes on app startup (`RUN_MIGRATIONS=true`).

- Tracks applied migrations in `migrations` collection.
- Applies only missing migration scripts.
- Initial migration creates collections/indexes

## Deployment Instructions

This section describes a production-style deployment checklist without platform-specific scripts.

### 1) Prepare Environment

- Ensure all required environment variables are configured in `.env`.
- Keep secrets private and never commit real credentials.
- Required groups:
  - App: `PORT`, `FRONTEND_URL`, `RUN_MIGRATIONS`, `ADMIN_EMAIL`
  - Database: `MONGO_URI`
  - JWT: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_VERIFY_SECRET`, `JWT_RESET_SECRET`
  - Token TTL: `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL`, `EMAIL_VERIFY_TOKEN_TTL`, `RESET_PASSWORD_TOKEN_TTL`
  - Mail: `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`

### 2) Start Application

- Build and run the application using your target environment process.
- Ensure the API is reachable on the configured `PORT`.

### 3) Verify Startup Behavior

- Migration runner should execute on startup when `RUN_MIGRATIONS=true`.
- Confirm migration state is tracked in `migrations` collection.
- Confirm bootstrap admin exists for `ADMIN_EMAIL` with role `admin`.

### 4) First Admin Access

- Use standard password reset flow for bootstrap admin:
  1. `POST /api/auth/reset-password/request`
  2. `POST /api/auth/reset-password/confirm`
  3. `POST /api/auth/login`

### 5) Post-Deploy Validation

- Check health endpoint.
- Open Swagger and validate protected/public endpoints.
- Run smoke tests:
  - auth register/login/refresh/logout
  - project/task/comment CRUD + restore
  - task filters (search/geo/date/tag)
  - admin-only analytics endpoint (`GET /api/tasks/analytics`)

### 6) Security and Operations Notes

- Rotate JWT secrets periodically.
- Restrict access to `.env` and infrastructure credentials.
- Keep SMTP credentials in secure secret storage.
- Monitor logs for auth failures, mail errors, and migration issues.
- Backup MongoDB regularly and verify restore procedure.

## Development Notes

- Email is normalized to lower-case during register/login.
- Refresh token stored as hash in DB.
- Login failure message is intentionally generic for security.
- `test/` folder intentionally left as baseline placeholder.
