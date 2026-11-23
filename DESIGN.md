# Munshi Design System — Indian Editorial & Legal Stationery Studio

> **"The document is the product. AI is the invisible scribe working behind it."**
> Munshi (मुंशी) is a calm, sovereign, multilingual writing studio that transforms spoken thoughts, rough notes, and uploaded paperwork into publication-grade official letters, RTI applications, and civic grievances across Indian languages and English.

---

## 1. Design Philosophy & Studio Metaphor

Munshi is **not** a chatbot, an AI prompt playground, a dark gaming console, or a noisy marketing SaaS. It is an **authentic Indian editorial and legal stationery studio**.

The interface evokes the quiet, methodical authority of a traditional Indian court registrar's desk, notary bureau, or publishing house:
- **Unbleached Teak & Stone Desk Chrome**: The application frame is a calm, low-glare worktable that recedes into the background.
- **The Crisp Archival Paper Sheet**: The document canvas is an elevated, physical A4 sheet with crisp legal margins, authentic stationery proportions, and high-contrast ink.
- **Dignified Restraint**: Typography, rules, and subtle stamp-ink accents carry meaning. The product does not entertain; it respects the citizen's serious civic and legal business.
- **Script Parity**: Latin, Devanagari, Gujarati, Bengali, and all Indian scripts are treated with equal typographic craft, optical balance, and generous breathing room.

### Surface Modes: Operate + Read
- **Operate (Desk Chrome & Controls)**: The citizen came to complete a task. Navigation, recording buttons, input fields, and settings adopt familiar, predictable native ergonomics. Density is purposeful; affordances are standard and dependable.
- **Read (The Paper Canvas)**: The citizen came to inspect and verify. The document canvas is a peaceful reading surface with a balanced line measure (65–75 characters), authentic paragraph indentations, and zero decorative UI performing behind the text.

---

## 2. Color Palette & Semantic Tokens

The palette is derived from archival stationery materials: warm unbleached parchment, fountain pen carbon ink, terracotta seal wax, court stamp indigo, and mineral pigments.

### 2.1 Light Mode (The Morning Studio Desk)

| Token | CSS Variable | Hex | Role & Surface Hierarchy | Contrast Ratio |
| :--- | :--- | :--- | :--- | :--- |
| `desk-bg` | `--color-munshi-desk-bg` | `#F5F3ED` | Primary workspace canvas / desk ground | Canvas foundation |
| `desk-surface` | `--color-munshi-desk-surface` | `#EFECE4` | Recessed chrome, toolbar strips, table headers | 1.05:1 vs desk-bg |
| `desk-surface-hover` | `--color-munshi-desk-surface-hover` | `#E8E4DA` | Hover state for desk chrome buttons | 1.12:1 vs desk-bg |
| `paper-sheet` | `--color-munshi-paper-sheet` | `#FFFFFF` | Crisp archival A4 document sheet | High brightness focus |
| `paper-border` | `--color-munshi-paper-border` | `#E5E2DA` | Hairline perimeter border defining the paper | Structural perimeter |
| `desk-border` | `--color-munshi-desk-border` | `#E0DCD3` | Dividers, control borders, and hairline rules | Structural hairline |
| `ink-primary` | `--color-munshi-ink-primary` | `#1F1D1A` | Deep carbon black for headings, document body, and primary UI | **14.5:1** on paper, **13.2:1** on desk (AAA) |
| `ink-muted` | `--color-munshi-ink-muted` | `#635F57` | Weathered slate ink for metadata, labels, and placeholders | **5.8:1** on paper, **5.3:1** on desk (AA) |
| `ink-subtle` | `--color-munshi-ink-subtle` | `#8C877D` | Secondary timestamps, disabled text, hotkey tags | **3.2:1** on paper (Non-body/micro) |
| `accent-terracotta` | `--color-munshi-accent` | `#A84B2C` | Studio accent: terracotta seal wax for active recording, draft pills | **5.1:1** on paper (AA) |
| `accent-soft` | `--color-munshi-accent-soft` | `#F7EBE4` | Soft terracotta wash for active chips and selected item backgrounds | Contrast-safe tinted wash |
| `accent-strong` | `--color-munshi-accent-strong` | `#87361C` | Deep terracotta for high-emphasis buttons and focus rings | **7.4:1** on paper (AAA) |
| `stamp-indigo` | `--color-munshi-stamp-indigo` | `#1D5A7A` | Court stamp blue for verified citations, official seals, and links | **6.5:1** on paper (AA) |
| `stamp-indigo-soft`| `--color-munshi-stamp-indigo-soft`| `#EBF2F6` | Light indigo wash for verified recipient cards and badges | Contrast-safe tinted wash |
| `banyan-green` | `--color-munshi-success` | `#266E49` | Deep banyan leaf for confirmed facts, saved status, DNS MX pass | **5.4:1** on paper (AA) |
| `banyan-green-soft`| `--color-munshi-success-soft`| `#EAF4EE` | Light herbal wash for success badges | Contrast-safe tinted wash |
| `madder-red` | `--color-munshi-danger` | `#A82F24` | Mineral madder red for destructive actions, validation errors | **5.8:1** on paper (AA) |
| `madder-red-soft` | `--color-munshi-danger-soft` | `#FDF0EE` | Light wash for error banners | Contrast-safe tinted wash |
| `ochre-silt` | `--color-munshi-slot` | `#785318` | Raw ochre for genuinely missing inline blank slots (`[ ... ]`) | **5.2:1** on paper (AA) |
| `ochre-silt-soft` | `--color-munshi-slot-soft` | `#FDF6E2` | Light wash for missing slot highlight boxes | Contrast-safe tinted wash |

