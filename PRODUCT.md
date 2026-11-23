# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Munshi serves two distinct user profiles operating within India's civic, legal, and bureaucratic ecosystem:

1. **First-time, non-technical Indian citizens**: Parents drafting school/college fee concession or admission requests, senior citizens resolving pension or municipal water/sanitation grievances, and local shopkeepers/merchants disputing unauthorized bank debits or utility overcharges. They are voice-first, speak spontaneously in regional mother tongues (Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Odia, Punjabi), possess little familiarity with formal English drafting conventions or bureaucratic jargon, and require an approachable, anxiety-free experience without intimidating legal terminology.
2. **Repeat power users and civic facilitators**: College students applying for official transcripts, working professionals drafting formal resignations and administrative notices, resident welfare association (RWA) secretaries lodging municipal complaints, and legal/RTI activists. They attach utility bills, receipts, and speed-test screenshots, demand verbatim fact verification, inspect side-by-side bilingual diffs, edit blocks in-place, and directly export or print court-ready documents.

## Product Purpose

Munshi (मुंशी — the traditional, trusted scribe of the court and merchant house) bridges India's linguistic, technical, and bureaucratic divide. The product transforms spontaneous spoken thoughts, unpolished voice notes, rough typed scribbles, and photographed paper bills into publication-grade, legally compliant letters, RTI applications, consumer grievances, and formal correspondence across Indian languages and English.

Success means any citizen, regardless of formal English fluency or typing ability, can speak their grievance in their native tongue and hold a verified, indisputable, properly addressed, and formatted document ready for signature or delivery within two minutes.

## Positioning

Munshi is an **independent, sovereign formal writing studio** built for absolute fact fidelity and linguistic autonomy. Unlike generic LLM chat assistants that hallucinate citations, invent fictional contact emails, and produce synthetic, patronizing corporate copy:

- **Decoupled Linguistic Engine**: Dictation language, document language, tone, and layout are strictly independent. A citizen can dictate in conversational Gujarati and instantly produce a formal English High Court or Bank Grievance letter, complete with a parallel Gujarati companion document for mutual line-by-line verification.
- **Zero Hallucination & Fact Grounding**: For legal and civic filings (`strict` and `facts` policies), every assertion, date, monetary amount, and account number is bound to recorded speech or OCR-extracted text. Unverified foreign assertions are strictly flagged and quarantined.
- **Rule R1 Contact Integrity**: Official nodal authority emails and phone numbers are never fabricated by an LLM. Contacts are extracted directly from user-uploaded bills or resolved through search restricted to verified institutional domains (`.gov.in`, `.nic.in`, `.ac.in`) with active DNS MX record verification and SSRF defense.
- **Client Sovereignty**: Outbound emails are never sent through a centralized third-party server. Ready-to-send drafts open in the user's local mail client (`mailto:`) or Gmail Web compose, keeping credentials and private communications on the user's device.

## Operating Context

- **Modes**: **Operate** (task execution, structured capture, in-place document editing) + **Read** (calm inspection, cross-lingual review, proofing).
- **Physical Environment**: Homes, noisy cyber cafés, bank branches, municipal offices, and desk workstations on mobile phones and desktop computers.
- **Stationery Rituals**: The experience mirrors the dignified physical world of an Indian notary desk, stamp paper registry, and judicial writing room: unhurried desk surfaces, fountain pen inks, crisp unbleached bond paper sheets, and clean administrative typography. It emphatically rejects generic SaaS marketing aesthetics, dark gaming dashboards, or conversational chat bubble wrappers.

## Capabilities and Constraints

