# Munshi — Authentication & Database Plan (Phase 1)

**Goal:** Add user accounts and PostgreSQL persistence so every user has private, cross-device document/draft history, and no user can access another user's drafts or AI endpoints without signing in.

**Out of Scope for Phase 1 (Deferred to Later Phases):**
- Per-user LLM/STT/Vision/Search usage limits & quota enforcement
- Multi-version history timeline, branching, and version restore UI (schema leaves `case_versions` ready, but Phase 1 only saves/updates the active draft per case)

---

## Architecture Decision Summary

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| **Database** | **PostgreSQL** (Neon / Supabase / Render Postgres) | Relational isolation + `JSONB` for `CaseState` / `Draft` / `Prefs` |
| **ORM & Migrations** | **Drizzle ORM** (`drizzle-orm` + `drizzle-kit`) | Type-safe SQL, clean Next.js 16 Node compatibility |
| **Authentication** | **Better Auth** (HTTP-only cookie sessions) | Runs via `/api/auth/[...all]`, stores sessions in Postgres |
| **Sign-in Method (v1)** | **Google OAuth** (+ optional **Email 6-digit OTP** once sender domain/Resend is ready) | Zero password friction; prevents unverified throwaway accounts |
| **Rate Limiting** | Keep existing Upstash Redis (`src/server/rate-limit.ts`) | Continues handling burst RPM protection |

---

## Database Schema (Phase 1)

All application tables are scoped by `user_id` with `ON DELETE CASCADE`:

### 1. Auth Core Tables (managed by Better Auth)
- `users`: `id`, `email` (unique), `name`, `image`, `email_verified`, `created_at`, `updated_at`
- `sessions`: `id`, `user_id` (FK → `users.id`), `token` (unique), `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`
- `accounts`: `id`, `user_id` (FK → `users.id`), `provider_id`, `account_id`, `access_token`, `refresh_token`, `expires_at`
- `verifications`: `id`, `identifier`, `value`, `expires_at` *(used if Email OTP is enabled)*

### 2. Munshi App Tables
- **`user_profiles`** *(replaces `munshi_profile_v4.0.0` & `munshi_prefs_v4.0.0` in `localStorage`)*
  - `user_id` (PK, FK → `users.id` ON DELETE CASCADE)
  - `full_name`, `phone`, `address`, `designation`, `organization`
  - `prefs_json` (`JSONB` storing `Prefs`: `uiLang`, `dictationLang`, `letterLang`, `tone`, `lastDocType`)
  - `updated_at`

- **`cases`** *(replaces `munshi_saved_documents_v4` in `localStorage`)*
  - `id` (UUID PK — matches `Draft.caseId` / `CaseState.caseId`)
  - `user_id` (FK → `users.id` ON DELETE CASCADE, NOT NULL)
  - `title` (`TEXT`, derived from subject/title/heading block)
  - `doc_type`, `layout`, `lang` (`TEXT`)
  - `word_count` (`INTEGER`)
  - `is_pinned` (`BOOLEAN`, default `false`)
  - `active_version_id` (`UUID`, nullable — points to current version)
  - `case_state_json` (`JSONB`, nullable — `CaseState`: segments, evidence, docs OCR markdown, facts, contacts)
  - `created_at`, `updated_at` (`TIMESTAMPTZ`)
  - Index: `(user_id, is_pinned DESC, updated_at DESC)`

- **`case_versions`** *(holds the draft snapshot now; ready for full version history later)*
  - `id` (UUID PK)
  - `case_id` (FK → `cases.id` ON DELETE CASCADE, NOT NULL)
  - `user_id` (FK → `users.id` ON DELETE CASCADE, NOT NULL)
  - `version_number` (`INTEGER`, default `1`)
  - `parent_version_id` (`UUID`, nullable self-FK)
  - `trigger` (`TEXT`, default `'initial'`)
  - `command_text` (`TEXT`, nullable)
  - `draft_json` (`JSONB`, NOT NULL — full `Draft` object)
  - `created_at` (`TIMESTAMPTZ`)
  - Unique constraint: `(case_id, version_number)`

> **Phase 1 Behavior:** Each case keeps 1 active `case_versions` row (`version_number = 1`) updated on save, while `cases.active_version_id` points to it. When version history is added later, saves simply append `version_number = 2, 3, ...` with no schema migration required.

---

## Deliverables Breakdown

### Deliverable 1: Database & Drizzle Setup
- **Tasks:**
  1. Provision a PostgreSQL instance (Neon, Supabase, or Render Postgres) and obtain `DATABASE_URL`.
  2. Install `drizzle-orm`, `pg` (or `@neondatabase/serverless`), and `drizzle-kit`.
  3. Create `src/db/index.ts` (DB client singleton) and `src/db/schema.ts` (auth + `user_profiles` + `cases` + `case_versions`).
  4. Add `drizzle.config.ts` and npm scripts (`db:generate`, `db:migrate`, `db:push`) in `package.json`.
  5. Update `.env.example` and `render.yaml` with `DATABASE_URL`.
- **Acceptance Criteria:**
  - Migrations apply cleanly against Postgres and tables/indexes exist.