### 2.2 Dark Mode (The Judicial Archive at Night)

Dark mode preserves the authentic reading studio feel without neon glare or pitch-black AMOLED burn:

| Token | CSS Variable | Hex | Role & Surface Hierarchy | Contrast Ratio |
| :--- | :--- | :--- | :--- | :--- |
| `desk-bg` | `--color-munshi-desk-bg` | `#141312` | Dark teakwood / obsidian desk canvas | Background foundation |
| `desk-surface` | `--color-munshi-desk-surface` | `#1C1B19` | Recessed chrome, toolbar strips, table headers | 1.15:1 vs desk-bg |
| `desk-surface-hover` | `--color-munshi-desk-surface-hover` | `#242220` | Hover state for chrome buttons and rows | 1.25:1 vs desk-bg |
| `paper-sheet` | `--color-munshi-paper-sheet` | `#1E1D1B` | Night vellum paper sheet | Distinct elevated ground |
| `paper-border` | `--color-munshi-paper-border` | `#33312C` | Hairline perimeter border defining the paper | Structural perimeter |
| `desk-border` | `--color-munshi-desk-border` | `#2C2A26` | Dividers, control borders, and hairline rules | Structural hairline |
| `ink-primary` | `--color-munshi-ink-primary` | `#F5F2EB` | Unbleached ivory ink for headings, body, and labels | **14.2:1** on paper (AAA) |
| `ink-muted` | `--color-munshi-ink-muted` | `#A39F95` | Warm ash ink for metadata, descriptions, placeholders | **6.1:1** on paper (AA) |
| `ink-subtle` | `--color-munshi-ink-subtle` | `#736F66` | Disabled text, micro timestamps | **3.3:1** on paper (Non-body/micro) |
| `accent-terracotta` | `--color-munshi-accent` | `#E07A54` | Terracotta ember for recording and active accents | **5.3:1** on paper (AA) |
| `accent-soft` | `--color-munshi-accent-soft` | `#2B1D16` | Warm ember tint for selected rows and chips | Contrast-safe tinted wash |
| `accent-strong` | `--color-munshi-accent-strong` | `#F0916E` | Bright terracotta for focus rings | **7.1:1** on paper (AAA) |
| `stamp-indigo` | `--color-munshi-stamp-indigo` | `#5BAAD0` | Mineral cyan/indigo for verified badges and links | **6.4:1** on paper (AA) |
| `stamp-indigo-soft`| `--color-munshi-stamp-indigo-soft`| `#16232B` | Dark indigo tint for citation badges | Contrast-safe tinted wash |
| `banyan-green` | `--color-munshi-success` | `#54BA80` | Mineral sage for confirmed facts and success states | **6.2:1** on paper (AA) |
| `banyan-green-soft`| `--color-munshi-success-soft`| `#17261E` | Dark sage tint for success containers | Contrast-safe tinted wash |
| `madder-red` | `--color-munshi-danger` | `#E6675C` | Warm vermilion for errors and destructive actions | **5.4:1** on paper (AA) |
| `madder-red-soft` | `--color-munshi-danger-soft` | `#2B1716` | Dark vermilion tint for error containers | Contrast-safe tinted wash |
| `ochre-silt` | `--color-munshi-slot` | `#E5AD47` | Warm ochre for genuinely missing inline blank slots | **7.1:1** on paper (AA) |
| `ochre-silt-soft` | `--color-munshi-slot-soft` | `#2B2312` | Dark ochre tint for missing slot highlights | Contrast-safe tinted wash |

