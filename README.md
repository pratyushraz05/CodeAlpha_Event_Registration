# CodeAlpha — Task 2: Event Registration System

Backend internship project: an event registration system built with **Express.js (Node.js)** and **SQLite** (via Node's built-in `node:sqlite` module).

## Features
- **Models:** `events` and `registrations` tables in SQLite (registrations linked to users via email and to events via FK)
- **APIs:**
  - `GET /api/events` — view event list (with registration counts)
  - `GET /api/events/:id` — event details
  - `POST /api/events` — create event (organizer-authenticated via API key header)
  - `POST /api/registrations` — submit registration form (capacity enforced)
  - `GET /api/registrations?email=...` — users view their own registrations
  - `DELETE /api/registrations/:id` — users cancel their registrations
- **Frontend:** event listing, registration form, manage/cancel own registrations, organizer event creation

## Tech
- Node.js + Express
- SQLite (`node:sqlite`, zero-config)
- Lightweight organizer API-key auth (header `x-organizer-key`, default `codealpha-organizer-secret` — replace with real auth/JWT in production)

## Run
```bash
npm install
npm start
```
Open http://localhost:3000 (set `PORT` env var to change). The DB auto-seeds 3 sample events on first run.
