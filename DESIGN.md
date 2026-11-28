# Munshi Design System — Indian Editorial & Legal Stationery Studio

> **"The document is the product. AI is the invisible scribe working behind it."**
> Munshi (मुंशी) is a calm, sovereign, multilingual writing studio that transforms spoken thoughts, rough notes, and uploaded paperwork into publication-grade official letters, RTI applications, and civic grievances across Indian languages and English.

---

## 1. Design Philosophy & Studio Metaphor

Munshi is **not** a chatbot, an AI prompt playground, a dark gaming console, or a noisy marketing SaaS. It is an **authentic Indian editorial and legal stationery studio**.

The interface evokes the quiet, methodical authority of a traditional Indian court registrar's desk, notary bureau, or publishing house:
- **Warm Neutral Desk Chrome**: The application frame (`#F7F6F2` light / `#141413` dark) is a calm, low-glare worktable that recedes into the background.
- **The Crisp Archival Paper Sheet**: The document canvas (`#FFFFFF` light / `#1E1D1B` dark) is an elevated, physical A4 sheet with crisp legal margins, authentic stationery proportions, and high-contrast ink.
- **Dignified Restraint**: Typography, rules, and restrained terracotta/ink accents carry meaning. The product does not entertain; it respects the citizen's serious civic and legal business.
- **Script Parity**: Latin, Devanagari, Gujarati, Bengali, Gurmukhi, Kannada, Malayalam, Odia, Tamil, and Telugu scripts are treated with equal typographic craft, optical balance, and generous breathing room.

### Surface Modes: Operate + Read
- **Operate (Desk Chrome & Controls)**: The citizen came to complete a task. Navigation, voice dictation controls, utility strips, docked refinement pill, and settings adopt clean, predictable ergonomics.
- **Read (The Paper Canvas)**: The citizen came to inspect and verify. The document canvas is a peaceful reading surface with balanced line measure, authentic layout geometry (`letter`, `email`, `prose`, `verse`), and zero decorative UI behind the text.

---

## 2. Color Palette & Semantic Tokens

All semantic tokens live in `src/app/globals.css` under Tailwind CSS v4 `@theme` and `:root` / `.dark` overrides.

### 2.1 Light Mode (The Morning Studio Desk)

| Token | CSS Variable | Hex | Role & Surface Hierarchy |
| :--- | :--- | :--- | :--- |
| `munshi-bg` | `--color-munshi-bg` | `#F7F6F2` | Primary workspace canvas / warm neutral desk ground |
| `munshi-surface` | `--color-munshi-surface` | `#FFFFFF` | Crisp archival paper sheet, cards, inputs, and light-mode pill |
| `munshi-surface-subtle` | `--color-munshi-surface-subtle` | `#F0EFEA` | Recessed controls, hover surfaces, attribution panels |
| `munshi-border` | `--color-munshi-border` | `#E7E3DC` | Hairline dividers, control borders, paper perimeter |
| `munshi-border-subtle` | `--color-munshi-border-subtle` | `#F0ECE4` | Soft interior dividers |
| `munshi-foreground` | `--color-munshi-foreground` | `#25231F` | Deep carbon ink for headings, document body, primary UI |
| `munshi-muted` | `--color-munshi-muted` | `#77736D` | Weathered slate ink for metadata, labels, placeholders |
| `munshi-primary` | `--color-munshi-primary` | `#25231F` | High-emphasis dark ink CTA fill |
| `munshi-primary-foreground` | `--color-munshi-primary-foreground` | `#FFFFFF` | Text/icons on primary dark CTA |
| `munshi-accent` | `--color-munshi-accent` | `#B66B45` | Restrained terracotta accent (active controls, `ThinkingOrb`, focus) |
| `munshi-accent-soft` | `--color-munshi-accent-soft` | `#F3E8E0` | Soft terracotta wash for active chips and progress tracks |
| `munshi-accent-strong` | `--color-munshi-accent-strong` | `#8B4F35` | Deep terracotta for hover/high-contrast accent text |
| `munshi-success` | `--color-munshi-success` | `#397A59` | Deep herbal green for confirmed facts and saved indicators |
| `munshi-success-soft` | `--color-munshi-success-soft` | `#EBF5F0` | Soft wash for success pills |
| `munshi-success-strong` | `--color-munshi-success-strong` | `#2A5C43` | High-contrast green text |
| `munshi-danger` | `--color-munshi-danger` | `#B84B43` | Mineral red for destructive actions and error alerts |

### 2.2 Dark Mode (The Judicial Archive at Night)

Dark mode preserves the warm editorial studio feel without neon glare or pure `#000000` burn:

