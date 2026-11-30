# AWAAZ System Architecture

## Overview

AWAAZ follows a clean separation between presentation (`client/`), API & orchestration (`server/`), and persistence (`prisma/`).

```
┌────────────────────────────────────────────────────────────────────┐
│                       React + TypeScript Client                    │
│  Public Landing │ Citizen Portal │ Admin Command Center            │
│  SpeechProvider: BrowserSpeechProvider / Mock / WisprFlowScaffold  │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ HTTPS / REST (JWT + Zod validated)
┌─────────────────────────────────▼──────────────────────────────────┐
│                     Express + TypeScript Server                    │
│  Routes -> Controllers -> Services -> Providers (AI & Speech)      │
│  Security: Helmet, CORS, Rate Limiter, Bcrypt, RBAC, Multer Checks │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ Prisma ORM
┌─────────────────────────────────▼──────────────────────────────────┐
│             PostgreSQL (Prod) / SQLite (Local Demo)                │
│  User, Department, Complaint, Attachment, Timeline, Note, AuditLog │
└────────────────────────────────────────────────────────────────────┘
```

## Key Architectural Decisions

1. **Provider Abstraction for AI (`server/src/providers/ai/`)**
   - `OpenAICompatibleAIProvider` runs when `AI_API_KEY` is configured.
   - `LocalDemoAIProvider` provides deterministic multilingual classification (EN/HI/MR) when offline or without an API key.
   - Automatic fallback guarantees the app never breaks during a live demo.

2. **Modular Speech Interface (`client/src/services/speech/` & `server/src/providers/speech/`)**
   - `SpeechProvider` standardizes `startRecording`, `stopRecording`, `transcribe`, `getSupportedLanguages`, and `getProviderStatus`.
   - `WISPR_FLOW_API_KEY` and `WISPR_FLOW_API_URL` reside strictly in backend environment variables.

3. **Non-Destructive Duplicate Handling**
   - `duplicateDetectionService.ts` compares category, 30-day recency, Haversine distance (`<= 1.5 km`), locality match, and Jaccard keyword similarity.
   - Similar reports are recorded in `DuplicateCandidate` and shown to citizens to optionally set `linkedParentId` — complaints are never silently merged.

4. **Dual-Schema Prisma Setup**
   - `server/prisma/schema.postgresql.prisma` defines full PostgreSQL native enums and indexes.
   - `server/prisma/schema.prisma` targets SQLite for zero-friction local hackathon startup.