### 2.3 Color Application & Accessibility Rules
- **WCAG AA Compliance**: Every single text and interactive element combination maintains ≥ 4.5:1 contrast against its immediate surface.
- **Predominantly Neutral (92% rule)**: 92% of all visual area is composed of the desk neutrals (`#F5F3ED` / `#141312`), paper surfaces (`#FFFFFF` / `#1E1D1B`), and ink (`#1F1D1A` / `#F5F2EB`).
- **No Neon Gradients or AI Purples**: Electric purple, cyan-to-pink gradients, and glassmorphic blur gradients are categorically banned.
- **Pure Print Invariance**: Regardless of the active theme (light or dark), the print stylesheet (`@media print`) **always** outputs pure black ink (`#000000`) on pure white paper (`#FFFFFF`).

---

## 3. Typography System & Script Parity

### 3.1 Typographic Roles & Font Pairing

```
┌────────────────────────────────────────────────────────────────────────┐
│ DISPLAY & HEADINGS                                                     │
│ Newsreader (Variable Optical Size 6–72pt, Serif)                       │
│ Editorial dignity, literary provenance, reminiscent of official orders │
├────────────────────────────────────────────────────────────────────────┤
│ INTERFACE & CONTROLS                                                   │
│ DM Sans (-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif)    │
│ Open apertures, neutral geometric balance, clean micro-readability     │
├────────────────────────────────────────────────────────────────────────┤
│ MULTILINGUAL INDIC SUITE                                               │
│ Hindi / Marathi: Noto Sans Devanagari                                  │
│ Gujarati:        Noto Sans Gujarati                                    │
│ Bengali:         Noto Sans Bengali                                     │
│ Gurmukhi:        Noto Sans Gurmukhi                                    │
│ Kannada:         Noto Sans Kannada                                     │
│ Malayalam:       Noto Sans Malayalam                                   │
│ Tamil:           Noto Sans Tamil                                       │
│ Telugu:          Noto Sans Telugu                                      │
│ Pan-Indic:       Noto Sans (General Latin/Indic fallbacks)             │
└────────────────────────────────────────────────────────────────────────┘
```

### 3.2 The Indic Typographic Principle: Generous Line-Height
Indic scripts feature vertical complexity absent in standard Latin typography:
1. **Shirorekha & Upper Matras**: Vowel signs above the headline bar (e.g. `े`, `ै`, `ं`, `ँ`).
2. **Sub-base Ligatures & Foot Matras**: Vowel signs below the baseline (e.g. `ु`, `ू`, `ृ`, `्`).
3. **Stacked Conjuncts (Samyuktashar)**: Vertical consonant combinations.

