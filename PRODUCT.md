# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Munshi serves two distinct user profiles operating within India's civic, legal, and bureaucratic ecosystem:

1. **First-time, non-technical Indian citizens**: Parents drafting school/college fee concession or admission requests, senior citizens resolving pension or municipal water/sanitation grievances, and local shopkeepers/merchants disputing unauthorized bank debits or utility overcharges. They are voice-first, speak spontaneously in regional mother tongues (Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Odia, Punjabi), possess little familiarity with formal English drafting conventions or bureaucratic jargon, and require an approachable, anxiety-free experience without intimidating legal terminology.
2. **Repeat power users and civic facilitators**: College students applying for official transcripts, working professionals drafting formal resignations and administrative notices, resident welfare association (RWA) secretaries lodging municipal complaints, and legal/RTI activists. They attach utility bills, receipts, and screenshots, demand verbatim fact verification, inspect side-by-side bilingual diffs and source evidence drawers, edit blocks in-place, refine drafts via voice/text commands, and export or print court-ready documents.

## Product Purpose

Munshi (मुंशी — the traditional, trusted scribe of the court and merchant house) bridges India's linguistic, technical, and bureaucratic divide. The product transforms spontaneous spoken thoughts, unpolished voice notes, rough typed scribbles, and photographed paper bills into publication-grade, legally grounded letters, RTI applications, consumer grievances, and formal correspondence across Indian languages and English.

Success means any citizen, regardless of formal English fluency or typing ability, can speak their grievance in their native tongue and hold a verified, properly addressed, and formatted document ready for signature or delivery within two minutes.

## Positioning

Munshi is an **independent, sovereign formal writing studio** built for fact fidelity and linguistic autonomy. Unlike generic LLM chat assistants that hallucinate citations, invent fictional contact emails, and produce synthetic corporate copy:

- **Decoupled Linguistic Engine**: Dictation language, editor command language, document language, tone, and layout are strictly independent. A citizen can dictate in conversational Gujarati, produce a formal English grievance letter, inspect a parallel Gujarati companion translation line-by-line, and speak refinement commands in English, Hindi, or Gujarati inside the editor pill.
- **Zero Hallucination & Fact Grounding**: For legal and civic filings (`strict` and `facts` policies), assertions, dates, monetary amounts, and account numbers are bound to recorded speech or OCR-extracted text. Missing mandatory details render as explicit inline `[ placeholder ]` slots, and `UnfilledSlotsModal` prompts before printing, downloading, or sending.
- **Rule R1 Contact Integrity**: Official nodal authority emails and phone numbers are never fabricated by an LLM. Contacts are extracted directly from user-uploaded bills or resolved through search restricted to verified institutional domains (`.gov.in`, `.nic.in`, `.ac.in`) with active DNS MX record verification and SSRF defense.
- **Client Sovereignty**: Outbound emails are never sent through a centralized third-party server. Ready-to-send drafts open in the user's local mail client (`mailto:`) or Gmail Web compose (`SendModal`), keeping credentials and private communications on the user's device.

## Operating Context

- **Modes**: **Operate** (task execution, pre-draft consultation, voice/text command refinement, in-place block editing) + **Read** (calm inspection, bilingual companion verification, evidence audit, proofing).
- **Physical Environment**: Homes, cyber cafés, bank branches, municipal offices, and desk workstations across mobile phones and desktop screens.
- **Stationery Rituals**: The experience mirrors an Indian notary desk and judicial writing room: quiet matte desk surfaces, fountain pen inks, crisp A4 paper sheets (`#munshi-document-preview`), and clean administrative typography. It rejects generic chatbot bubbles, dark gaming consoles, and noisy marketing checklists.

## Capabilities and Constraints

- **Multilingual Speech-to-Text**: Powered by Sarvam `saaras:v3` across 11 Indian languages (English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu) plus `auto` detection. Home dictation respects the selected input language, while the editor command pill uses `'auto'` language detection so commands work seamlessly in any spoken language.
- **Vision & Document AI**: Sarvam Vision OCR supporting PDF, PNG, JPEG, and WebP documents with server-side validation and background status polling to extract account numbers, meter readings, billing cycles, and disputed amounts.
- **Pre-Draft Consultation & Understanding**: Sarvam LLM classifies intent and document type, extracts structured facts and evidence snippets, and runs a focused pre-draft consultation (`PreDraftConsultation.tsx`) for missing required facts with voice and TTS support.
- **Four Bespoke Document Layouts**: `letter` (bureaucratic hierarchy), `email` (clean headers and sign-offs), `prose` (structured sections), and `verse` (stanzas with line-break preservation).
- **Docked Refinement Pill with Live `ThinkingOrb` Status**: Non-blocking docked command pill (`FloatingCorrectionBar.tsx`) using `thinking-orbs` (`listening`, `searching`, `solving`, `composing`, `working`, `weaving`) with calm real-stage progress labels, `AbortController` / `Esc` cancellation, and live streaming updates directly onto the paper canvas.
- **Resizable Inspection Drawers**:
  - `VerifyTranslationDrawer`: On-demand companion translation in the user's spoken language for line-by-line verification.
  - `CaseEvidenceDrawer`: Side-by-side inspection of uploaded documents, OCR markdown, speech transcript segments, and citation links clicked directly from document blocks.