### Deliverable 2: Authentication Backend & Session Middleware
- **Tasks:**
  1. Install `better-auth`.
  2. Configure `src/lib/auth.ts` with Postgres/Drizzle adapter, HTTP-only cookie sessions, and **Google OAuth** (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) — plus optional Email OTP plugin (`RESEND_API_KEY`) if ready.
  3. Add Next.js catch-all route `src/app/api/auth/[...all]/route.ts`.
  4. Update `src/server/middleware.ts`:
     - Extend `ApiContext` with `userId: string` (and `userEmail?: string`).
     - In `apiHandler` and `formDataHandler`, verify the Better Auth session from `req.headers` and throw `AppError('ACCESS_DENIED', ...)` (`401`/`403`) if unauthenticated (keeping `/api/health` and `/api/auth/*` public).
     - Remove or deprecate `REQUIRE_ACCESS_CODE` / `x-access-code` gating for normal routes.
  5. Update `.env.example` and `render.yaml` with `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
- **Acceptance Criteria:**
  - Unauthenticated requests to `/api/understand`, `/api/draft`, `/api/command`, `/api/stt`, `/api/tts`, `/api/vision`, `/api/translate`, `/api/recipient`, and `/api/cases/*` return `ACCESS_DENIED`.
  - Signing in with Google sets an HTTP-only session cookie and unlocks all protected routes.

### Deliverable 3: User-Scoped Cases & Profile APIs
- **Tasks:**
  1. Add Zod request/response contracts in `src/contracts/index.ts` for saving/updating cases and profiles.
  2. Build server repository helpers in `src/server/db/cases.ts` and `src/server/db/profile.ts` where **every query filters by `userId = ctx.userId`**.
  3. Create API routes:
     - `GET /api/cases` — list authenticated user's cases (metadata only, sorted by pinned + `updatedAt`).
     - `POST /api/cases` — create or upsert a case + its active `draft_json` / `case_state_json`.
     - `GET /api/cases/[caseId]` — fetch full `Draft` + `CaseState` (404 if not found or owned by another user).
     - `PATCH /api/cases/[caseId]` — toggle pin, rename title, or update active draft/case state.
     - `DELETE /api/cases/[caseId]` — delete user's case.
     - `POST /api/cases/import` — bulk-import existing `localStorage` (`munshi_saved_documents_v4`) drafts on first login.
     - `GET / PATCH /api/me/profile` — read/update `user_profiles` (`UserProfile` + `Prefs`).
- **Acceptance Criteria:**
  - User A cannot read, update, or delete User B's `caseId` (verified by integration tests).
  - Listing `/api/cases` returns only the signed-in user's documents.

### Deliverable 4: Frontend Auth UI & Cloud Sync Integration
- **Tasks:**
  1. Add Better Auth client (`src/lib/auth-client.ts`) and expose `user` / `authStatus` (`loading` | `authenticated` | `unauthenticated`) in `src/store/useMunshiStore.ts`.
  2. Build a calm, stationery-styled **Sign-In Modal** (replacing the disabled `src/components/AccessCodeModal.tsx`) with **"Continue with Google"** (and Email OTP input if enabled).
  3. Trigger the Sign-In Modal cleanly when an unauthenticated user:
     - Clicks to process/generate a draft (or gets `401`/`403` `ACCESS_DENIED` in `src/lib/api-client.ts`), or
     - Opens **Documents / History**, **Settings/Profile**, or clicks **Sign In** in `TopBar.tsx` / `Sidebar.tsx`.
  4. Update `src/components/shell/TopBar.tsx`, `src/components/shell/Sidebar.tsx`, and `src/components/profile/UserProfileModal.tsx` to display the signed-in user's name/avatar and a **Sign Out** button (clearing sensitive in-memory/session state on sign-out).
  5. Update `src/lib/api-client.ts`, `src/lib/documents-storage.ts`, `src/store/useMunshiStore.ts`, and `src/components/documents/DocumentsScreen.tsx`:
     - Remove `X-Access-Code` header reliance; ensure `credentials: 'include'` is sent on API fetches.
     - Load/save documents, profile, and preferences via `/api/cases` and `/api/me/profile` when signed in.
     - On first sign-in, if `munshi_saved_documents_v4` has local drafts in `localStorage`, offer a one-click **"Import local drafts to your account"** banner/prompt and clear or mark them migrated afterward.
- **Acceptance Criteria:**
  - Signing in on Browser A, creating/editing a draft, and signing in on Browser B shows the exact same drafts and profile.
  - Signing out clears the active workspace so the next user on the same device cannot see the previous user's documents.

### Deliverable 5: Tests & Deployment Verification
- **Tasks:**
  1. Update `tests/api-integration.test.ts`:
     - Update tests that assumed open access / `x-access-code` to test authenticated vs unauthenticated sessions.
     - Add cross-user isolation tests (User A cannot `GET`/`PATCH`/`DELETE` User B's case).
  2. Run `npm test` and `npm run build` to verify TypeScript, Next.js build, and all test suites pass.
  3. Configure environment variables in Render (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) and verify Google OAuth callback URL in production.

---

## Suggested Execution Order

1. **Deliverable 1** (Postgres + Drizzle schema + migration)
2. **Deliverable 2** (Better Auth + `middleware.ts` session protection)
3. **Deliverable 3** (`/api/cases` + `/api/me/profile` user-scoped endpoints)
4. **Deliverable 4** (Sign-In modal + TopBar/Sidebar account UI + Store/Documents sync + localStorage import)
5. **Deliverable 5** (Cross-user isolation tests + build + Render deploy config)