- **Multilingual Speech-to-Text**: Powered by Sarvam Saaras v3 with automated language detection across 11+ Indic languages (Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu, and Indian English), live audio level visualization, and robust micro-click filtering.
- **Vision & Document AI**: Sarvam Vision OCR supporting multi-page PDF, PNG, and JPEG documents (up to 10 pages) with server-side magic-byte validation and background status polling to extract account numbers, meter numbers, billing cycles, and disputed amounts.
- **Intelligent Understanding & Entity Extraction**: Sarvam-105B parses intent, classifies writing types, populates structured facts, and conducts pre-draft consultations strictly for mandatory missing facts.
- **Four Bespoke Document Layouts**: Letter (bureaucratic hierarchy), Email (clean headers and professional sign-offs), Prose (structured sections for representations), and Verse (stanzas with rhythm preservation for creative/cultural expressions).
- **Dual-Document Companion Canvas**: Real-time parallel rendering of the spoken mother-tongue document alongside the target formal document for immediate line-by-line cross-verification.
- **In-Place Live Editing & Diffing**: Native inline block editing across all languages, stateful Undo/Redo history, and word-level diff viewer.
- **Technical & Security Constraints**:
  - No outbound mail credentials or SMTP relays on the server.
  - SSRF protection rejecting RFC 1918 private IPs, loopback, link-local, and cloud metadata endpoints.
  - Web platform built on Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS v4.
  - Local-first persistence using browser localStorage with Zustand state hydration.

## Brand Commitments

- **Name**: Munshi (मुंशी).
- **Tone & Voice**: Calm, dignified, editorial, precise, and respectful. Speaks with the quiet authority of an experienced, patient legal clerk. Never flippant, patronizing, or overly conversational.
- **Visual Identity**: Authentic Indian editorial and legal stationery studio. The document canvas is the permanent center of gravity. Desk chrome remains quiet, matte, and neutral; the printable document sheet remains crisp and pristine.
- **Anti-Slop Commitments**: Absolute ban on AI sparkle icons (✨), marketing checklists in workspace screens, card-per-row settings, unanchored floating toasts, and decorative icons in labels.

## Evidence on Hand

- **Test Suite**: 24 pure logic tests (`tests/pure-logic.test.ts`), 10 API integration tests (`tests/api-integration.test.ts`), and 13 frontend tests (`tests/frontend.test.ts`) validating contracts, grounding policies, language registries, diff engines, and SSRF defenses.
- **Configuration & Registries**:
  - 11 Indian language definitions with script fallbacks and STT/TTS routing (`src/config/languages.ts`).
  - 6 writing categories and 20+ specialized document schemas (`src/config/doctypes.ts`).
  - 6 formal tone definitions with strict register rules (`src/config/tones.ts`).
  - Full translation catalogs across 11 languages (`src/messages/`).
- **Visual Artifacts**:
  - YouTube walkthrough demonstrating live Hindi speech transcription, OCR bill extraction, and formal English letter synthesis (`public/assets/munshi-live-dictation.jpg`, `public/assets/munshi-draft-letter.jpg`).

## Product Principles

1. **The Document is the Product**: The document sheet is the sacred deliverable. AI functions strictly as a background scribe. The interface is a stationery studio, never a chatbot dialogue or a feature card gallery.
2. **Mother Tongue Sovereignty**: Spoken language and output document language are completely decoupled. Citizens write with confidence because their mother tongue is displayed alongside the formal draft for transparent line-by-line verification.
3. **Provable Fact Grounding**: In civic, legal, and consumer affairs, an unverified assertion or fabricated phone number can invalidate a petition. Every critical assertion traces to spoken words or attached paperwork.
4. **Quiet Editorial Restraint**: Respect the citizen's cognitive bandwidth and the seriousness of their task. Eradicate hype, decorative animations, marketing badges, and unnecessary interruptions.
5. **Universal Ergonomics**: Seamlessly support both voice-first non-technical elders and keyboard-first power users with equal dignity, high-contrast legibility, and generous Indic typography.

## Accessibility & Inclusion

- **WCAG AA Compliance**: Minimum 4.5:1 contrast ratio across all text and surfaces in both light and dark modes.
- **Generous Indic Script Typography**: Line-heights set to minimum 1.65–1.8 for body and 1.35–1.45 for headings across Devanagari, Gujarati, Bengali, Gurmukhi, Tamil, Telugu, Kannada, and Malayalam to guarantee that upper vowel signs (shirorekha matras) and lower sub-base ligatures are never clipped.
- **Full Keyboard Navigation**: Complete operational parity via keyboard shortcuts (`Ctrl+B`, `Ctrl+Shift+D`, `Ctrl+Shift+S`, view selection `1-5`) and focus-visible indicators.
- **Screen Reader Support**: Meaningful ARIA roles on interactive blocks, native dialog semantics for modals, and portal-rendered popovers with collision flipping.