- **In-Place Live Editing, History & Export**: Content-editable blocks (`EditableBlock.tsx`), stateful Undo/Redo (`Ctrl+Z` / `Ctrl+Shift+Z`), `SideBySideEditor` revision diffing (`Ctrl+Shift+S`), TXT/PDF export, print stylesheet (`@media print`), and local document management (`DocumentsScreen.tsx`, `Sidebar.tsx`, pinning, and `Ctrl+K` search).
- **Technical & Security Constraints**:
  - No outbound mail credentials or SMTP relays on the server.
  - SSRF protection rejecting RFC 1918 private IPs, loopback, link-local, and cloud metadata endpoints.
  - Web platform built on Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS v4.
  - Local-first persistence using browser `localStorage` and `sessionStorage` with Zustand state hydration.

## Brand Commitments

- **Name**: Munshi (मुंशी).
- **Tone & Voice**: Calm, dignified, editorial, precise, and respectful. Speaks with the quiet authority of an experienced clerk.
- **Visual Identity**: Authentic Indian editorial and legal stationery studio. The document canvas stays visible and stable; desk chrome remains quiet and matte.
- **Design Guardrails**: No `<Sparkles>` icons in studio chrome or settings, grouped list layout in Settings, portal-rendered dropdowns, non-blocking inline `ThinkingOrb` progress, and non-destructive error retry callbacks instead of full-page reloads.

## Evidence on Hand

- **Test Suite**: 24 pure logic tests (`tests/pure-logic.test.ts`), 10 API integration tests (`tests/api-integration.test.ts`), and 20 frontend tests (`tests/frontend.test.ts`) validating contracts, grounding policies, language registries, diff engines, draft lifecycle, i18n coverage, and SSRF defenses.
- **Configuration & Registries**:
  - 11 Indian language definitions with script fallbacks and STT/TTS routing (`src/config/languages.ts`).
  - 6 writing categories and 24 document type definitions (23 specialized schemas + custom builder in `src/config/doctypes.ts`).
  - 17 formal and creative tone definitions with category-level rules (`src/config/tones.ts`).
  - Full UI translation catalogs across 11 languages (`src/messages/`).
- **Visual Artifacts**:
  - Demonstration assets in `public/assets/munshi-live-dictation.jpg` and `public/assets/munshi-draft-letter.jpg`.

## Product Principles

1. **The Document is the Product**: The document sheet is the sacred deliverable. AI acts as a quiet scribe behind it, keeping the sheet visible during live edits and rewrites.
2. **Mother Tongue Sovereignty**: Spoken language, command language, and output document language are decoupled, with on-demand companion verification.
3. **Provable Fact Grounding**: Critical assertions trace to spoken segments or attached paperwork, with missing facts surfaced transparently as inline blank slots.
4. **Quiet Editorial Restraint**: Respect the citizen's cognitive bandwidth. Never show overwhelming raw chain-of-thought logs, fake rotating loading slogans, or disruptive full-screen overlays during document edits.
5. **Universal Ergonomics**: Equal support for voice-first non-technical elders and keyboard-first power users.

## Accessibility & Inclusion

- **Indic Script Typography**: Line-height `1.8` (`leading-[1.8]`) with `tracking-normal` on Indic documents across Devanagari, Gujarati, Bengali, Gurmukhi, Kannada, Malayalam, Odia, Tamil, and Telugu so upper and lower vowel signs are never clipped.
- **Full Keyboard Navigation**: Shortcuts covering navigation (`Ctrl+1`, `Ctrl+2`, `1–5`, `Ctrl+B`, `Ctrl+K`, `Ctrl+Shift+D`, `?`, `Esc`), voice dictation (`Ctrl+Shift+M` / `Ctrl+M`), submission (`Ctrl+Enter`), and editor actions (`Ctrl+S`, `Ctrl+Z`, `Ctrl+Shift+Z`, `Ctrl+Shift+S`, `Ctrl+Shift+E`, `Ctrl+Shift+V`, `Ctrl+P`).
- **Reduced Motion & Assistive Semantics**: `ThinkingOrb` and progress indicators respect `prefers-reduced-motion`, interactive controls carry ARIA roles/labels, and dropdowns render via Portal into `document.body`.
