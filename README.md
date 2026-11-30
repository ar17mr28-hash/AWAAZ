# AWAAZ — AI-Powered Multilingual Civic Grievance Platform

**Tagline:** *Your Voice. Your Rights. Your City.*

AWAAZ is a full-stack hackathon prototype enabling citizens to report everyday civic issues in **English, Hindi, or Marathi** via voice or text. An AI structuring pipeline converts natural language descriptions into actionable complaints with suggested departments, explainable urgency priority, duplicate detection, and a trackable demonstration workflow.

> **Honest Prototype Disclosure:** AWAAZ explicitly distinguishes between:
> 1. **Drafted by AWAAZ** (editable AI-structured grievance draft)
> 2. **Submitted to AWAAZ Demo System** (stored in the AWAAZ database with a unique tracking ID)
> 3. **Official Government Acknowledgment** (*not claimed* — AWAAZ is not connected to any real government portal)

---

## Problem Statement

Many citizens struggle to submit civic complaints because:
- Government portals are difficult to navigate.
- Forms demand formal English drafting and rigid field selection.
- Language creates barriers for regional speakers.
- Citizens do not know which municipal department handles their issue.
- Complaints are hard to track once submitted.

## Solution

AWAAZ guides citizens through a single-page conversational reporting flow:
1. Select reporting language (`English`, `Hindi`, or `Marathi`).
2. Speak via microphone (or type manually / try an example).
3. Add location via explicit browser geolocation permission or manual address.
4. Attach optional photo evidence (JPEG/PNG/WEBP up to 5 MB).
5. Click **Prepare Summary** to extract category, department, duration, urgency reason, and missing location details.
6. Review inline ("Please check the details."), optionally link nearby similar issues, edit any field, and send to the AWAAZ Demo System.
7. Receive a reference ID (`AWZ-YYYY-XXXXXX`) and track updates on a live timeline.

---

## Architecture & Documentation

- **System Architecture:** React + Vite SPA (`client/`) ↔ Express + TypeScript REST API (`server/`) ↔ Prisma ORM (`PostgreSQL` via Docker/production or `SQLite` for zero-config local dev).
- Detailed docs:
  - [Architecture Overview](docs/ARCHITECTURE.md)
  - [REST API Reference](docs/API.md)
  - [AI & Priority Intelligence Design](docs/AI_DESIGN.md)
  - [Hackathon Demo Script](docs/DEMO_SCRIPT.md)

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, React Router, TanStack Query, Recharts
- **Backend:** Node.js, Express, TypeScript, Zod, Helmet, CORS, Express Rate Limit, Multer, JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** Prisma ORM with production PostgreSQL schema (`server/prisma/schema.postgresql.prisma`) and zero-config local SQLite demo schema (`server/prisma/schema.prisma`)
- **Testing:** Vitest & Supertest

---

## Key Features

- **Multilingual Voice & Text Reporting:** Supports `en-IN`, `hi-IN`, and `mr-IN`, preserving the original transcript verbatim alongside the English structured summary.
- **Modular Speech Architecture (`client/src/services/speech/`):**
  - `BrowserSpeechProvider` (Web Speech API where supported)
  - `MockSpeechProvider` (deterministic demo fallback)
  - `WisprFlowProvider` (future integration scaffold with documented TODOs; credentials kept strictly on backend)
- **Provider-Abstracted AI Engine:** Supports any OpenAI-compatible LLM (`AI_API_KEY`) and falls back deterministically to `LocalDemoAIProvider` when no key is set.
- **Priority Intelligence:** Transparent rule-based urgency scoring evaluating safety hazards, essential services, duration, and affected scale — never using emotional tone alone.
- **Smart Duplicate Detection & Issue Clustering:** Warns citizens of similar nearby reports and surfaces recurring locality clusters (e.g., Kothrud Sanitation, Andheri West Water, Baner Streetlights) on the Admin Console.
- **Role-Based Access Control (RBAC):** Separate Citizen (`CITIZEN`), Civic Administrator (`ADMIN`), and Department Officer (`DEPARTMENT_OFFICER`) routes and API guards, with audit logs.

