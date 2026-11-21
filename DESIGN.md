# Munshi Design System — Quiet Editorial Utility

> **The document is the product. AI is the assistant working behind it.**
> Munshi (मुंशी) is a calm, intelligent, multilingual writing studio designed to transform rough thoughts, voice notes, and supporting documents into polished, structured, and ready-to-use documents across Indian languages and English.

---

## 1. Design Philosophy

Munshi is **not** a chatbot, an AI card grid, or an analytics dashboard. It is a thoughtful, professional writing studio.

1. **Document-First**: The document canvas is the permanent center of gravity. Formatting, assistant tools, and status indicators serve the canvas, never compete with it.
2. **Quiet Editorial Utility**: Restrained, warm, and precise. We combine the typographic dignity of editorial print with the calm efficiency of modern productivity tools.
3. **Respect for Multilingual Expression**: Natural code-switching (Hindi, Punjabi, Bengali, Gujarati, Kannada, Malayalam, Tamil, Telugu, English) is treated with typographic parity, comfortable line-heights, and clear script rendering.
4. **Selective Accent, Meaningful Motion**: Terracotta accent (`#B66B45`) is reserved for high-signal moments (active recording, key generative triggers, subtle focus accents). Motions explain transitions; they do not decorate.

---

## 2. Color Palette & Semantic Tokens

### 2.1 Color Tokens

| Token | Hex | Role & Usage |
| :--- | :--- | :--- |
| `background` | `#F7F6F2` | Warm off-white foundation for application canvas & workspaces |
| `surface` | `#FFFFFF` | Pure white for cards, dropdown menus, modals, and the document page |
| `surface-subtle` | `#F0EFEA` | Secondary container backgrounds, toolbar strips, table headers |
| `foreground` | `#25231F` | Deep warm ink for headings, primary text, and high-emphasis labels |
| `muted-foreground` | `#77736D` | Muted neutral for supporting metadata, placeholders, inactive icons |
| `border` | `#E7E3DC` | Delicate warm border for cards, dividers, and structural separations |
| `border-subtle` | `#F0ECE4` | Hairline separators within dense content |
| `primary` | `#25231F` | Solid dark ink for primary CTA buttons and active navigation states |
| `primary-foreground`| `#FFFFFF` | Text and icons placed on top of primary buttons |
| `accent` | `#B66B45` | Terracotta accent for active voice recording, draft highlights, AI pills |
| `accent-soft` | `#F3E8E0` | Subtle terracotta tint for selection highlights, active chips, badges |
| `accent-strong` | `#8B4F35` | Deeper terracotta for accessible text and active focused rings |
| `success` | `#397A59` | Forest green for verified citations, confirmed facts, successful saves |
| `destructive` | `#B84B43` | Muted crimson for errors, unverified notices, deletion actions |

### 2.2 Color Rules & Contrast
- **WCAG AA Compliance**: All text combinations meet at least 4.5:1 contrast against their surfaces.
- **Predominantly Neutral**: 90% of surfaces are warm neutral `#F7F6F2`, `#FFFFFF`, and `#E7E3DC`.
- **No Neon Gradients**: Generic AI purple/cyan gradients and heavy glassmorphism are strictly banned.
- **Document Surface**: Always pure white `#FFFFFF` sitting atop the `#F7F6F2` application canvas.

---

## 3. Typography

### 3.1 Typographic Roles

1. **Display & Editorial Headings**:
   - Primary: `Newsreader`, `Fraunces`, `Georgia`, serif
   - Role: Hero headings, document titles, primary section headers.
2. **Interface Sans**:
   - Primary: `DM Sans`, `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`, sans-serif
   - Role: Navigation, buttons, inputs, tooltips, dialogs, meta labels.
3. **Indic Script Fallbacks**:
   - Hindi / Marathi: `Noto Sans Devanagari`
   - Punjabi: `Noto Sans Gurmukhi`
   - Bengali: `Noto Sans Bengali`
   - Gujarati: `Noto Sans Gujarati`
   - Kannada: `Noto Sans Kannada`
   - Malayalam: `Noto Sans Malayalam`
   - Tamil: `Noto Sans Tamil`
   - Telugu: `Noto Sans Telugu`

### 3.2 Type Scale