**Hard Rule on Indic Line-Height**:
- **Body & Canvas**: Never set line-height below **1.65** (`leading-relaxed`). For continuous Devanagari and Gujarati prose, **1.75 to 1.8** is enforced. Standard web `leading-tight` or `1.25` clips matras and renders legal documents illegible.
- **Headings & Titles**: Never set line-height below **1.35** for Indic scripts.
- **Tracking / Letter-spacing**: Indic scripts must **never** receive negative tracking (negative letter-spacing breaks consonant-vowel joining). Set tracking strictly to `0` or `normal` for all Indic text. Latin interface headings may use subtle negative tracking (floor: `-0.02em`).

### 3.3 Type Scale

| Role | Font Family | Size (Desktop) | Size (Mobile) | Weight | Line Height | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Title** | Newsreader | 36px (`2.25rem`) | 28px (`1.75rem`) | 500 (Medium) | 1.25 (Indic: 1.4) | `-0.02em` | Studio landing hero headline |
| **Document Title**| Newsreader | 26px (`1.625rem`)| 22px (`1.375rem`)| 600 (SemiBold)| 1.3 (Indic: 1.45) | `-0.01em` | Subject line, main document header |
| **Section Title** | Newsreader | 20px (`1.25rem`) | 18px (`1.125rem`)| 600 (SemiBold)| 1.35 (Indic: 1.5) | `0em` | Major document sections, modal titles |
| **Subsection** | DM Sans | 15px (`0.9375rem`)| 14px (`0.875rem`)| 600 (SemiBold)| 1.4 | `0em` | Grouped list headers, table headers |
| **Paper Body** | DM Sans / Noto | 16px (`1.0rem`) | 15px (`0.9375rem`)| 400 (Regular) | **1.75** (`leading-relaxed`)| `0em` | Official document body paragraphs |
| **Interface Body**| DM Sans | 14px (`0.875rem`)| 14px (`0.875rem`)| 400 (Regular) | 1.5 | `0em` | Inputs, settings rows, dialog text |
| **Button / Action**| DM Sans | 13px (`0.8125rem`)| 13px (`0.8125rem`)| 600 (SemiBold)| 1.3 | `0.01em` | Primary & secondary action labels |
| **Caption / Meta**| DM Sans | 12px (`0.75rem`) | 11px (`0.6875rem`)| 500 (Medium) | 1.4 | `0.01em` | Timestamps, file sizes, helper hints |
| **Micro Status** | DM Sans | 11px (`0.6875rem`)| 10px (`0.625rem`)| 600 (SemiBold)| 1.2 | `0.02em` | Version tags, DNS verification chips |

---

## 4. Spatial System, Radii & Shadow Elevation

### 4.1 Spatial Grid (4px Base)
All margins, paddings, and layout gaps strictly adhere to the 4px geometric progression:
- `4px` (`gap-1`, `p-1`): Micro gaps between paired icon and text label.
- `8px` (`gap-2`, `p-2`): Internal padding for buttons, input prefixes, and compact chips.
- `12px` (`gap-3`, `p-3`): Standard padding in dropdown items, toolbar groups, table cells.
- `16px` (`gap-4`, `p-4`): Form field spacing, mobile screen padding, grouped list row padding.
- `24px` (`gap-6`, `p-6`): Desk chrome panel padding, modal body gutters.
- `32px` (`gap-8`, `p-8`): Desk toolbar margins, section separation.
- `48px` – `56px`: Desktop document paper top/bottom margins, legal document letterhead spacing.

### 4.2 Border Radii Hierarchy
Sharp distinction between crisp physical stationery and comfortable digital controls:
- **Document Paper Sheet**: `rounded-[4px]` (`rounded-xs` / `4px`). Resembles authentic, precisely guillotined legal bond paper. Never use bulbous `rounded-2xl` on the document sheet.
- **Buttons & Form Inputs**: `rounded-lg` (`8px`). Tactile, utilitarian, clean.
- **Grouped List Containers (Settings / Drawers)**: `rounded-xl` (`12px`).
- **Modals & Dialogs**: `rounded-2xl` (`16px`).
- **Status Pills & Chips**: `rounded-full` (`9999px`). Reserved exclusively for small status chips and recording indicators.

