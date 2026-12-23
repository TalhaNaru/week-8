# Authenticated Tasks API

A NestJS REST API for managing tasks, built over the Week 7 PostgreSQL database (`task_manager_orm`). It uses TypeORM for data access, class-validator for request validation, and JWT authentication to protect every write route.

Part of the Coding Pixel Full-Stack Internship Program, Week 8.

## Tech stack

- NestJS 12 (ESM, TypeScript)
- PostgreSQL with TypeORM (`synchronize` is off; the schema is owned by migrations)
- class-validator and class-transformer for DTO validation
- bcrypt for password hashing
- `@nestjs/jwt` and `passport-jwt` for authentication
- `@nestjs/config` for configuration from `.env`
- Vitest and supertest for tests

## Project structure

```
src/
  auth/        register, login, JWT strategy, JwtAuthGuard
  users/       user module and service
  projects/    project module and service
  tasks/       controller, service, DTOs
  common/      exception filter, @CurrentUser decorator
  entities/    TypeORM entities (from Week 7)
  migrations/  database migrations
test/          unit test and end-to-end test
```

Controllers stay thin. Every database call and business rule lives in a service.

## Getting started

### Prerequisites

- Node.js 22.22.3 or newer
- PostgreSQL running locally, with the `task_manager_orm` database from Week 7

### Install

```bash
npm install
```

If npm warns that install scripts are not yet covered by `allowScripts`, approve the native packages once:

```bash
npm install-scripts approve bcrypt
npm install-scripts approve @swc/core
```

### Configure

Copy `.env.example` to `.env` and fill in your own values. Never commit `.env`.

### Run the migrations

```bash
npm run migration:run
```

This applies the schema, including the `password_hash` column on `users`. `synchronize` stays `false`; the API never changes the schema on its own.

### Start the server

```bash
npm run start:dev
```

The API listens on `http://localhost:3000` by default.

## Environment variables

| Variable | Purpose | Example |
|---|---|---|
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | PostgreSQL user | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | `your_password_here` |
| `DB_NAME` | Database name | `task_manager_orm` |
| `JWT_SECRET` | Secret used to sign and verify tokens | a long random string |
| `CORS_ORIGIN` | Allowed browser origin (the Next.js dev server) | `http://localhost:3000` |
| `PORT` | Port the API listens on (optional, defaults to 3000) | `3000` |

Generate a strong `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

If the Next.js dev server also runs on port 3000, set `PORT=3001` for the API and keep `CORS_ORIGIN=http://localhost:3000`.

## Authentication: getting and sending a token

1. Register an account:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","name":"Your Name","password":"a-long-password"}'
```

2. Log in to receive a token:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"a-long-password"}'
```

Response:

```json
{ "accessToken": "<jwt>" }
```

3. Send the token in the `Authorization` header on every guarded route:

```bash
curl -X POST http://localhost:3000/tasks \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Write report","priority":3,"projectId":1}'
```

Token details:

- The payload contains `sub` (user id) and `email`, plus the standard `iat` and `exp`.
- Tokens expire after 1 hour.
- A JWT is signed, not encrypted, so it never contains a password or hash.
- A missing, invalid or expired token on a guarded route returns `401`.

## Endpoints

| Method and path | Guarded | Success | Description |
|---|---|---|---|
| `POST /auth/register` | No | 201 | Create a user. The password is hashed with bcrypt and never returned. `409` if the email is taken. |
| `POST /auth/login` | No | 201 | Returns `{ "accessToken": "<jwt>" }`. `401` for a wrong password or unknown email. |
| `POST /tasks` | Yes | 201 | Create a task. `404` if the project, assignee or a tag does not exist. |
| `GET /tasks` | No | 200 | List tasks. Supports the optional, combinable filters below. |
| `GET /tasks/:id` | No | 200 | One task with its project, assignee and tags loaded. `404` if absent. |
| `PATCH /tasks/:id` | Yes | 200 | Partial update. `404` if absent. |
| `DELETE /tasks/:id` | Yes | 204 | Delete a task. No response body. `404` if absent. |

### Filters for `GET /tasks`

| Query parameter | Type | Example |
|---|---|---|
| `status` | `todo`, `in_progress` or `done` | `?status=todo` |
| `projectId` | integer | `?projectId=1` |
| `assigneeId` | integer | `?assigneeId=2` |

Filters combine in one request, for example `GET /tasks?status=todo&projectId=1&assigneeId=2`.

### Request bodies

`POST /auth/register`

| Field | Rules |
|---|---|
| `email` | required, valid email |
| `password` | required, at least 8 characters |
| `name` | optional, at least 2 characters |

`POST /auth/login`

| Field | Rules |
|---|---|
| `email` | required, valid email |
| `password` | required |

`POST /tasks` (`CreateTaskDto`)

| Field | Rules |
|---|---|
| `title` | required, at least 3 characters |
| `description` | optional string |
| `status` | optional, one of `todo`, `in_progress`, `done`; defaults to `todo` |
| `priority` | required integer from 1 to 5 |
| `projectId` | required integer |
| `assigneeId` | optional integer |
| `tagIds` | optional array of integers |

`PATCH /tasks/:id` accepts any subset of the fields above (`UpdateTaskDto` is derived with `PartialType`).

## Validation

A global `ValidationPipe` is enabled with `whitelist`, `forbidNonWhitelisted` and `transform`.

- An invalid body returns `400` with a message naming each offending field.
- A request containing a field the DTO does not declare is rejected with `400`, not ignored.

## Error format

A global exception filter returns every error in the same shape, whether it is a 400, 401, 404 or 500:

```json
{
  "statusCode": 404,
  "message": "Task 9999 not found",
  "error": "Not Found",
  "timestamp": "2026-12-23T07:15:00.000Z",
  "path": "/tasks/9999"
}
```

Unexpected server errors return a generic message. The real error is written to the server log only.

## CORS

CORS is enabled for the origin set in `CORS_ORIGIN` (the Next.js development origin, `http://localhost:3000` by default). Requests from other origins do not receive CORS headers.

## Security notes

- Passwords are stored only as bcrypt hashes. The `password_hash` column is excluded from normal queries (`select: false`) and is never returned in any response.
- `synchronize` is `false`. Schema changes go through migrations only.
- Secrets live in `.env`, which is not committed.

## Testing

PostgreSQL must be running and `.env` must be configured, because the end-to-end test uses the real database.

```bash
npm test
```

This runs both tests:

- **Unit test:** `TasksService.create` with the repositories and services mocked.
- **End-to-end test:** `POST /auth/login` over HTTP, covering a successful login and a wrong password. It registers a throwaway user and deletes it afterwards.

## Useful scripts

| Script | Purpose |
|---|---|
| `npm run start:dev` | Start the API in watch mode |
| `npm run build` | Compile the project |
| `npm run lint` | Run ESLint |
| `npm run format` | Run Prettier |
| `npm test` | Run the unit and end-to-end tests |
| `npm run migration:generate -- src/migrations/<Name>` | Generate a migration from entity changes |
| `npm run migration:run` | Apply pending migrations |
| `npm run migration:revert` | Undo the last migration |