| Role | Desktop | Mobile | Weight | Line Height |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Display** | 48px (`text-4xl` / `text-5xl`) | 34px (`text-3xl`) | 500 / Medium | 1.15 |
| **Page Heading** | 30px (`text-3xl`) | 24px (`text-2xl`) | 600 / SemiBold | 1.25 |
| **Section Title** | 20px (`text-xl`) | 18px (`text-lg`) | 600 / SemiBold | 1.35 |
| **Subsection / Card Title** | 16px (`text-base`) | 15px (`text-sm`) | 600 / SemiBold | 1.4 |
| **Body (Interface)** | 14px (`text-sm`) | 14px (`text-sm`) | 400 / Regular | 1.5 |
| **Body (Document Canvas)** | 17px (`text-[17px]`) | 16px (`text-base`) | 400 / Regular | 1.65 |
| **Caption / Metadata** | 12px (`text-xs`) | 11px (`text-[11px]`) | 500 / Medium | 1.4 |
| **Micro / Status Chip** | 11px (`text-[11px]`) | 10px (`text-[10px]`) | 600 / SemiBold | 1.2 |

---

## 4. Spacing, Elevation & Radii

### 4.1 Spacing (4px base)
- `4px` (`gap-1`, `p-1`): Micro gaps between icon and text.
- `8px` (`gap-2`, `p-2`): Compact padding inside buttons, pills, chips.
- `12px` (`gap-3`, `p-3`): Standard padding in dropdown items, toolbars.
- `16px` (`gap-4`, `p-4`): Card gutters, input padding, modal headers.
- `24px` (`gap-6`, `p-6`): Card body padding, section separations.
- `32px` (`gap-8`, `p-8`): Large section margins.
- `48px` - `64px`: Page top gutters and hero spacing.

### 4.2 Border Radius Hierarchy
- **Small Controls / Chips**: `6px` – `8px` (`rounded-md` / `rounded-lg`)
- **Buttons & Form Inputs**: `8px` – `10px` (`rounded-lg` / `rounded-xl`)
- **Cards & Dropdowns**: `12px` – `14px` (`rounded-xl` / `rounded-2xl`)
- **Modals & Dialogs**: `16px` – `20px` (`rounded-2xl`)
- **Document Sheet**: `6px` – `8px` (resembles real paper with crisp edges)
- **Status Pills**: `9999px` (`rounded-full`)

### 4.3 Elevation & Shadows
- **Paper Canvas**: `0 1px 3px rgba(37, 35, 31, 0.04), 0 8px 24px -4px rgba(37, 35, 31, 0.06)`
- **Dropdown & Flyout**: `0 4px 20px -2px rgba(37, 35, 31, 0.08), 0 0 1px rgba(37, 35, 31, 0.1)`
- **Modal Dialog**: `0 20px 48px -12px rgba(37, 35, 31, 0.16), 0 0 1px rgba(37, 35, 31, 0.12)`

---

## 5. Information Architecture & Navigation

```
┌────────────────────────────────────────────────────────────────────────┐
│ AppShell                                                               │
├──────────┬─────────────────────────────────────────────────────────────┤
│ Rail     │ TopBar: Case breadcrumb, Preferences, Status, New Case      │
│ (64px)   ├─────────────────────────────────────────────────────────────┤
│          │ Active View:                                                │
│ [New]    │  • Home / New Draft  (What would you like to write?)        │
│ [Docs]   │  • Editor Workspace  (Focused Document Canvas + Tools)      │
│ [Templ]  │  • Templates         (Categorized registry starting points) │
│ [Setts]  │  • Documents Library (Persisted user drafts)                │
│          │  • Settings          (Language, voice, appearance)          │
└──────────┴─────────────────────────────────────────────────────────────┘
```

- **Desktop**: Left navigation rail (64px wide), dark ink icon treatments with warm hover states and active indicators.
- **Mobile**: Fixed bottom navigation bar with easy touch targets (height 60px) and safe area padding.

---

## 6. ASCII Wireframes

### 6.1 Home Screen ("What would you like to write?")
```
┌────┬──────────────────────────────────────────────────────────────┐
│    │ munshi (मु)                       English (IN)  New Draft     │
│ ── ┼──────────────────────────────────────────────────────────────┤
│    │                                                              │
│ N  │                 What would you like to write?                │
│ E  │         Start with a thought, a voice note, or a document.   │
│ W  │                                                              │
│    │     ┌──────────────────────────────────────────────────┐     │
│ D  │     │ Describe what you need. Don't worry about wording│     │
│ O  │     │ "Internet disconnected for 5 days, want refund"  │     │
│ C  │     │                                                  │     │
│ S  │     ├──────────────────────────────────────────────────┤     │
│    │     │ [🎤 Speak]  [📎 Upload document]  [📄 Blank]     │     │
│ T  │     │                                [Continue →]      │     │
│ M  │     └──────────────────────────────────────────────────┘     │
│ P  │                                                              │
│    │     Choose a starting point                                  │
│ S  │     [Official Letter] [Complaint] [Email] [Creative] [More]  │
│ E  │                                                              │
│ T  │     Recent documents                                         │
│    │     ───────────────────────────────────────────────────      │
│    │     Broadband Outage Complaint        Official letter  2h ago│
│    │     Leave Application                 Workplace email  Yday  │
└────┴──────────────────────────────────────────────────────────────┘
```