---

## Prerequisites

- **For Docker launch:** Docker Desktop / Docker Engine with `docker compose` v2+
- **For local Node.js development:** Node.js 20+ (tested on v26.13.0) and npm 10+

---

## One-Command Startup (Docker Compose)

```bash
docker compose up --build
```
- **AWAAZ Web App:** `http://localhost:3000`
- **AWAAZ API Health:** `http://localhost:4000/api/health`
- **Database:** PostgreSQL 16 (automatically schema-pushed and idempotently seeded on first boot)

To stop containers cleanly:
```bash
docker compose down
```

---

## Manual Local Installation & Setup

### 1. Install Dependencies
```bash
cd awaaz
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` values into `server/.env` (a local development `server/.env` is pre-configured for SQLite demo startup).

Key variables:
| Variable | Location | Description |
| --- | --- | --- |
| `PORT` | Server | Backend API port (default `4000`) |
| `DATABASE_URL` | Server | `file:./dev.db` for local SQLite demo, or PostgreSQL connection string |
| `JWT_SECRET` | Server | Secret used to sign session tokens |
| `AI_PROVIDER` | Server | `auto` \| `openai` \| `local` |
| `AI_API_KEY` | Server | Optional LLM key (never exposed to frontend) |
| `WISPR_FLOW_API_KEY` | Server | Reserved server-side key for future Wispr Flow integration |
| `WISPR_FLOW_API_URL` | Server | Reserved server-side URL for future Wispr Flow integration |
| `VITE_API_URL` | Client | Backend API base URL (defaults to `/api` via Vite proxy) |
| `VITE_SPEECH_PROVIDER` | Client | `browser` \| `mock` \| `wispr` |

### 3. Database Setup & Seed
For instant local demo startup (SQLite):
```bash
npm run db:setup
```
For production PostgreSQL:
1. Update `DATABASE_URL` in `server/.env` to your PostgreSQL instance.
2. Run:
   ```bash
   cd server
   npx prisma generate --schema prisma/schema.postgresql.prisma
   npx prisma db push --schema prisma/schema.postgresql.prisma
   npm run db:seed
   ```

### 4. Run Frontend & Backend
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

### 5. Run Tests & Production Builds
```bash
npm run lint
npm run build
npm test
```

---

## Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Citizen** | `citizen@awaaz.demo` | `Citizen@123` |
| **Citizen 2** | `priya@awaaz.demo` | `Citizen@123` |
| **Administrator** | `admin@awaaz.demo` | `Admin@123` |
| **Department Officer** | `officer@awaaz.demo` | `Officer@123` |
| **Guest Demo** | One-click *Continue as Guest Citizen* on `/login` | N/A |

---

## Future Wispr Flow Integration

The `SpeechProvider` interface (`startRecording`, `stopRecording`, `transcribe`, `getSupportedLanguages`, `getProviderStatus`) decouples voice capture from grievance submission:
- Client scaffold: `client/src/services/speech/wisprFlowProvider.ts`
- Server relay scaffold: `server/src/providers/speech/wisprFlowBackendAdapter.ts`
- No undocumented endpoints are fabricated. Once an official Wispr Flow developer API is available, complete the 6 documented TODO blocks on the backend and client without touching any UI or database code.

---

## Limitations & Future Roadmap

### Current Limitations
- No live municipal government portal API integration (demonstration workflow only).
- `LocalDemoAIProvider` uses deterministic multilingual rules when `AI_API_KEY` is omitted.
- Browser Web Speech API availability varies by browser (Chromium supports `en-IN`/`hi-IN`/`mr-IN` best; manual text entry is always available).

### Roadmap
- Official municipal API connectors (e.g., state grievance portals) with opt-in citizen consent.
- Live Wispr Flow speech streaming via `WisprFlowBackendAdapter`.
- Additional Indian languages (Tamil, Telugu, Kannada, Bengali, Gujarati).
- SMS / WhatsApp status notifications and geo-heatmap visualization.