| Token | CSS Variable | Hex | Role & Surface Hierarchy |
| :--- | :--- | :--- | :--- |
| `munshi-bg` | `--color-munshi-bg` | `#141413` | Obsidian teak desk canvas |
| `munshi-surface` | `--color-munshi-surface` | `#1E1D1B` | Night vellum paper sheet and base surfaces |
| `munshi-surface-subtle` | `--color-munshi-surface-subtle` | `#292825` | Elevated docked pill, recessed chrome, hover states |
| `munshi-border` | `--color-munshi-border` | `#383632` | Structural hairline dividers and borders |
| `munshi-border-subtle` | `--color-munshi-border-subtle` | `#2D2C28` | Soft interior borders |
| `munshi-foreground` | `--color-munshi-foreground` | `#F4F2EC` | Unbleached ivory ink for headings, body, and labels |
| `munshi-muted` | `--color-munshi-muted` | `#9E9B93` | Warm ash ink for metadata and placeholders |
| `munshi-primary` | `--color-munshi-primary` | `#F4F2EC` | Inverted ivory primary CTA |
| `munshi-primary-foreground` | `--color-munshi-primary-foreground` | `#141413` | Dark ink inside primary CTA |
| `munshi-accent` | `--color-munshi-accent` | `#D97E52` | Terracotta ember for active accents and `ThinkingOrb` |
| `munshi-accent-soft` | `--color-munshi-accent-soft` | `#2E221B` | Warm ember tint for active chips and tracks |
| `munshi-accent-strong` | `--color-munshi-accent-strong` | `#E59068` | Bright terracotta for active labels |
| `munshi-success` | `--color-munshi-success` | `#4E9A72` | Mineral sage for confirmed facts and success pills |
| `munshi-success-soft` | `--color-munshi-success-soft` | `#1B2B22` | Dark sage tint for success badges |
| `munshi-success-strong` | `--color-munshi-success-strong` | `#6BB38D` | High-contrast sage text |
| `munshi-danger` | `--color-munshi-danger` | `#D66057` | Warm vermilion for errors and destructive actions |

### 2.3 Color Rules
- **Predominantly Neutral (92% rule)**: Visual area is dominated by desk neutrals (`#F7F6F2` / `#141413`), paper surfaces (`#FFFFFF` / `#1E1D1B`), and ink (`#25231F` / `#F4F2EC`).
- **No Neon Gradients or AI Purples**: Electric purple and cyan-to-pink gradients are banned.
- **Pure Print Invariance**: Regardless of active theme, `@media print` forces pure black ink (`#000000`) on pure white paper (`#FFFFFF`) and hides all desk chrome (`.no-print`, header, sidebars, fades, and docked pill).

---

## 3. Typography System & Script Parity

### 3.1 Font Pairing
- **Display & Headings (`.font-editorial`)**: `Newsreader` (Georgia, serif fallback).
- **Interface & Controls (`.font-interface` / default)**: `DM Sans` (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`).
- **Multilingual Indic Suite**: Loaded via Google Fonts and mapped per language in `src/config/languages.ts`:
  - Hindi / Marathi: `Noto Sans Devanagari`
  - Gujarati: `Noto Sans Gujarati`
  - Bengali: `Noto Sans Bengali`
  - Gurmukhi (Punjabi): `Noto Sans Gurmukhi`
  - Kannada: `Noto Sans Kannada`
  - Malayalam: `Noto Sans Malayalam`
  - Odia: `Noto Sans` (with `Noto Sans Oriya` fontFamily stack)
  - Tamil: `Noto Sans Tamil`
  - Telugu: `Noto Sans Telugu`
  - Pan-Indic / English: `Noto Sans`

### 3.2 Indic Typographic Rule
- **Body & Canvas**: Indic documents enforce generous line-height (`leading-[1.8]` and `tracking-normal` in `DocumentCanvas.tsx`) so upper matras (shirorekha) and lower sub-base ligatures are never clipped.
- **Latin Documents**: `leading-relaxed` (`1.625`) with `tracking-normal`.

---

## 4. Spatial System, Radii & Elevation

- **4px Spatial Progression**: Gaps and paddings follow the 4px scale (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64px`).
- **Radii Hierarchy**:
  - **Document Paper Sheet (`#munshi-document-preview`)**: `rounded-[4px]` (crisp guillotined bond paper).
  - **Buttons, Dropdown Triggers & Inputs**: `rounded-lg` (`8px`).
  - **Grouped List Containers, Notice Cards & Action Bar**: `rounded-xl` (`12px`).
  - **Modals, Dialogs & Composer Card**: `rounded-2xl` (`16px`).
  - **Bottom Command Pill (`FloatingCorrectionBar`)**: `rounded-[22px]` with circular `rounded-full` send button.
  - **Status Chips & Version Badges**: `rounded-full`.