### 6.2 Focused Document Editor
```
┌────┬──────────────────────────────────────────────────────────────┐
│    │ ← Back   Broadband Outage Complaint   • Saved  [Export ▾]     │
│ ── ┼──────────────────────────────────────────────────────────────┤
│    │ [Style ▾] [B] [I] [List] [Tone: Firm ▾] [Lang: HI ▾] [Undo]   │
│ N  ├──────────────────────────────────────────────────────────────┤
│    │                        DOCUMENT CANVAS                       │
│ D  │              ┌─────────────────────────────────┐             │
│    │              │ To:                             │             │
│ T  │              │ The General Manager             │             │
│    │              │ Bharat Sanchar Nigam Limited    │             │
│ S  │              │                                 │             │
│    │              │ Subject: Restoration of Service │             │
│    │              │                                 │             │
│    │              │ Respected Sir/Madam,            │             │
│    │              │ I am writing to register an ... │             │
│    │              │                                 │             │
│    │              │ [Citation: Speech #1]           │             │
│    │              └─────────────────────────────────┘             │
│    ├──────────────────────────────────────────────────────────────┤
│    │ Refine with Munshi: [Make formal] [Shorten] [Improve] [Speak]│
└────┴──────────────────────────────────────────────────────────────┘
```

---

## 7. Component Guidelines & States

### 7.1 Buttons
- **Primary**: Background `#25231F`, text `#FFFFFF`, hover `#3D3A34`, active scale `0.98`.
- **Secondary / Outline**: Background `#FFFFFF`, border `#E7E3DC`, text `#25231F`, hover `#F7F6F2`.
- **Accent (Rare/Special)**: Background `#B66B45`, text `#FFFFFF`, hover `#8B4F35`.
- **Ghost**: Background `transparent`, hover `#F0EFEA`, text `#25231F`.
- **Destructive**: Background `#B84B43`, text `#FFFFFF`, hover `#983E37`.

### 7.2 Form Inputs & Textareas
- Border: `1px solid #E7E3DC`, background `#FFFFFF`.
- Focus: Border `#8B4F35`, ring `2px solid rgba(182, 107, 69, 0.15)`.
- Placeholder: `#77736D` (subtle but legible).

### 7.3 Voice Recording State
- Idle: Clear microphone icon with label `Speak`.
- Recording: Terracotta pill `#B66B45`, pulse indicator, live waveform / volume bar, elapsed timer `00:14`, clear `Stop` button.
- Processing: Spinner with label `Transcribing audio...`.

### 7.4 Document Upload & OCR
- Idle: Dotted border `#E7E3DC`, upload icon, drag-and-drop prompt.
- Status stages: `Uploading` → `Reading document` → `Extracting information` → `Ready`.
- Error: Clear message with retry button.

### 7.5 Document Canvas & EditableBlock
- Pure white `#FFFFFF` A4-styled page.
- In-place block editing: Clicking any block activates an inline autosizing editor with subtle indicator.
- Grounding provenance: Small unobtrusive citation chips indicating verified facts vs. unverified warnings.

---

## 8. Design Do's and Don'ts

| Do | Don't |
| :--- | :--- |
| **Keep the document page centered and prominent.** | Don't squeeze the document into a small preview beside a giant chat window. |
| **Use warm neutral surfaces (`#F7F6F2`).** | Don't use cold blue-gray dashboard backgrounds. |
| **Use terracotta `#B66B45` deliberately for key moments.** | Don't turn every button, badge, and border terracotta. |
| **Use Newsreader serif for titles and DM Sans for interface.** | Don't mix 4 different fonts or use novelty display fonts. |
| **Render Indic scripts with dedicated Noto Sans fonts.** | Don't fallback to unoptimized system fonts for Indian scripts. |
| **Display genuine saved documents or a clean empty state.** | Don't show hardcoded fake documents. |
| **Explain AI diffs clearly with word-level additions/deletions.** | Don't overwrite user edits without an undo trail. |
| **Keep print stylesheet pristine (only paper content prints).** | Don't print UI chrome, navigation, buttons, or toolbars. |
