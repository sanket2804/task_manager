# Architecture Changes Implemented

Date: 2026-06-04

Source report: `C:\Users\Sanket.Shinde\Downloads\architecture_report.md`

## Summary

Implemented the architecture and scalability changes from the report across app wiring, services, validators, sessions, logging, health checks, static assets, and model indexes.

## Changes By Area

### 1. Three-Layer Separation

- Added `services/taskService.js`.
- Added `services/authService.js`.
- Updated `controllers/taskController.js` to delegate task persistence and queries to `taskService`.
- Updated `controllers/authController.js` to delegate registration, login verification, reset-token creation, reset-token lookup, and password reset to `authService`.
- Controllers now mostly act as HTTP adapters: validate input, call services, flash messages, render, and redirect.

### 2. `createdBy` Ownership

- Updated `models/task.js` so `createdBy` is now:

```js
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
required: true,
index: true
```

- Updated task controller logic to use `req.session.user._id` instead of `req.session.user.email`.
- Updated all-task listing to populate and display the creator email.
- Added `scripts/migrateTaskOwners.js` for converting old email-string task owners to `User` ObjectId references.
- Added npm script:

```bash
npm run migrate:task-owners
```

### 3. Database Connection Configuration

- Updated `models/db.js` with Mongoose connection tuning:
  - `maxPoolSize`
  - `serverSelectionTimeoutMS`
  - `socketTimeoutMS`
  - `family: 4`
- Added structured connection event logging with `utils/logger.js`.

### 4. Mongo Session Store

- Added `connect-mongo`.
- Added `config/session.js`.
- Replaced the default in-memory session store with Mongo-backed sessions.
- Session TTL now matches the cookie lifetime.

### 5. Auth Session State

- Removed use of `req.session.isLoggedIn` as auth state.
- `middleware/isAuth.js` now checks `req.session.user`.
- `app.js` now derives:

```js
res.locals.isLoggedIn = !!req.session.user;
```

### 6. Middleware Order

- Reordered `app.js` middleware setup:
  - dotenv and DB initialization first
  - security headers
  - HTTP request logging
  - cookie parsing
  - body parsing with `10kb` limit
  - static assets with cache headers
  - health endpoint
  - session
  - flash
  - CSRF
  - locals
  - app routes
  - error handlers

### 7. Health Check

- Added unauthenticated `GET /health`.
- It reports:
  - app status
  - MongoDB connection state
  - process uptime

### 8. Static Assets

- Kept the existing Bootstrap 3 template class usage.
- Restored `views/includes/header.ejs` to load Bootstrap 3.4.1 from the original MaxCDN URL.
- Removed Bootstrap 5 local asset code and compatibility styles.
- Added static asset cache headers in `app.js` for local project assets.

### 9. Logging

- Added `pino-http`.
- Added request logging in `app.js`.
- Replaced app-level `console.error` with structured pino logging.
- Replaced registration email `console.log` / `console.error` with `logger.info` / `logger.error`.
- Updated `server.js` startup logging to use pino.

### 10. Structured Error Context

- Added task operation context in `controllers/taskController.js`.
- Forwarded task errors now include:
  - operation name
  - user id
  - task id
- Global error handler logs route, method, user id, and attached error context.

### 11. Folder Structure

Added:

- `config/session.js`
- `config/csrf.js`
- `config/mailer.js`
- `services/authService.js`
- `services/taskService.js`
- `validators/authValidators.js`
- `validators/taskValidators.js`
- `scripts/migrateTaskOwners.js`
- `server.js`
- `tests/unit/.gitkeep`
- `tests/integration/.gitkeep`
- `.env.example`

### 12. App / Server Split

- `app.js` now exports the Express app.
- `server.js` now starts the HTTP server.
- Updated `package.json`:
  - `main` is now `server.js`
  - `npm start` runs `node server.js`
  - `npm run dev` runs `nodemon server.js`

### 13. Model Indexes

- Added compound task index:

```js
taskSchema.index({ createdBy: 1, createdAt: -1 });
```

- Updated user email field with:
  - `unique`
  - `lowercase`
  - `trim`

- Added sparse reset-token index:

```js
userSchema.index({ resetToken: 1 }, { sparse: true });
```

## Operational Notes

- Existing task documents created before the `createdBy` ObjectId change still need migration:

```bash
npm run migrate:task-owners
```

- Back up the MongoDB database before running the migration.
- `npm install pino-http` was run, so `package.json` and `package-lock.json` were updated.
- `npm audit` reports one moderate vulnerability in the dependency tree. Review it separately before production deployment.
