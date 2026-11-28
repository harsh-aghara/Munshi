# Munshi Coding Style & Engineering Guidelines

This document defines the coding standards, architectural boundaries, and verification rules for contributors and automated coding agents working in Munshi.

## 1. Core Principles

- **Correctness over fallbacks:** Never mask upstream errors (OCR, STT, LLM, search) with hardcoded dummy or placeholder data. Propagate structured errors (`AppError` on the server, `ApiError` on the client) so the user sees an accurate recovery state.
- **Single Source of Truth:** Domain definitions live in one canonical module (`src/config/doctypes.ts`, `src/config/languages.ts`, `src/config/tones.ts`, `src/contracts/index.ts`). Never duplicate IDs, regexes, or lookup tables across UI and server code.
- **DRY without premature abstraction:** Extract shared helpers when two or more call sites perform the same operation (image resizing, document validation, audio normalization, draft export, session persistence). Keep helpers small, pure, and colocated in `src/lib/` or `src/server/`.
- **Preserve visual stability:** Logic, state, and architectural refactors must not alter rendered layout, spacing, typography, or interactions unless a UI change is explicitly requested.

## 2. TypeScript & Build Discipline

- `strict: true` is enforced across `src/`. Never re-enable `typescript.ignoreBuildErrors` in `next.config.ts`.
- Avoid `any` in production code. Use `unknown` at boundaries and narrow with Zod schemas (`src/contracts/index.ts`) or explicit type guards.
- Error payloads must strictly satisfy `ApiError` (`code` from `ApiErrorCodeSchema`, `message`, `retryable`, `requestId`). Do not invent ad-hoc error codes in components.
- Every change must pass:
  - `npm run typecheck` (`tsc --noEmit`)
  - `npm test`
  - `npm run build`

## 3. Configuration, Contracts & i18n

- All API request/response shapes belong in `src/contracts/index.ts` as Zod schemas with inferred TypeScript types.
- Document type IDs (`docTypes`), language codes (`languages` — e.g. Odia is `or-IN`, not `od-IN`), and tone IDs (`tones`) must match their canonical definitions. UI selectors must reference canonical IDs directly and pass catalog validation tests.
- All user-facing i18n catalogs are TypeScript modules in `src/messages/*.ts` consumed via `t()` in `src/lib/i18n.ts`. Do not add parallel `.json` message files or duplicate translation keys.
- Every `labelKey` and `descriptionKey` referenced in `src/config/` must exist in `src/messages/en.ts`.

## 4. Server & API Route Standards

- Wrap JSON routes with `apiHandler` and multipart routes with `formDataHandler` from `src/server/middleware.ts`. Do not duplicate header parsing, request ID extraction, or constant-time access-code comparison inside route files.
- Streaming NDJSON routes must serialize errors consistently using the shared stream helper (`src/server/stream.ts`), preserving `AppError.code` and `AppError.retryable`.
- Never log user transcripts, document markdown, drafts, custom briefs, email addresses, or audio blobs (`src/server/logger.ts`).
- Keep `src/server/` modules free of React/DOM imports and `src/components/` free of Node built-ins (`node:dns`, `node:zlib`, `crypto`).

## 5. Frontend Architecture & Styling

- **Shared utilities over component duplication:**
  - File validation -> `src/lib/document-validation.ts`
  - Client image downscaling & format conversion -> `src/lib/image.ts`
  - Draft text formatting, slot scanning, download, localized block labels -> `src/lib/document-blocks.ts`
  - Clipboard / TTS playback actions -> `src/lib/draft-actions.ts`
  - Streaming activity orchestration -> `src/lib/draft-stream-activity.ts`
- **Design tokens:** Use semantic `munshi-*` color and typography classes (`bg-munshi-surface`, `border-munshi-border`, `text-munshi-foreground`, `text-munshi-muted`, `bg-munshi-accent`) defined in `src/app/globals.css`. Do not hardcode `bg-white` or `slate-*` utility classes that break dark mode.
- **UI primitives:** Use valid prop variants from `src/components/ui/` (e.g., `Button` variants are `primary | secondary | accent | ghost | destructive | subtle`).
- **Component size & state:** Keep view components focused on presentation and user interaction. Extract sub-panels when a component exceeds ~300 lines, and centralize `localStorage`/`sessionStorage` persistence inside `src/store/useMunshiStore.ts` helpers rather than repeating `storage.setItem` boilerplate in every action.

## 6. Comments, Dead Code & Tests

- Write comments only to explain non-obvious invariants or external API quirks (e.g., why codec parameters are stripped from MIME types before calling Sarvam). Do not leave internal ticket/spec references (`BE-1`, `FE-2`, `PRD Section ...`) or comments that restate the code.
- Remove unused components, props, imports, and feature stubs rather than leaving dead code mounted in `AppShell.tsx`.
- **Testing rules:**
  - Unit tests must import and exercise the actual exported functions—never copy-paste helper implementations into test files.
  - Integration tests must mock external network boundaries (`globalThis.fetch`) deterministically and assert error envelopes, schema contracts, and streaming behavior without depending on live API keys or internet access.

## 7. Git & Commit Hygiene

- Work on a dedicated feature/refactor branch created from `main`.
- Keep commits small, chronological, and focused on a single cohesive change.
- Use concise imperative one-line commit messages (`type(scope): summary`, e.g., `fix(types): enable strict tsc validation in builds`).
- Verify `npm run typecheck` and `npm test` before committing.