### 4.3 Elevation & Shadows (The Single-Declaration Rule)
> **Craft Floor Rule**: Declare elevation once — either a hairline border or a shadow. A heavy border combined with a wide soft shadow produces an amateur "ghost card."

1. **Desk Chrome Elements (Flat)**:
   - `box-shadow: none;`
   - Hairline border: `1px solid var(--color-munshi-desk-border)`.
2. **Paper Sheet (Stationery Lift)**:
   - Border: `1px solid var(--color-munshi-paper-border)`.
   - Multi-stop natural stationery shadow:
     ```css
     box-shadow:
       0 1px 2px -1px rgba(31, 29, 26, 0.05),
       0 4px 12px -2px rgba(31, 29, 26, 0.06),
       0 16px 32px -4px rgba(31, 29, 26, 0.04);
     ```
3. **Portal Popovers & Dropdown Menus**:
   - Border: `1px solid var(--color-munshi-desk-border)`.
   - Shadow:
     ```css
     box-shadow:
       0 2px 6px -1px rgba(31, 29, 26, 0.08),
       0 8px 24px -4px rgba(31, 29, 26, 0.12);
     ```
4. **Modals & Dialog Overlays**:
   - Border: `1px solid var(--color-munshi-desk-border)`.
   - Shadow:
     ```css
     box-shadow:
       0 8px 20px -4px rgba(31, 29, 26, 0.16),
       0 24px 48px -8px rgba(31, 29, 26, 0.24);
     ```

---

