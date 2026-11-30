# AWAAZ REST API Documentation

Base URL: `http://localhost:4000/api`

## Health & Discovery

- `GET /health` — Returns service health, active AI provider metadata, seeded demo count, and demo disclaimer.
- `GET /speech/providers` — Lists available speech providers (`browser`, `mock`, `wispr` scaffold) and supported languages (`en-IN`, `hi-IN`, `mr-IN`).
- `POST /speech/transcribe` — Transcribes via `mock` demo fallback or returns `501` for unconfigured `wispr` scaffold.

## Authentication (`/api/auth`)

- `POST /auth/register` — Register a `CITIZEN` account (`name`, `email`, `password`, optional `city`, `preferredLang`). Returns `{ user, token }`.
- `POST /auth/login` — Authenticate with `email` and `password`. Sets HttpOnly cookie `awaaz_token` and returns `{ user, token }`.
- `POST /auth/guest` — Create a temporary guest demo citizen session.
- `POST /auth/logout` — Clear session cookie.
- `GET /auth/me` — *(Auth required)* Returns authenticated user profile.

## Citizen Complaints (`/api/complaints` — Auth required)

- `POST /complaints/analyze` — Rate-limited AI analysis endpoint. Accepts `{ transcript, language, city?, locality?, landmark?, affectedPeopleCount? }`. Returns structured JSON (`title`, `category`, `subcategory`, `description`, `department`, `priority`, `priorityReason`, `severity`, `sentiment`, `issueDuration`, `suggestedAction`, `missingInformation`, `confidence`).
- `POST /complaints/duplicates` — Checks for similar complaints within 30 days in the same category and locality/radius.
- `POST /complaints` — Multipart (`payload` JSON + up to 4 `attachments` JPEG/PNG/WEBP <= 5 MB) or JSON creation. Generates unique `AWZ-YYYY-XXXXXX` code and creates initial `SUBMITTED` timeline entry.
- `GET /complaints` — Lists current citizen's complaints and status summary counts.
- `GET /complaints/:id` — Fetches complaint by internal ID or `complaintCode` including attachments, timeline, and public admin notes.
- `PATCH /complaints/:id` — Allows citizen to edit open complaints (`title`, `description`, `address`, `landmark`, `linkedParentId`).
- `GET /complaints/:id/timeline` — Returns chronological timeline events for tracking.

## Administration (`/api/admin` — Auth + `ADMIN` or `DEPARTMENT_OFFICER` role required)

- `GET /admin/dashboard` — Returns KPIs, recurring locality clusters, recent complaints, and recent audit logs.
- `GET /admin/complaints` — Paginated, filterable list (`search`, `category`, `priority`, `status`, `departmentId`, `locality`).
- `PATCH /admin/complaints/:id/assign` — Assigns a `departmentId`, updates timeline, and logs `DEPARTMENT_ASSIGNED` audit event.
- `PATCH /admin/complaints/:id/status` — Updates `status`, records `ComplaintTimeline` entry, optionally saves `resolutionSummary`, and logs `STATUS_UPDATED` audit event.
- `POST /admin/complaints/:id/notes` — Adds an internal or public `AdminNote` and records audit event.
- `GET /admin/analytics` — Returns category distribution, priority distribution, daily trends, department SLA performance, and recurring clusters.
- `GET /admin/departments` — Lists all municipal departments.