- **Elevation Utilities (`src/app/globals.css`)**:
  - `.shadow-paper`: `0 1px 3px rgba(37, 35, 31, 0.04), 0 8px 24px -4px rgba(37, 35, 31, 0.06)`
  - `.shadow-flyout`: `0 4px 20px -2px rgba(37, 35, 31, 0.08), 0 0 1px rgba(37, 35, 31, 0.1)`
  - `.shadow-modal`: `0 20px 48px -12px rgba(37, 35, 31, 0.16), 0 0 1px rgba(37, 35, 31, 0.12)`
  - Dark-mode docked pill adds `dark:border-white/12` and `dark:shadow-[0_12px_32px_-6px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.05)]` over `dark:bg-munshi-surface-subtle` (`#292825`) to separate cleanly from both the `#141413` desk and `#1E1D1B` paper sheet.

---

## 5. Studio Shell & Editor Architecture

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ SIDEBAR (Desktop)   │ PINNED TOP ROW: [←] Title [v2] [Saved]   [🌐] [☀/🌙] │
│ • New Draft         ├──────────────────────────────────────────────────────┤
│ • Search (Ctrl+K)   │ ░░░░░░░░░ Subtle Top Scroll Fade (h-4) ░░░░░░░░░░░░░ │
│ • Pinned & Recent   │  [Profile] [On behalf] │ [Tone▾] [Lang▾] [Verify]   │
│ • Saved Docs        │                        │ [Compare] [Evidence (N)]   │
│ • Templates         │  ┌────────────────────────────────────────────────┐  │
│ • Settings          │  │ ══ 2px Top Progress Rail (when active) ═══════ │  │
│                     │  │         A4 PAPER SHEET (#munshi-document)      │  │
│                     │  └────────────────────────────────────────────────┘  │
│                     │  ┌─ Official Notice (outside/below paper) ────────┐  │
│                     │  └────────────────────────────────────────────────┘  │
│                     │       [🔊] [📋] [⬇] [🖨] [🔖] │ [➤]                 │
│                     │ ░░░░░░░░ Subtle Bottom Scroll Fade (h-5) ░░░░░░░░░░░ │
│                     ├──────────────────────────────────────────────────────┤
│                     │ DOCKED DESK STRIP (shrink-0, zero paper overlap)     │
│                     │   ( 🖊 / ◌ ThinkingOrb )  Command or live stage [×]  │
└─────────────────────┴──────────────────────────────────────────────────────┘
```

### 5.1 Key Workspace Regions
1. **Home Studio (`HomeScreen.tsx` + `WritingInput.tsx`)**:
   - Centered editorial `Newsreader` greeting + `LanguagePairSelector` (single-row 3-column grid `grid-cols-[1fr_auto_1fr]` across desktop and mobile) + drag-and-drop prompt card with attachment upload, format selector, voice dictation, and `Ctrl+Enter` submission.
2. **Pre-Draft Consultation (`PreDraftConsultation.tsx`)**:
   - Appears when `/api/understand` identifies missing mandatory facts; supports per-question voice dictation, TTS question playback, and direct streaming to the canvas.
3. **Active Editor (`EditorWorkspace.tsx`)**:
   - **Pinned Header**: `← Back to Studio`, truncated document title, version badge (`v2+` hidden on `v1`), success pill, and `HeaderControls`.
   - **Utility Desk Strip**: Single-line scrollable row above the paper (`Use Profile`, `On behalf of someone else`, Tone selector, Document Language translator, `Verify in <InputLang>`, `Compare` diff toggle, and `Evidence (N)` drawer toggle) with adaptive `16px` horizontal overflow edge fades (`canScrollLeft` / `canScrollRight`).
   - **Document Canvas (`DocumentCanvas.tsx`)**: Supports 4 bespoke layouts (`letter`, `email`, `prose`, `verse`), inline block editing (`EditableBlock.tsx`), citation chips that open `CaseEvidenceDrawer`, quiet inline `[ placeholder ]` blank slots, and `Official Notice` disclaimer card outside/below the sheet.
   - **Document Action Bar**: Centered toolbar directly below the paper (`Listen`, `Copy`, `Download`, `Print`, `Save`, `Send`), backed by `UnfilledSlotsModal` before Download/Print/Send if placeholders remain.
   - **Docked Bottom Command Pill (`FloatingCorrectionBar.tsx`)**: Dedicated `shrink-0` footer outside the scroll viewport with subtle `h-4` top and `h-5` bottom scroll-joint fades.
   - **Resizable Side-by-Side Drawers**: `VerifyTranslationDrawer` (mother-tongue parallel verification) and `CaseEvidenceDrawer` (uploaded docs, OCR markdown, and speech transcript segments), resizable (`320px–680px`) on desktop and overlay on mobile.
4. **Print Fidelity (`@media print` in `src/app/globals.css`)**:
   - Hides sidebar, header, top/bottom fades, utility strip, action bar, docked pill, and drawers (`.no-print`). Resets sheet shadow/border and formats `letter`, `email`, `prose`, and `verse` layouts in pure black on white.

---

## 6. Component Specifications & Progress Architecture

### 6.1 Settings Screen: Grouped Lists
Settings are organized into 3 clean grouped list containers (`rounded-xl border border-munshi-border bg-munshi-surface divide-y divide-munshi-border`) with unadorned row titles and zero per-row cards:
1. **Language & Writing**: Interface Language, Default Speech-to-Text Language, Default Document Language, Default Writing Tone.
2. **Workspace & Appearance**: Default Editor View Mode (`Single` / `Side-by-Side`), Appearance (`Light` / `Dark`), Keyboard Shortcuts modal trigger.
3. **Profile, Access & Storage**: Sender Profile modal trigger, Instance Access Code form, Clear Saved Data action.
4. **Studio Attribution**: Clean footer card with zero sparkle icons.

### 6.2 Overlays, Dropdowns & Modals: Portal Rendering
- `SelectDropdown` renders menus via React Portal (`src/components/ui/Portal.tsx`) with viewport collision flipping, outside-click dismissal, and `Escape` handling so dropdowns are never clipped by `overflow-hidden` or `overflow-x-auto` containers.

### 6.3 Live Status & `ThinkingOrb` Progress Architecture
- **Zero Blocking Crafting Overlays in Editor**: Active edits, tone adjustments, translations, and rewrites keep the document sheet visible and stream blocks live onto `DocumentCanvas` (`runDraftStreamWithActivity` / `runTranslateStreamWithActivity` in `src/lib/draft-stream-activity.ts`), accompanied by a `2px` top-edge progress rail on `#munshi-document-preview`.
- **Bottom Pill `ThinkingOrb` Transitions (`FloatingCorrectionBar.tsx`)**:
  - Idle: `PenTool` icon on the left.
  - Active: transitions smoothly into `<ThinkingOrb size={20} />` (from `thinking-orbs`) paired with calm, real-stage messages (never raw LLM chain-of-thought and never random rotating phrases):
    - `listening`: Voice recording / auto-detect STT (`Listening (MM:SS)...` / `Transcribing voice...`)
    - `searching`: Command intent routing (`Understanding your command...`)
    - `solving`: LLM planning (`Planning edit: "..."` / `Adjusting tone to ...` / `Rewriting in ...`)
    - `composing`: Live block generation (`Drafting <role>...` / `Updating <role>...`)
    - `working`: Grounding & verification (`Verifying <role>...`)
    - `weaving`: Block-by-block translation (`Translating <role> (i/N)...`)
  - **Cancellation**: Inline `Cancel (Esc)` button and `Escape` key abort in-flight requests via `AbortController` and restore the pre-edit draft snapshot if interrupted mid-stream.
- **Secondary-View Loading & Error Recovery (`StatusNotificationBar.tsx`)**:
  - Loading on non-editor/non-home views renders a `2px` top-of-viewport progress rail and a centered `top-3` pill clear of `HeaderControls`.
  - Errors anchor cleanly below the header (`top-16`) and wire retryable errors to closure-based `errorRetryAction` callbacks without triggering `window.location.reload()`.

---

## 7. Anti-Slop Guardrails

1. **Zero Sparkle Icons in Chrome/Settings**: Never use `<Sparkles>` for AI magic decoration in workspace chrome, settings, or action bars; use clear editorial icons and verbs (`Draft`, `Refine`, `Translate`, `Verify`).
2. **Zero Marketing Checklists in Active Workspaces**: Empty states guide immediate action without promotional bullet lists.
3. **Grouped Lists in Settings**: Use `divide-y` grouped containers with unadorned row titles rather than separate cards per setting.
4. **Portal Popovers**: Render dropdown menus via Portal so scrolling containers never clip options.
5. **Non-Blocking Progress & Real Stages**: Keep the document visible during active commands; pair `ThinkingOrb` with genuine pipeline stages rather than fake rotating phrases or raw LLM reasoning dumps.
6. **Non-Destructive Error Recovery**: Retry failed operations via stored retry callbacks rather than reloading the browser page.