## 5. Desk Chrome vs. Paper Sheet Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ DESK CHROME (Warm Stone Matte: #F5F3ED)                                     │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ Top Bar: Title • Version Tag • Language Companion Toggle • Theme Switch │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│        ┌───────────────────────────────────────────────────────────┐        │
│        │ PAPER SHEET CANVAS (#FFFFFF / Archival Ivory)             │        │
│        │ Border: 1px solid #E5E2DA • Multi-stop Soft Shadow        │        │
│        │ Proportions: Content-Proportional Legal Sheet (Max-width: 820px) │        │
│        │ Margins: 48px Top/Bottom, 44px Left/Right                │        │
│        │                                                           │        │
│        │ SENDER BLOCK                                              │        │
│        │ DATE BLOCK                                                │        │
│        │                                                           │        │
│        │ RECIPIENT BLOCK                                           │        │
│        │                                                           │        │
│        │ SUBJECT BLOCK (Newsreader SemiBold)                       │        │
│        │                                                           │        │
│        │ SALUTATION                                                │        │
│        │                                                           │        │
│        │ BODY PARAGRAPHS (DM Sans / Noto Sans, Line-height: 1.75)  │        │
│        │ [ Quiet inline blank slot if missing: [ Policy Number ] ] │        │
│        │                                                           │        │
│        │ CLOSING & SIGNATURE                                       │        │
│        │                                                           │        │
│        │ MANDATORY STATUTORY DISCLAIMER (Locked Block)             │        │
│        └───────────────────────────────────────────────────────────┘        │
│                                                                             │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ Action Bar: [Listen] • [Copy] • [Download] • [Print] (Paired Icon+Text) │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.1 Clear Separation of Desk vs. Sheet
- **Desk Chrome**: Matte `#F5F3ED` (Dark: `#141312`). Recessed, static, hosts toolbars, companion selectors, and navigation. Low saturation; no pure white elements on the desk itself.
- **The Sheet**: Pure `#FFFFFF` (Dark: `#1E1D1B`). It is elevated, crisp-cornered (`rounded-[4px]`), and centered.
- **Desktop Dimensions**: Max-width `820px` (or `640px` each in side-by-side companion mode). Content-proportional minimum height `520px`–`560px` to naturally frame correspondence without artificial empty white voids or forced vertical scrolling, expanding smoothly as document content grows.
- **Mobile Adaptation**: On screens `< 640px`, the sheet spans full width with `12px` margins from screen edges and `rounded-md` corners, preserving readable text size and comfortable touch targets.

### 5.2 Companion Document Studio (Bilingual Parity)
Munshi's signature interface feature is the **Dual-Document Canvas**:
1. **Left Canvas (Mother Tongue / Spoken Companion)**: The draft rendered in the user's spoken language (e.g. Gujarati or Hindi) with native script typography.
2. **Right Canvas (Formal Target Document)**: The publication-grade draft in the target language (e.g. English or Hindi).
3. **Synchronized Line Verification**: Clicking or focusing any block on either sheet highlights the corresponding section on the sibling sheet. The user can verify that their grievance regarding "₹4,500 overbilling" in Gujarati accurately translates to the English formal legal demand.

### 5.3 Print Fidelity Specifications
When the user clicks `Print` or invokes `window.print()`:
- **Total Chrome Erasure**: Sidebar, TopBar, action bars, focus segmented controls, companion controls, and status notifications are set to `display: none !important`.
- **Zero Page Margins**: `@page { size: A4 portrait; margin: 18mm 15mm; }`.
- **Pure Black on White**: The document sheet container resets `box-shadow: none`, `border: none`, `max-width: 100%`, `padding: 0`. Background is forced to pure white `#FFFFFF` and ink to pure black `#000000`.

---

## 6. Component Specifications & Anti-Slop Patterns

### 6.1 Settings Screen: Apple HIG / Material 3 Grouped Lists
Settings screens must **never** use a "card-per-row" layout (which creates visual clutter, unnecessary borders, and disconnected vertical noise).

**Specification**:
- Settings are organized into logical groups (e.g. *Language Preferences*, *Profile & Identity*, *Application Storage & Keys*).
- Each group consists of a single container: `rounded-xl`, `border border-munshi-desk-border`, `bg-munshi-desk-surface`.
- Rows within a group are separated by hairline dividers: `border-b border-munshi-desk-border last:border-b-0`.
- Each row contains:
  - Left: Clean title (`text-sm font-medium text-munshi-ink-primary`) and optional single-line description (`text-xs text-munshi-ink-muted`). **Zero decorative icons inside row titles**.
  - Right: Interactive control (native select, portal dropdown, toggle, or action button).

```
┌─ Language Preferences ───────────────────────────────────────────────────┐
│ Interface Language                                 [ English (India) ▾ ] │
│ ──────────────────────────────────────────────────────────────────────── │
│ Default Dictation Language                         [ Auto-detect ▾ ]     │
│ ──────────────────────────────────────────────────────────────────────── │
│ Default Document Language                          [ English (India) ▾ ] │
└──────────────────────────────────────────────────────────────────────────┘
```

### 6.2 Primary Document Actions: Paired Icon + Text Labels
Document canvas actions must **never** be rendered as bare, mysterious icon-only buttons.
- **Rule**: Every primary document action button must display both an authentic SVG icon and a concise, localized text label:
  - `[ Volume2 ] Listen`
  - `[ Copy ] Copy`
  - `[ Download ] Download`
  - `[ Printer ] Print`
- Visual styling: `px-3 py-1.5 rounded-lg border border-munshi-desk-border bg-munshi-desk-surface text-xs font-semibold text-munshi-ink-primary hover:bg-munshi-desk-surface-hover transition-colors`.

### 6.3 Form Fields & Labels: Unadorned Precision
- Form field labels must consist purely of crisp typographic text (e.g. `Full Name`, `Postal Address`, `Designation`).
- **Banned**: Decorative prefix icons inside labels (e.g. `<User /> Full Name`, `<Mail /> Email Address`). Icons belong only inside interactive inputs as functional prefixes (such as a search magnifying glass) or in action buttons.

### 6.4 Clean Drafted Ink vs. Quiet Missing Fact Slots
- **Clean Drafted Ink**: Routine drafted fields, paragraphs, and salutations must look like crisp, authoritative printed ink.
- **Banned**: Caution triangles (⚠️), warning badges, or orange borders placed on routine generated sentences or unverified paragraphs.
- **Missing Details Pattern**: When a mandatory piece of information is genuinely missing (e.g. an account number or date that the user did not speak):
  - Render an inline typographic blank slot: `[ Meter Number ]` or `[ Date of Incident ]`.
  - Styling: Inline chip with dashed border `border border-dashed border-munshi-slot/50`, soft ochre tint `bg-munshi-slot-soft/60`, and quiet ochre text `text-munshi-slot font-medium text-xs px-2 py-0.5 rounded`.
  - Clicking the slot focuses an inline micro-input to fill the fact immediately without opening a disruptive modal.

### 6.5 Overlays, Dropdowns & Popovers: Mandatory Portal Rendering
- **Rule**: Every dropdown menu, popover, language selector, and context menu **must** render via React Portal directly into the document root (`document.body`).
- **Attributes**:
  - `z-index: 50` (top-layer).
  - Floating UI / Popper collision detection with automatic flipping (opens upward if near the bottom viewport edge).
  - Outside click dismiss and `Escape` key listeners.
- **Banned**: Inline `absolute` positioning inside parents with `overflow: hidden` or `overflow-y: auto`, which causes menus to be clipped by container boundaries.

### 6.6 Single Source of Truth for Progress & Status
- **Rule**: Workspace status (loading, saving, STT transcription in progress, error notifications) must reside in a dedicated, anchored status strip in the desk chrome header.
- **Banned**: Unanchored floating dark pill toasts (`fixed bottom-4 left-1/2 -translate-x-1/2`) floating directly on top of form inputs, canvas toolbars, or modal dialogs.
- During generation or STT processing:
  - The studio header displays an inline status indicator with a quiet spinner and explicit textual stage (e.g. *"Transcribing Hindi audio..."*, *"Validating recipient contacts..."*).
  - The document paper remains visible and stable; no screen-blocking full-page spinner overlays.

---

## 7. Hard Anti-Slop Guardrails

These eight guardrails are permanent engineering and design laws for Munshi. Any pull request or component modification violating them is rejected:

1. **Zero Sparkle Icons (✨)**:
   - The sparkle icon (`Sparkles`, `✨`, or AI magic wands) is banned everywhere in the application. AI is an invisible scribe, not a novelty trick. Use clear, descriptive verbs (`Draft`, `Improve`, `Translate`, `Refine`).
2. **Zero Marketing Checklists in Active Workspaces**:
   - Workspaces and empty states must never display sales bullets, feature checklists, or promotional marketing cards (e.g. "✓ 11+ Indic Languages ✓ 100% Grounded"). Empty states must guide immediate action (e.g. a simple prompt to speak or drag a document).
3. **No Card-per-Row Layouts in Settings**:
   - Settings must strictly utilize Apple HIG / Material 3 grouped list containers with hairline interior dividers.
4. **No Decorative Icons in Form Field Labels**:
   - Field labels and row titles must use clean, unadorned typography.
5. **No Icon-Only Primary Document Actions**:
   - Primary document actions must always pair an icon with a short text label (`Listen`, `Copy`, `Download`, `Print`).
6. **No Caution/Warning Triangles on Routine Drafted Fields**:
   - Keep drafted ink pristine. Reserve quiet, inline dashed blank-slot styling (`[ ... ]`) strictly for genuinely missing details. Never paint the document with warning badges.
7. **Every Popover/Dropdown Must Render via Portal**:
   - Dropdown menus must render to `document.body` via Portal with collision flipping and top-layer z-index. Never trap dropdowns inside scrolling containers.
8. **One Single Source of Truth for Progress & Status**:
   - Status indicators must be anchored within the desk chrome header strip. Never overlay dark floating toasts across interactive inputs or modals.

### Additional Craft Floor Bans:
- **No Gradient Text**: Never use background-clipped text gradients. Contrast and weight convey hierarchy.
- **No Eyebrows or Kickers**: Never place tiny uppercase kicker tags (e.g. `OFFICIAL CORRESPONDENCE`) above page headings. The heading speaks for itself.
- **No Decorative Glassmorphism**: Never apply `backdrop-blur` as background decoration. Surfaces are physical, opaque paper and desk materials.

---

## 8. Tailwind CSS v4 `@theme` Specification

The design system maps directly into Tailwind CSS v4 `@theme` tokens in `src/app/globals.css`.

```css
@theme {
  /* Desk Chrome Tokens */
  --color-munshi-desk-bg: #F5F3ED;
  --color-munshi-desk-surface: #EFECE4;
  --color-munshi-desk-surface-hover: #E8E4DA;
  --color-munshi-desk-border: #E0DCD3;

  /* Archival Paper Sheet Tokens */
  --color-munshi-paper-sheet: #FFFFFF;
  --color-munshi-paper-border: #E5E2DA;

  /* Inks */
  --color-munshi-ink-primary: #1F1D1A;
  --color-munshi-ink-muted: #635F57;
  --color-munshi-ink-subtle: #8C877D;

  /* Studio Accents & Seals */
  --color-munshi-accent: #A84B2C;
  --color-munshi-accent-soft: #F7EBE4;
  --color-munshi-accent-strong: #87361C;

  --color-munshi-stamp-indigo: #1D5A7A;
  --color-munshi-stamp-indigo-soft: #EBF2F6;

  --color-munshi-success: #266E49;
  --color-munshi-success-soft: #EAF4EE;

  --color-munshi-danger: #A82F24;
  --color-munshi-danger-soft: #FDF0EE;

  --color-munshi-slot: #785318;
  --color-munshi-slot-soft: #FDF6E2;

  /* Typography Families */
  --font-serif: 'Newsreader', Georgia, serif;
  --font-sans: 'DM Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-devanagari: 'Noto Sans Devanagari', 'DM Sans', sans-serif;
  --font-gujarati: 'Noto Sans Gujarati', 'DM Sans', sans-serif;
}

:root {
  --app-desk-bg: #F5F3ED;
  --app-desk-surface: #EFECE4;
  --app-paper: #FFFFFF;
  --app-ink: #1F1D1A;
  --app-border: #E0DCD3;
}

html.dark,
.dark {
  --color-munshi-desk-bg: #141312;
  --color-munshi-desk-surface: #1C1B19;
  --color-munshi-desk-surface-hover: #242220;
  --color-munshi-desk-border: #2C2A26;

  --color-munshi-paper-sheet: #1E1D1B;
  --color-munshi-paper-border: #33312C;

  --color-munshi-ink-primary: #F5F2EB;
  --color-munshi-ink-muted: #A39F95;
  --color-munshi-ink-subtle: #736F66;

  --color-munshi-accent: #E07A54;
  --color-munshi-accent-soft: #2B1D16;
  --color-munshi-accent-strong: #F0916E;

  --color-munshi-stamp-indigo: #5BAAD0;
  --color-munshi-stamp-indigo-soft: #16232B;

  --color-munshi-success: #54BA80;
  --color-munshi-success-soft: #17261E;

  --color-munshi-danger: #E6675C;
  --color-munshi-danger-soft: #2B1716;

  --color-munshi-slot: #E5AD47;
  --color-munshi-slot-soft: #2B2312;

  --app-desk-bg: #141312;
  --app-desk-surface: #1C1B19;
  --app-paper: #1E1D1B;
  --app-ink: #F5F2EB;
  --app-border: #2C2A26;
}
```
