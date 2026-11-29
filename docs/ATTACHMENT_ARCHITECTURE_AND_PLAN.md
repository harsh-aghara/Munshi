# Munshi — Multi-Attachment Architecture, Security & Intelligence Plan

**Goal:** Enable Munshi to accept multiple staged attachments across the entire drafting lifecycle without triggering OCR prematurely, protect the server and LLM context from zip bombs and oversized PDFs, adhere strictly to Munshi's editorial stationery design system, and make the Understanding & Drafting engines intelligent enough to infer context from attachments + speech + sender profile with minimal clarifying questions.

**Scope Note:** This is a design and implementation plan only. No application source files are modified by this document.

---

## 1. Current State Audit (Gaps Identified in Repo)

| Area | Current Behavior in Codebase | Gap / Risk |
| :--- | :--- | :--- |
| **Home Composer (`src/components/home/WritingInput.tsx`)** | `attachedDoc` is single `CaseDoc \| null`; `<input type="file">` lacks `multiple`; `handleFileChange` / `handleDrop` immediately call `processFile()` -> `MunshiApiClient.uploadDocument()` + `pollVisionStatus()`. | Only 1 attachment supported; OCR runs *before* user finishes speaking/typing or clicks Start (`ArrowRight`), wasting Vision quota if user swaps/removes files. |
| **Document Validation & Limits (`src/lib/document-validation.ts`, `src/app/api/vision/route.ts`)** | Client enforces `15 MB` (`MAX_DOCUMENT_SIZE_BYTES`), server checks `20 MB` (`file.size > 20 * 1024 * 1024`). `checkDailyLimit(ctx.ip, 'vision', 1)` charges flat `1` per upload. | Client/server limit mismatch; no file count cap; no combined batch size cap; no PDF page count pre-check before calling Sarvam Doc AI (`pageCount > 10` only checked *after* Sarvam completes in `src/server/sarvam/vision.ts:308-311`). |
| **ZIP & Binary Parsing (`src/lib/document-validation.ts`, `src/server/sarvam/vision.ts`)** | `document-validation.ts` rejects `.zip` by extension/MIME only (does not inspect magic bytes); `validateFileMagic()` checks `%PDF`/PNG/JPEG (omits WebP `RIFF....WEBP`); `parseZipInMem()` (used solely to unpack Sarvam Doc AI's own upstream output archive) calls `zlib.inflateRawSync(compData)` with no `maxOutputLength` or entry cap. | A user can rename a `.zip` bomb to `.pdf`/`.jpg` and slip past client extension validation; WebP fails magic-byte check if client canvas conversion is skipped; upstream Sarvam ZIP unpack has no decompression cap. |
| **Context & Prompt Pipeline (`src/server/text-budget.ts`, `src/server/prompts/understand.ts`, `src/server/prompts/draft.ts`, `src/server/draft.ts`)** | `MAX_OCR_MARKDOWN_CHARS = 20_000` per doc; `buildUnderstandUserPrompt()` divides remaining tokens equally and blind-truncates via `truncatePreserveEnds()` (65% head / 35% tail); `buildDraftPrompt()` receives `facts` without attachment content/filenames; `draft.ts` joins all `docs.map(d => d.markdown)` into `sourceText`. | Multiple dense attachments either lose critical middle-page details during naive truncation, miss `enclosures` context in drafting, or bloat `sourceText` / `sessionStorage`. |
| **User Context & Intelligence (`src/server/understand.ts`)** | `UnderstandRequestSchema` does not accept `userProfile` (`UserProfile`), and `WritingInput.tsx` discards Vision `contacts`. | Munshi asks users for details already present in their `UserProfile` or across attachments, and cannot auto-populate `enclosures` from attached filenames. |
| **Post-Home Attachment Management (`PreDraftConsultation.tsx`, `CaseEvidenceDrawer.tsx`, `DocumentUpload.tsx`)** | `DocumentUpload.tsx` auto-starts OCR on file select; `CaseEvidenceDrawer.tsx` supports adding docs (for authenticated cases) but has no **Remove** document action; `PreDraftConsultation.tsx` has no inline attach/remove control. | Users cannot cleanly add or remove attachments across every stage of drafting. |
| **Error Styling (`src/components/home/WritingInput.tsx`, `src/app/globals.css`)** | `WritingInput.tsx:531` uses `bg-munshi-danger-soft/70`, which is not defined in `@theme` / `:root` / `.dark` in `src/app/globals.css`. | Validation error banner background silently falls back to transparent. |

---

## 2. Recommended Architecture: Attachment Context & Intelligence

### 2.1 Do We Need RAG Right Now?

**Short answer: No — not Vector RAG for v1. Use a Two-Tier "Extract–Digest–Assemble" Context Pipeline behind a pluggable `DocumentContextBuilder` interface, and keep Hybrid Vector RAG as a clean, zero-rewrite future add-on.**

#### Why Vector RAG is the wrong default for Munshi v1
1. **Workload profile:** Munshi cases are bounded citizen/civic bundles — typically **1 to 5 documents totaling 1 to 20 pages** (utility bills, UPI/bank screenshots, fee receipts, discharge summaries, prior notices). Sanitized OCR text for 90%+ of cases is **1,000–8,000 tokens**, which fits cleanly inside the active context window (`sarvam-105b-conversations` = `32,000` tokens; `sarvam-105b` = `128,000` tokens in `src/server/text-budget.ts`).
2. **Verbatim grounding & exact identifiers:** Munshi's core promise (`PRODUCT.md`, `src/server/grounding.ts`, `src/server/extract.ts`) requires exact numbers, consumer IDs, dates, IFSCs, UTRs, and verbatim `evidenceSnippet` substrings. Top-$k$ cosine vector retrieval frequently misses headers/footers, splits key-value pairs across chunk boundaries, and breaks cross-document correlation (e.g., matching Invoice # in Doc 1 with Transaction ID in Doc 2).
3. **Cross-lingual mismatch:** Citizens routinely speak/type in Gujarati, Hindi, or Marathi while attaching English bills/notices. Standard dense embeddings lose precision across code-mixed regional queries and alphanumeric reference numbers.
4. **Operational simplicity:** Munshi deploys on Node.js + PostgreSQL + Drizzle + Upstash Redis + Sarvam APIs (`render.yaml`, `plan: free`). Introducing an embedding pipeline, vector extension (`pgvector`), and chunk-index lifecycle right now adds latency and failure surface with negative quality return for small bundles.

#### When Vector RAG *would* become valuable (Future Add-On Scenarios)
- **Cross-Case Personal Document Vault:** Letting a returning user reference *"my rent agreement from 6 months ago"* or search across 50+ past cases/uploads.
- **High-Page Institutional Bundles:** Future pro tiers handling 50–200 page court annexures, tender documents, or multi-year bank statements.

### 2.2 Best-Fit Architecture: Budgeted Context Assembly + Pluggable `ContextBuilder`

```text
  [Staged Files (1..5)] ──(User clicks Next/Start)──▶ [Pre-Flight Limits + Vision OCR]
                                                                │
                                                                ▼
                                                 [Sanitize + Extract Contacts]
                                                                │
                                                                ▼
                                           ┌────────────────────────────────────────┐
                                           │   DocumentContextBuilder (Interface)   │
                                           ├────────────────────────────────────────┤
                                           │ v1: BudgetedDocumentContextProvider    │
                                           │  • Fits budget? ─▶ Full <document> XML │
                                           │  • Exceeds budget? ─▶ In-memory split  │
                                           │    + lexical/ID scoring + head/tail    │
                                           ├────────────────────────────────────────┤
                                           │ Future Add-On: HybridRagProvider       │
                                           │  • pgvector + tsvector + exact doc/page│
                                           │    provenance citations (Gemini-style) │
                                           └────────────────────────────────────────┘
                                                                │
                                                                ▼
                         [Understand Engine] ◀── Speech/Brief + SenderProfile + Web Grounding
                                 │
                 (Facts, Inferred DocType, RecipientHint, Smart MissingFacts, Attachment Names)
                                 │
                                 ▼
                         [Drafting & Command Engines]
                 (Drafts grounded prose + auto-populated Enclosures)
```

#### Why this stays simple now and integrates RAG + Exact Citations cleanly later
In v1, **no persisted chunk schema or Gemini-style per-fact/per-page provenance citation engine is required**. Vision OCR produces standard `CaseDoc` objects (`{ id, name, pages, markdown }`), and both `/api/understand` and `/api/draft` request context through one small server boundary (`src/server/context/builder.ts`):

```ts
export interface DocumentContextBuilder {
  buildContext(input: {
    queryText: string;
    docs: Doc[];
    tokenBudget: number;
  }): Promise<{ formattedContext: string; includedChars: number }>;
}
```

- **Today (`BudgetedDocumentContextProvider`):**
  - If `sum(doc.tokens) <= tokenBudget`: formats **all attached documents intact** inside `<document index="1" name="..." pages="...">` envelopes, giving 100% recall.
  - If `sum(doc.tokens) > tokenBudget` (e.g., 5 dense 10-page PDFs): splits markdown in-memory on paragraph/heading boundaries, keeps first/last blocks plus top excerpts scored by lexical match against `queryText` and numeric/ID density, so key figures in middle pages survive without blowing the 32K context window.
- **Future Add-On (Hybrid RAG + Exact Document/Page Citations):**
  - When needed later, add `case_doc_chunks` (with `docId`, `page`, `embedding vector`, `tsvector`) in `src/db/schema.ts`, plug a `HybridRagProvider` behind `DocumentContextBuilder`, and upgrade `Evidence` / `EditableBlock` to show exact per-document, per-page source citations—with **zero breaking changes** to `WritingInput`, `PreDraftConsultation`, `CaseEvidenceDrawer`, or `/api/vision`.

---

## 3. Deferred Processing & Multi-Attachment Lifecycle

### 3.1 Core Behavioral Rule: Stage Locally First, Process Only on Explicit Action

Users frequently select the wrong photo, attach 2 bills then decide to replace 1, or attach files before speaking/typing. **No network upload or Sarvam Vision OCR call may execute when a file is selected or dropped in the Home Studio composer.**

#### Client-Side Attachment State Machine
```text
[File Picked / Dropped]
        │
        ▼
 (Instant Local Pre-Flight)
  • Count <= MAX_ATTACHMENTS (5)
  • Size <= 15 MB, Batch <= 30 MB
  • Magic bytes valid (PDF/PNG/JPG/WebP)
  • PDF pages <= 10, Batch pages <= 20
  • Not duplicate fingerprint
        │
   ┌────┴────┐
   ▼         ▼
[Reject]  [staged] ──(User removes ×)──▶ [Removed — 0 API calls spent]
             │
   (User speaks/types & presses ArrowRight / Ctrl+Enter)
             │
             ▼
       [preparing] (client image downscale if >2048px / WebP->JPEG)
             │
             ▼
       [uploading] ─▶ POST /api/vision
             │
             ▼
       [processing] ─▶ Poll GET /api/vision/status (backoff, AbortController)
             │
        ┌────┴────┐
        ▼         ▼
    [failed]   [ready] (Cached CaseDoc keyed by file fingerprint)
```

### 3.2 OCR Fingerprint Caching & Partial-Failure Recovery
- Compute a lightweight deterministic `fingerprint` per staged file on attach (`${file.name}:${file.size}:${file.lastModified}` plus first-4KB hash if available via `crypto.subtle.digest`, fallback to metadata tuple).
- Keep an in-memory cache (`Map<string, CaseDoc>`) in the staging hook/store for the active composer session:
  - **Scenario 1 (Add/Remove before Next):** 0 OCR calls wasted.
  - **Scenario 2 (User presses Next → 2 of 3 succeed, 1 fails):** The 2 succeeded files transition to `ready` with their cached `CaseDoc`; processing pauses and returns cleanly to the composer highlighting only the failed file with **Retry** or **Remove (`×`)** while keeping prompt text and succeeded docs intact. Pressing `ArrowRight` again only uploads the remaining unprocessed file.
  - **Scenario 3 (User goes Back from Pre-Draft Consultation or edits prompt):** Cached `ready` attachments stay attached and are **not re-OCR'd** unless removed or replaced.

### 3.3 Behavior Across All 3 Attachment Entry Points
1. **Home Studio (`src/components/home/WritingInput.tsx`):**
   - Multi-select file input (`multiple`) + multi-file drag-and-drop onto the composer card.
   - All attachments stay in `staged` until the user clicks `ArrowRight` (or `Ctrl+Enter`).
   - Auth check (`authStatus === 'unauthenticated'`): allow staging files seamlessly even if session hasn't been checked or user hasn't signed in yet, and trigger `SignInModal` cleanly on `ArrowRight` *without* clearing staged files or typed text.
2. **Pre-Draft Consultation (`src/components/document/PreDraftConsultation.tsx`):**
   - Display a compact **Attached Documents** strip showing already-extracted docs (with `×` to detach if irrelevant) plus an **Add supporting document** trigger (e.g., when a follow-up question asks for an invoice/ID).
   - Newly added files stage locally and only run OCR + `/api/understand` when the user clicks **"Include Details & Draft"**.
3. **Active Editor (`src/components/document/CaseEvidenceDrawer.tsx` & `src/components/capture/DocumentUpload.tsx`):**
   - Update `DocumentUpload.tsx` so picked/dropped files stage first (enforcing the shared 5-file / 20-page case cap across existing `caseState.docs.length + staged.length`) and process on an explicit **"Analyze & Attach (N)"** button instead of firing immediately on file pick.
   - Add a **Remove document** button on each card in `CaseEvidenceDrawer.tsx`: removes the `doc` from `caseState.docs`, cleans up orphaned `evidence` entries and `doc`-only facts (preserving speech/user-confirmed facts), and surfaces a non-blocking banner *"Evidence updated — Refresh draft"* to re-run `/api/draft` (`mode: 'rewrite'` or targeted `enclosures` update) if desired.

---

## 4. Security, Limits & Anti-Blast Protections

All limits live in **one canonical shared module** (`src/lib/document-validation.ts`) imported by both client components and server routes (`CODING_STYLE.md` Section 1).

### 4.1 Primary Zip-Bomb Defense: Block User ZIP & Archive Attachments Completely

Users are **never allowed to pass `.zip` (or any archive format) as an attachment**—neither directly nor disguised under a `.pdf`/image extension:

1. **Strict Client Allowlist & Extension/MIME Block:**
   - File pickers (`accept=".pdf,.png,.jpg,.jpeg,.webp"`) and `validateDocumentFile()` reject `.zip`, `.rar`, `.7z`, `.tar`, `.gz`, `.bz2`, and `application/zip` / `application/x-zip-compressed` / `application/x-rar-compressed` with a clear message: *"Archive files (.zip) are not supported as attachments. Please select individual PDF, PNG, JPG, or WebP files."*
2. **Client & Server Archive Magic-Byte Rejection (Anti-Spoofing):**
   - Inspect the file's leading binary magic bytes **before** staging on the client (`file.slice(0, 16).arrayBuffer()`) and **before** processing on `POST /api/vision` (`validateFileMagic()`):
     - Explicitly reject ZIP signatures (`50 4B 03 04`, `50 4B 05 06`, `50 4B 07 08` — including `.docx`/`.xlsx`/`.jar`/renamed `.zip` disguised as `bill.pdf` or `photo.jpg`), GZIP (`1F 8B`), RAR (`52 61 72 21`), and 7z (`37 7A BC AF 27 1C`).
     - Accept **only** verified binary signatures: PDF (`%PDF-`), PNG (`89 50 4E 47`), JPEG (`FF D8 FF`), and WebP (`RIFF....WEBP`).
3. **Never Unpack User-Uploaded Archives:**
   - Neither client nor server ever runs `unzip` / `inflate` on user-supplied files. (`parseZipInMem()` in `src/server/sarvam/vision.ts` is strictly internal to unpacking Sarvam Doc AI's own upstream output from `dlRes.url`, never user input.)

### 4.2 Canonical Hard Caps

| Limit Constant | Proposed Value | Where Enforced | Purpose |
| :--- | :--- | :--- | :--- |
| `MAX_ATTACHMENTS_PER_CASE` | `5` files | Client staging + `/api/understand` Zod schema | Bounds UI density, Vision latency, and prompt complexity |
| `MAX_DOCUMENT_SIZE_BYTES` | `15 * 1024 * 1024` (15 MB) | Client pre-flight + `POST /api/vision` | Fixes current 15 MB vs 20 MB mismatch |
| `MAX_TOTAL_BATCH_BYTES` | `30 * 1024 * 1024` (30 MB) | Client staging | Prevents browser memory pressure & upload timeouts |
| `MAX_PDF_PAGES_PER_DOC` | `10` pages | Client pre-flight + `POST /api/vision` (pre-Sarvam) + post-OCR safety check | Rejects 1,000-page PDFs in <50ms before uploading or billing Sarvam |
| `MAX_TOTAL_PAGES_PER_CASE` | `20` pages | Client staging + `/api/understand` | Prevents 5 × 10 = 50 dense pages from timing out or blowing context |
| `MAX_VISION_DOWNLOAD_BYTES` | `25 * 1024 * 1024` (25 MB) | `src/server/sarvam/vision.ts` stream reader | Bounds upstream Sarvam Doc AI download size |
| `MAX_ZIP_ENTRIES` | `64` entries | `parseZipInMem()` (upstream Sarvam ZIP only) | Secondary defense on upstream Sarvam OCR archive |
| `MAX_ZIP_ENTRY_UNCOMPRESSED_BYTES` | `1 * 1024 * 1024` (1 MB) | `zlib.inflateRawSync(..., { maxOutputLength })` | Hard native Node.js zlib ceiling per upstream `.md` entry |
| `MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES` | `4 * 1024 * 1024` (4 MB) | `parseZipInMem()` cumulative counter | Secondary cap on total upstream OCR markdown unpacked |
| `MAX_ZIP_COMPRESSION_RATIO` | `100` (100:1) | `parseZipInMem()` pre/post ratio guard | Rejects anomalous upstream compressed payloads |
| `MAX_OCR_MARKDOWN_CHARS` (per doc) | `15_000` chars | `sanitizeOcrMarkdown()` | Tight per-doc sanitized storage bound |
| `MAX_CASE_DOCS_CONTEXT_TOKENS` | Dynamic (~45% of remaining window, e.g. ~11,000 tokens on `32K` model) | `DocumentContextBuilder` + `text-budget.ts` | Guarantees zero LLM context overflow across 1–5 docs |

### 4.3 Pre-Flight PDF Page & Magic-Byte Guards (Zero-Upload Bomb Stop)

1. **Client-Side Pre-Flight (`src/lib/pdf-inspect.ts` — pure JS, browser-safe):**
   - Peek first 16 bytes via `file.slice(0, 16).arrayBuffer()` to verify real magic bytes (`%PDF-`, PNG `89 50 4E 47`, JPEG `FF D8 FF`, WebP `RIFF....WEBP`) and immediately reject ZIP/archive headers (`PK..`, GZIP, RAR, 7z) even if renamed to `.pdf` or `.jpg`.
   - For PDFs, count pages **locally in-browser before staging** using a lightweight pure-TS parser (e.g., `pdf-lib` with `ignoreEncryption: true`, or a streaming `/Count` / `/Type\s*/Page\b` object inspector fallback for malformed PDFs — capping parser inspection memory/object traversal so malformed PDFs fail fast).
   - If `pageCount > 10` (or encrypted PDF requiring a password, or `totalPages + pageCount > 20`), reject **at attach time** with an explicit, friendly message:
     - *"‘statement.pdf’ has 84 pages. Please attach PDFs up to 10 pages (20 pages total across attachments)."*

2. **Server-Side Pre-Flight (`POST /api/vision` + `src/server/sarvam/vision.ts`):**
   - Never trust client validation alone.
   - Unify `MAX_DOCUMENT_SIZE_BYTES` (`15 MB`).
   - Upgrade `validateFileMagic()` to reject ZIP/archive headers explicitly, allow WebP (`RIFF` at `0..3` and `WEBP` at `8..11`), and accept only real PDF/PNG/JPEG/WebP binaries.
   - Run server-side `inspectPdfLimits(uint8)` **before** calling `startVisionJob()` / `sarvamFetch('/doc-ai/v1/job/parse')`:
     - Rejects `pageCount > 10`, encrypted PDFs, or corrupted cross-reference structures with `400 FILE_UNSUPPORTED` in <20ms.
   - **Quota integrity:** Charge `checkDailyLimit(ctx.userId, 'vision', estimatedPages)` using authenticated `ctx.userId` (instead of `ctx.ip`) and actual page count (`1` for images, `estimatedPages` for PDFs), preventing one user from burning another user's quota on shared NAT/cyber-café IPs and preventing 10-page PDFs from counting as 1 page.

### 4.4 Secondary Defense: Bounded Upstream Sarvam ZIP Unpacking (`parseZipInMem()`)

Because Sarvam's `/doc-ai/v1/job/{id}/download-url` returns parsed `.md` output in an upstream ZIP archive (unrelated to user attachments), keep `parseZipInMem()` strictly hardened as defense-in-depth:
1. **Bounded download stream:** Read `fileRes.body` via `ReadableStream` reader tracking byte count; abort immediately if download exceeds `MAX_VISION_DOWNLOAD_BYTES`.
2. **Header sanity before inflation:** Validate `totalEntries <= MAX_ZIP_ENTRIES`, `cdOffset < bytes.length`, `compSize <= bytes.length`, and no overlapping/negative offsets.
3. **Allowlist filter prior to decompression:** Skip any ZIP entry whose normalized basename does not end in `.md` (ignoring embedded images, HTML, JSON, or traversal paths containing `..` or `\0`).
4. **Native zlib `maxOutputLength` + ratio check:**
   - Check `uncompressedSizeHeader` and compression ratio (`uncompressedSize / Math.max(1, compSize) > MAX_ZIP_COMPRESSION_RATIO`).
   - Call `zlib.inflateRawSync(compData, { maxOutputLength: MAX_ZIP_ENTRY_UNCOMPRESSED_BYTES })` so zlib itself aborts immediately if actual decompressed output tries to exceed 1 MB.
   - Accumulate `totalInflatedBytes` across all entries and abort if `> MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES`.

### 4.5 Browser Storage & Database Protection
- Never store raw `File` objects, `ObjectURL`s, or base64 image thumbnails in `sessionStorage` (`munshi_session_v4.0.0`) or `localStorage` (`munshi_saved_documents_v4`).
- Keep `CaseDoc` lean (`{ id, name, pages, markdown }` with `markdown` capped at `MAX_OCR_MARKDOWN_CHARS`); `persistSession()` in `src/store/useMunshiStore.ts` already catches `QuotaExceededError` via `writeStorageItem()` and can strip oversized `markdown` gracefully if local storage nears browser limits.

---

## 5. UI / UX Design Plan (Consistent with `DESIGN.md` & `CODING_STYLE.md`)

All UI updates follow `DESIGN.md` tokens (`munshi-bg`, `munshi-surface`, `munshi-surface-subtle`, `munshi-border`, `munshi-foreground`, `munshi-muted`, `munshi-accent`, `munshi-accent-soft`, `munshi-success`, `munshi-danger`) and **never** use `<Sparkles>`, hardcoded `bg-white` / `slate-*`, or chat-bubble clutter.

### 5.1 Home Composer (`WritingInput.tsx` + New `AttachmentTray.tsx`)

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [Speak Language]          ⇄          [Document Language]                   │
└────────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────────┐
│  Attachments (2/5 · 4/20 pages)                              [Clear all]   │
│  ┌────────────────────────────────┐ ┌────────────────────────────────────┐ │
│  │ [📄] electricity_bill.pdf  [×] │ │ [🖼] upi_receipt_oct.jpg       [×] │ │
│  │      420 KB · 3 pp · Queued    │ │      185 KB · Ready to read        │ │
│  └────────────────────────────────┘ └────────────────────────────────────┘ │
│ ────────────────────────────────────────────────────────────────────────── │
│  My electricity bill jumped from ₹2,100 to ₹14,280 even though I paid...   │
│                                                                            │
│  [📎 (2/5)]                                [ Auto-detect ▾ ]  [🎤]  [ ➔ ] │
└────────────────────────────────────────────────────────────────────────────┘
```

#### Interaction & Visual States
1. **Staged Attachment Cards (`AttachmentTray` inside the composer card):**
   - Positioned inside the existing `rounded-2xl border border-munshi-border bg-munshi-surface shadow-paper` card above the textarea (`mx-3 sm:mx-4 mt-3`).
   - Responsive grid: `grid-cols-1 sm:grid-cols-2 gap-2` (compact enough for 5 items without pushing the textarea off-screen on mobile; wraps cleanly).
   - Each card (`rounded-xl border border-munshi-border bg-munshi-surface-subtle/80 px-2.5 py-2`):
     - **Thumbnail / Icon:** Images render a crisp `36×36` `rounded-lg object-cover` local `ObjectURL` preview (revoked strictly on remove/unmount); PDFs render `FileText` inside `bg-munshi-accent-soft text-munshi-accent`.
     - **Metadata line:** File size (`420 KB`) + PDF page badge (`3 pp` when known) + calm status pill:
       - `Queued` (neutral `text-munshi-muted`) — before pressing `ArrowRight`
       - `Reading...` / `Uploading...` (`text-munshi-accent-strong` + tiny `Loader2`) — active after pressing `ArrowRight`
       - `Extracted` (`text-munshi-success-strong` + `CheckCircle2`) — OCR cached
       - `Failed` (`text-munshi-danger` + inline Retry button) — preserves other cached files
     - **Remove (`×`) button:** `min-w-[28px] min-h-[28px]` accessible button (`aria-label="Remove <filename>"`), disabled only while that specific file is mid-upload/OCR (or cancels its `AbortController`!).
   - **Header bar** (shown when `attachments.length > 0`):
     - Left: `Attachments (2/5 · 4/20 pages)` using `text-[11px] font-medium text-munshi-muted`.
     - Right: subtle `Clear all` text button (when `> 1` staged and not busy).
2. **Paperclip & Drag-Drop Polish:**
   - `<input multiple accept=".pdf,.png,.jpg,.jpeg,.webp" ... />`
   - When `attachments.length >= 5`, paperclip shows disabled state with tooltip *"Maximum 5 files attached"* and drag-drop overlay shows *"Attachment limit reached (5/5)"* in muted editorial styling.
   - Dropping a partial batch (e.g. 3 files when 3 are already attached): attach the first 2 up to cap `5`, and show a clean inline dismissible notice (*"Added 2 files. Maximum 5 files allowed per draft — skipped 1 file."*).
   - Fix `WritingInput.tsx:531`: replace undefined `bg-munshi-danger-soft/70` with `bg-munshi-danger/10` (or add `--color-munshi-danger-soft` cleanly in `src/app/globals.css` for both `:root` and `.dark`).
3. **Inline Submission Progress (After Pressing `ArrowRight` / `Ctrl+Enter`):**
   - Replaces the current generic 4-dot spinner view with truthful, calm progress matching `DESIGN.md` Section 6.3:
     - Shows a `2px` top accent rail on the composer card + per-file status (`Reading attachment 1 of 3: electricity_bill.pdf...` → `Synthesizing context & facts...`), plus an explicit **Cancel (`Esc`)** button powered by `AbortController`.
     - Cancelling aborts in-flight Vision/Understand requests and returns cleanly to the composer with prompt text and any already-completed OCR results preserved.

### 5.2 Shared Component Refactoring (`CODING_STYLE.md` Hygiene)
- `src/components/home/WritingInput.tsx` is currently `779` lines (`CODING_STYLE.md` recommends splitting components > ~300 lines).
- Extract:
  - `src/hooks/useAttachmentStaging.ts` — manages `StagedAttachment[]`, fingerprint caching, pre-flight validation, `ObjectURL` cleanup, bounded concurrent Vision OCR (`processStagedAttachments`), and abort/retry.
  - `src/components/capture/AttachmentTray.tsx` — renders the staged attachment cards, cap counter, error/retry actions, and preview thumbnails cleanly using `munshi-*` tokens.
  - Reuse both in `WritingInput.tsx`, `PreDraftConsultation.tsx`, and `DocumentUpload.tsx` (`CaseEvidenceDrawer.tsx`).

---

## 6. Intelligent Attachment Integration (Inferring Context & Reducing Questions)

To make Munshi genuinely intelligent—so citizens can drop 1–5 documents, speak 1 short sentence (or nothing at all), and get an accurate, grounded document without being interrogated—we make focused, low-complexity upgrades across contracts, understanding, drafting, and commands (**explicitly deferring Gemini-style per-fact/per-page citation provenance to future work**):

### 6.1 Minimal Contract Updates (`src/contracts/index.ts`)

Keep `DocSchema` completely unchanged (`{ id, name, pages, markdown }`) for full backward compatibility with Postgres `case_state_json` and existing tests. Extend only `UnderstandRequestSchema`:
- Enforce attachment cap at API boundary: `docs: z.array(DocSchema).max(5)`.
- Add optional `senderProfile?: Partial<UserProfileContract>` (safe identity hints from `useMunshiStore().userProfile`) and `draftingForSelf?: boolean` (default `true`).

### 6.2 Contact Merging & Attachment-Aware Web Search (`src/server/understand.ts`)

1. **Preserve Document Contacts:**
   - Currently `vision.ts` extracts contacts per job, **but `WritingInput.tsx:274` discards `status.contacts`**. Re-run `extractContactsFromText(doc.markdown, doc.id)` inside `processUnderstand()` across all `sanitizedDocs` (plus preserve any contacts passed from Vision) so email addresses and portals on bills/notices flow directly into `CaseState.contacts`.
2. **Smart Web Grounding Trigger (`src/server/understand.ts:77`):**
   - Currently `planWebSearch()` ONLY reads `userInputText` (`speech + customBrief`) — ignoring organization names inside attachments when the prompt is terse (e.g., *"dispute this"* + MSEDCL bill).
   - When `userInputText` is brief or lacks an explicit entity, include a short header/title excerpt from the attachments so `planWebSearch()` resolves the official recipient office and verified contact automatically.

### 6.3 Context-Aware & Minimum-Friction Understanding (`src/server/prompts/understand.ts`)

Upgrade `buildUnderstandSystemPrompt()` and `buildUnderstandUserPrompt()` with explicit cross-source synthesis rules:

1. **Multi-Document Synthesis:**
   - Instruct the LLM to treat all `<document>` entries together as one shared context (e.g., *correlating an electricity bill with a UPI payment receipt, or a college notice with a medical certificate*) and extract key facts (`extractedFacts`) across all attached files without needing per-page citation tagging.
2. **Sender Profile Fallback (Stop Asking Known Identity Questions):**
   - Supply `<sender_profile>` (when `draftingForSelf !== false`) inside `buildUnderstandUserPrompt()` marked as *Default Sender Identity (use unless the user specifies they are writing on someone else's behalf)*.
   - Rule: **Never generate a `missingFact` for `applicantName`, `complainantName`, `senderAddress`, `email`, or `phone` if it already exists in `senderProfile`, `speech`, OR any attachment.**
3. **Intent Inference When Prompt Is Terse or Empty:**
   - When `customBrief` is short (e.g., *"reply to this"*, *"complain"*) or empty (user attached documents and clicked Start directly):
     - Infer `detectedDocTypeId` from the attachment bundle (e.g., utility bill -> `billing_dispute`, show-cause notice -> `formal_application` / `grievance`, fee/bonafide context -> `certificate_request`).
     - Infer `recipientHint` from the letterhead/issuer/authority inside the documents.
4. **Sharp, Minimal `missingFacts` Gating:**
   - Before emitting any question, verify the detail is absent from **all** of: user speech/brief, all attachments, `senderProfile`, and web grounding.
   - Never ask for optional polish details. Ask **only** genuine intent/action gaps (e.g., if user attached a bill with zero text/speech: 1 clear consolidated question in `inputLang` asking what issue they want raised and what resolution they seek). If speech + documents cover the issue and outcome, return `missingFacts: []` and stream directly to the draft.

### 6.4 Attachment-Aware Drafting & Editing (`src/server/prompts/draft.ts`, `src/server/draft.ts`, `src/server/command.ts`)

1. **Pass Attachment List & Budgeted Context via `DocumentContextBuilder` to `buildDraftPrompt()`:**
   - Currently `buildDraftPrompt()` receives `caseState.facts` and `segments`, leaving out attachment filenames and nuanced document text not captured as flat key-value `facts`.
   - Include:
     - **ATTACHED DOCUMENTS LIST:** `- electricity_bill.pdf (2 pages)` / `- upi_receipt.jpg (1 page)` so the Drafting Engine automatically writes a real, accurate **`enclosures` block** instead of generic placeholders.
     - **RELEVANT ATTACHMENT CONTEXT:** Budgeted text from `DocumentContextBuilder` so supporting clauses, dates, and line items are reflected naturally in the draft prose.
2. **Profile-Safe Grounding Verification (`src/server/draft.ts`):**
   - Include `senderProfile` values in `sourceText` / `userFactValues` during `verifyBlockGrounding()` so sender details populated from `UserProfile` are never flagged `'unverified'` under `strict` grounding.
   - Keep existing `evidenceIds` / `verifyBlockGrounding()` mechanics unchanged; exact document/page source citation linking stays out of scope for now.
3. **Command Router Awareness (`src/server/command.ts`):**
   - Pass the attached filenames (`docs.map(d => d.name)`) in `routeCommand()` context so follow-up commands like *"also mention the payment receipt in enclosures"* route cleanly.

---

## 7. File-by-File Change Matrix

| Layer | Target File(s) | Planned Changes |
| :--- | :--- | :--- |
| **Canonical Limits & Validation** | `src/lib/document-validation.ts` *(update)*<br>`src/lib/pdf-inspect.ts` *(new)* | Export canonical caps (`MAX_ATTACHMENTS_PER_CASE = 5`, `MAX_DOCUMENT_SIZE_BYTES = 15MB`, `MAX_TOTAL_BATCH_BYTES = 30MB`, `MAX_PDF_PAGES_PER_DOC = 10`, `MAX_TOTAL_PAGES_PER_CASE = 20`). Explicitly reject `.zip` / archive uploads by extension, MIME, and magic bytes (`PK..`, GZIP, RAR, 7z) even when renamed; add `validateBatchAddition()`, valid-header checks (incl. WebP), and pure-TS `inspectPdfLimits()` page counter + encryption check. |
| **Contracts** | `src/contracts/index.ts` *(update)* | Keep `DocSchema` unchanged; add `senderProfile`, `draftingForSelf`, and `.max(5)` on `docs` in `UnderstandRequestSchema`. |
| **Server Security & Vision** | `src/app/api/vision/route.ts` *(update)*<br>`src/server/sarvam/vision.ts` *(update)* | Unify 15 MB cap; reject user ZIP/archive magic bytes explicitly in `validateFileMagic` (allowing only PDF, PNG, JPEG, WebP) + run server-side `inspectPdfLimits` *before* starting Sarvam job; bill `checkDailyLimit(ctx.userId, 'vision', pageCount)`; keep bounded safety caps on `parseZipInMem` for upstream Sarvam output archives (`maxOutputLength`, entry cap, ratio cap, `.md`-only inflation). |
| **Budgeted Context Builder** | `src/server/context/builder.ts` *(new)*<br>`src/server/text-budget.ts` *(update)* | Implement `DocumentContextBuilder` (`BudgetedDocumentContextProvider`): returns full `<document>` XML when under token budget, or in-memory lexical/ID-scored excerpts + head/tail fallback when dense PDFs exceed budget. |
| **Understanding, Drafting & Commands** | `src/server/understand.ts` *(update)*<br>`src/server/prompts/understand.ts` *(update)*<br>`src/server/draft.ts` *(update)*<br>`src/server/prompts/draft.ts` *(update)*<br>`src/server/command.ts` *(update)* | Merge document `contacts` reliably; trigger web grounding from attachment header hints when prompt is brief; pass `senderProfile` + multi-doc synthesis rules + sharp `missingFacts` suppression; pass attachment list + budgeted context via `DocumentContextBuilder` to `buildDraftPrompt`; include attachment filenames in `routeCommand`. |
| **Client Staging Hook & UI** | `src/hooks/useAttachmentStaging.ts` *(new)*<br>`src/components/capture/AttachmentTray.tsx` *(new)*<br>`src/components/home/WritingInput.tsx` *(update)*<br>`src/components/document/PreDraftConsultation.tsx` *(update)*<br>`src/components/capture/DocumentUpload.tsx` *(update)*<br>`src/components/document/CaseEvidenceDrawer.tsx` *(update)*<br>`src/app/globals.css` *(update)* | Implement deferred multi-attachment queue with fingerprint OCR cache, partial-error recovery, `AbortController` cancel, and add/remove support across Home, Pre-Draft Consultation, and Evidence Drawer. Fix `munshi-danger-soft` token in `globals.css`. |
| **API Client & Store** | `src/lib/api-client.ts` *(update)*<br>`src/store/useMunshiStore.ts` *(update)* | Pass `senderProfile` + `draftingForSelf` in `MunshiApiClient.understand()`; add `removeCaseDoc(docId)` helper in store (with orphaned evidence/fact cleanup) and storage-quota protection. |
| **i18n** | `src/messages/en.ts` + 10 Indic catalogs *(update)* | Add localized keys for multi-file tray, cap warnings, page-limit errors, queued/ready/failed states, and remove/refresh actions. |

---

## 8. Phased Implementation Plan

### Phase 1 — Canonical Limits, Anti-ZIP Gate & PDF Pre-Flight (Safety Foundation)
1. Implement shared constants, explicit ZIP/archive rejection (extension, MIME, and magic bytes), and batch validation helpers in `src/lib/document-validation.ts` (`5` files max, `15 MB` per file, `30 MB` batch max, `10` pages per PDF, `20` pages total).
2. Create `src/lib/pdf-inspect.ts` to inspect magic bytes (allowing only PDF, PNG, JPEG, WebP; rejecting `PK..`/GZIP/RAR/7z archives even when renamed) and count PDF pages safely without external worker binaries.
3. Harden `src/app/api/vision/route.ts` and `src/server/sarvam/vision.ts`:
   - Enforce pre-Sarvam magic-byte (explicitly blocking renamed ZIPs, allowing WebP) + PDF page-count check + user-scoped page-weighted `checkDailyLimit`.
   - Harden `parseZipInMem()` (used exclusively for Sarvam Doc AI's own upstream output archive) with stream byte cap, `MAX_ZIP_ENTRIES`, `.md`-only inflation, `maxOutputLength`, compression ratio guard, and cumulative total cap.
4. **Tests:** Add unit tests in `tests/pure-logic.test.ts` for rejecting `.zip` uploads and renamed ZIP payloads (`PK\x03\x04` disguised as `.pdf`/`.jpg`), upstream `parseZipInMem()` bomb rejection, WebP magic bytes, PDF page-count detection, and batch cap rules.

### Phase 2 — Budgeted Context & Intelligent Multi-Doc Synthesis (Backend Brain)
1. Extend `UnderstandRequestSchema` in `src/contracts/index.ts` (`senderProfile`, `draftingForSelf`, `docs.max(5)`).
2. Implement `src/server/context/builder.ts` (`DocumentContextBuilder` / `BudgetedDocumentContextProvider`).
3. Upgrade `src/server/understand.ts` and `src/server/prompts/understand.ts`:
   - Re-extract & merge `contacts` across all attached docs.
   - Trigger `planWebSearch` using attachment header hints when user prompt is brief/empty.
   - Pass `senderProfile` + multi-doc synthesis instructions + strict non-redundant `missingFacts` gating.
4. Upgrade `src/server/prompts/draft.ts`, `src/server/draft.ts`, and `src/server/command.ts` to use `DocumentContextBuilder` + attached document filenames (`enclosures`) + profile-safe grounding verification.
5. **Tests:** Add regression tests in `tests/pure-logic.test.ts` and `tests/api-integration.test.ts` verifying multi-doc token budgeting (5 dense docs bounded within 32K window), `senderProfile` deduplication, contact extraction merging, and `enclosures` generation.

### Phase 3 — Deferred Staging Queue & Home Studio UI (`WritingInput.tsx`)
1. Fix `munshi-danger-soft` CSS token in `src/app/globals.css`.
2. Build `src/hooks/useAttachmentStaging.ts` (staging queue, `ObjectURL` thumbnail lifecycle, fingerprint OCR cache, bounded concurrency `2`, `AbortController`, partial failure recovery).
3. Build `src/components/capture/AttachmentTray.tsx` adhering strictly to `DESIGN.md` tokens, `4px` spacing grid, dark mode parity, and mobile ergonomics.
4. Refactor `src/components/home/WritingInput.tsx`:
   - Enable `multiple` selection & multi-file drop.
   - **Zero OCR on attach**; display staged cards with `×` removal and live file/page counters.
   - Trigger image downscale + OCR for unprocessed staged files only on `ArrowRight` / `Ctrl+Enter`, preserving auth check without losing staged attachments.
   - Pass `userProfile` as `senderProfile` to `MunshiApiClient.understand()`.

### Phase 4 — Consultation & Editor Add/Remove Parity + i18n
1. Update `src/components/document/PreDraftConsultation.tsx` so users can view attached docs, detach wrong files, or stage new evidence requested by a follow-up question (processed only on `"Include Details & Draft"`).
2. Refactor `src/components/capture/DocumentUpload.tsx` and `src/components/document/CaseEvidenceDrawer.tsx`:
   - Switch `DocumentUpload.tsx` to stage-then-process (`"Analyze & Attach"`), sharing `useAttachmentStaging` and enforcing remaining case attachment/page caps.
   - Add per-doc **Remove** button in `CaseEvidenceDrawer.tsx` wired to `removeCaseDoc(docId)` in `src/store/useMunshiStore.ts`, with non-blocking prompt to refresh the draft.
3. Add all new i18n strings across `src/messages/en.ts` and all 10 regional language files.
4. **Tests:** Add frontend unit tests in `tests/frontend.test.ts` for staging queue state transitions, fingerprint cache hits on file swap, batch cap enforcement, `removeCaseDoc`, and i18n key coverage across all 11 languages.

### Phase 5 — Future Enhancements (Deferred Out of Scope for Now)
- **Exact Document & Page Source Citations (Gemini-style):** Store page-offset metadata / chunk spans per fact and draft block (`docId`, `page`, exact span) and display interactive source document/page badges directly on draft blocks and facts.
- **Hybrid Vector RAG (`HybridRagProvider`):** If Munshi expands to cross-case personal document vaults or 50+ page document bundles, add `case_doc_chunks` (`embedding vector`, `tsvector`) in `src/db/schema.ts` and swap in `HybridRagProvider` behind `DocumentContextBuilder` with zero UI or API rewrites.

---

## 9. Verification Checklist (When Executing Implementation)

- [ ] Attaching 1–5 files on Home triggers **0** network calls to `/api/vision` until `ArrowRight` / `Ctrl+Enter` is pressed.
- [ ] Removing or replacing a staged file before pressing Start results in **0** wasted OCR jobs; replacing 1 of 3 files after going back only OCRs the new file.
- [ ] Attaching a `.zip` file—or a ZIP/archive renamed to `.pdf`/`.jpg`—is blocked immediately on the client *and* rejected by `validateFileMagic()` on `POST /api/vision` with `400 FILE_UNSUPPORTED`; user-uploaded archives are never decompressed.
- [ ] Attaching a 6th file, a >15 MB file, a >10-page PDF, or a >20-page combined batch is blocked instantly client-side *and* rejected server-side before Sarvam Doc AI is called.
- [ ] `parseZipInMem()` (for upstream Sarvam output archives) rejects simulated zip bombs (high compression ratio, >1 MB entry, >4 MB cumulative, >64 entries) cleanly without OOM.
- [ ] Attaching an electricity bill + UPI receipt with minimal speech (e.g., *"complain about wrong bill"*) auto-infers `billing_dispute`, recipient, consumer/transaction IDs, sender details from `UserProfile`, and `enclosures` without asking redundant questions.
- [ ] `npm run typecheck`, `npm test`, and `npm run build` pass with zero errors or warnings.
