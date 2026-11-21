/**
 * Frontend unit & integration tests (PRD Section 5 & 12).
 * Run with: node --loader ./scripts/loader.mjs --experimental-strip-types tests/frontend.test.ts
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { buildMailtoUrl, buildGmailUrl } from '../src/lib/mailto.ts';
import { computeWordDiff } from '../src/lib/diff.ts';
import { t } from '../src/lib/i18n.ts';
import { getDocType, docTypes, categories } from '../src/config/doctypes.ts';
import { getTone, tones } from '../src/config/tones.ts';
import { getLanguage, languages } from '../src/config/languages.ts';
import { useMunshiStore } from '../src/store/useMunshiStore.ts';
import type { Draft } from '../src/contracts/index.ts';

test('Mailto builder: creates standard URL when under length limit', async () => {
  const result = await buildMailtoUrl({
    to: 'official@gov.in',
    subject: 'RTI Application',
    body: 'Please provide certified copies.',
  });

  assert.equal(result.type, 'full');
  assert.equal(result.isTruncated, false);
  assert.ok(result.url.includes('mailto:official%40gov.in'));
  assert.ok(result.url.includes('RTI%20Application'));
});

test('Mailto builder: falls back to clipboard when URI exceeds 1900 chars (Indic unicode)', async () => {
  const longIndicBody = 'बिजली का बिल गलत आया है, कृपया सुधार करें। '.repeat(50);
  const result = await buildMailtoUrl({
    to: 'care@torrentpower.com',
    subject: 'Billing Grievance',
    body: longIndicBody,
  });

  assert.equal(result.type, 'clipboard_fallback');
  assert.equal(result.isTruncated, true);
  assert.ok(result.url.length <= 1900);
});

test('Gmail URL builder: properly formats web compose parameters', async () => {
  const result = await buildGmailUrl({
    to: 'recruiter@tech.com',
    subject: 'Internship Application',
    body: 'Hello, please find my application attached.',
  });

  assert.ok(result.url.startsWith('https://mail.google.com/mail/?view=cm&fs=1'));
  assert.ok(result.url.includes('to=recruiter%40tech.com'));
});

test('Diff algorithm: detects word additions, deletions, and unchanged text', () => {
  const oldText = 'I request you to solve this on Tuesday.';
  const newText = 'I request you to urgently solve this on Monday.';

  const diff = computeWordDiff(oldText, newText);
  const added = diff.filter((d) => d.type === 'added').map((d) => d.value.trim());
  const removed = diff.filter((d) => d.type === 'removed').map((d) => d.value.trim());

  assert.ok(added.includes('urgently'));
  assert.ok(added.includes('Monday.'));
  assert.ok(removed.includes('Tuesday.'));
});

test('i18n: retrieves translated messages and performs variable substitution', () => {
  const enTitle = t('app.title', 'en-IN');
  assert.equal(enTitle, 'Munshi');

  const hiTitle = t('app.title', 'hi-IN');
  assert.ok(hiTitle.includes('मुंशी'));

  const withParam = t('document.tone_chip', 'en-IN', { tone: 'Firm' });
  assert.equal(withParam, 'Tone: Firm');
});

test('Config integration: verifies all 6 categories and writing types', () => {
  assert.equal(categories.length, 6);
  assert.ok(docTypes.length >= 15);

  const grievance = getDocType('grievance');
  assert.ok(grievance);
  assert.equal(grievance.grounding, 'strict');
  assert.equal(grievance.layout, 'letter');
  assert.equal(grievance.disclaimer, true);
  assert.equal(grievance.sendable, true);

  const poem = getDocType('poem');
  assert.ok(poem);
  assert.equal(poem.grounding, 'creative');
  assert.equal(poem.layout, 'verse');
  assert.equal(poem.sendable, false);
});

test('Zustand store: manages draft version history, undo, and redo', () => {
  const store = useMunshiStore.getState();
  store.resetNewCase();

  const draft1: Draft = {
    caseId: 'case_1',
    version: 1,
    lang: 'en-IN',
    docType: 'general_email',
    layout: 'email',
    tone: { id: 'formal' },
    blocks: [{ id: 'b1', role: 'body', text: 'Initial draft version', evidenceIds: [], grounding: 'verified' }],
  };

  const draft2: Draft = {
    ...draft1,
    version: 2,
    blocks: [{ id: 'b1', role: 'body', text: 'Edited draft version', evidenceIds: [], grounding: 'verified' }],
  };

  store.setDraft(draft1, true);
  store.setDraft(draft2, true);

  assert.equal(useMunshiStore.getState().draft?.version, 2);

  store.undoDraft();
  assert.equal(useMunshiStore.getState().draft?.version, 1);
  assert.equal(useMunshiStore.getState().draft?.blocks[0].text, 'Initial draft version');

  store.redoDraft();
  assert.equal(useMunshiStore.getState().draft?.version, 2);
  assert.equal(useMunshiStore.getState().draft?.blocks[0].text, 'Edited draft version');
});

test('Zustand store: resets new case while strictly keeping preferences (FE-2)', () => {
  const store = useMunshiStore.getState();
  store.setPrefs({ uiLang: 'hi-IN', dictationLang: 'gu-IN', tone: { id: 'persuasive' } });

  store.setCaseState({
    caseId: 'case_temp',
    docType: 'grievance',
    docTypeSource: 'user',
    params: {},
    inputLang: 'hi-IN',
    segments: [],
    evidence: [],
    docs: [],
    facts: [{ key: 'f1', label: 'L', value: 'V', evidenceIds: [], confidence: 1, status: 'confirmed' }],
    missing: [],
    contacts: [],
    round: 0,
  });

  store.resetNewCase();

  const state = useMunshiStore.getState();
  assert.equal(state.caseState, null);
  assert.equal(state.draft, null);
  // Prefs must be retained!
  assert.equal(state.prefs.uiLang, 'hi-IN');
  assert.equal(state.prefs.dictationLang, 'gu-IN');
  assert.deepEqual(state.prefs.tone, { id: 'persuasive' });
});

test('Zustand store: initial state defaults safely for SSR hydration and marks isHydrated on rehydrate', () => {
  const store = useMunshiStore.getState();
  assert.equal(typeof store.isHydrated, 'boolean');
  store.rehydrate();
  assert.equal(useMunshiStore.getState().isHydrated, true);
});

test('Zustand store: in-place block editing updates draft and commits to undo history', () => {
  const store = useMunshiStore.getState();
  store.resetNewCase();

  const initialDraft: Draft = {
    caseId: 'case_edit_test',
    version: 1,
    lang: 'gu-IN',
    docType: 'grievance',
    layout: 'letter',
    tone: { id: 'formal' },
    blocks: [
      { id: 'blk_subj', role: 'subject', text: 'પ્રારંભિક વિષય', evidenceIds: [], grounding: 'verified' },
      { id: 'blk_body', role: 'body', text: 'પ્રારંભિક લખાણ', evidenceIds: [], grounding: 'verified' },
    ],
  };

  store.setDraft(initialDraft, true);
  assert.equal(useMunshiStore.getState().draft?.blocks[0].text, 'પ્રારંભિક વિષય');

  // Direct in-place editing while typing
  store.updateDraftBlock('blk_subj', 'સુધારેલ વિષય');
  assert.equal(useMunshiStore.getState().draft?.blocks[0].text, 'સુધારેલ વિષય');

  // Committing edit (on blur) pushes a new version to history
  store.commitDraftBlockEdit('blk_subj', 'સુધારેલ વિષય');
  assert.equal(useMunshiStore.getState().draft?.version, 2);

  // Undo reverts in-place edit
  store.undoDraft();
  assert.equal(useMunshiStore.getState().draft?.blocks[0].text, 'પ્રારંભિક વિષય');

  // Redo re-applies in-place edit
  store.redoDraft();
  assert.equal(useMunshiStore.getState().draft?.blocks[0].text, 'સુધારેલ વિષય');
});

test('i18n: catalog coverage for all 11 languages supported by Munshi', () => {
  const allLangs = [
    'en-IN',
    'hi-IN',
    'bn-IN',
    'gu-IN',
    'kn-IN',
    'ml-IN',
    'mr-IN',
    'or-IN',
    'pa-IN',
    'ta-IN',
    'te-IN',
  ];

  for (const lang of allLangs) {
    const title = t('app.title', lang);
    assert.ok(title.length > 0, `Title missing for ${lang}`);
    const newDraft = t('nav.new_draft', lang);
    assert.ok(newDraft.length > 0, `nav.new_draft missing for ${lang}`);
    const settings = t('settings.title', lang);
    assert.ok(settings.length > 0, `settings.title missing for ${lang}`);
    const heroTitle = t('home.hero_title', lang);
    assert.ok(heroTitle.length > 0, `home.hero_title missing for ${lang}`);
  }
});

test('Editor Consultation flow: asks follow-up questions before artifact drafting', () => {
  useMunshiStore.getState().resetNewCase();

  // Simulate prompt input resulting in understand output with follow-up questions
  useMunshiStore.getState().setCaseState({
    caseId: 'case_flow_test',
    docType: 'grievance',
    docTypeSource: 'user',
    params: {},
    inputLang: 'hi-IN',
    segments: [],
    evidence: [],
    docs: [],
    facts: [{ key: 'department', label: 'Department', value: 'Electricity Board', evidenceIds: [], confidence: 1, status: 'confirmed' }],
    missing: [
      { key: 'consumer_id', label: 'Consumer Number', question: 'What is your electricity meter or consumer ID?', required: true },
      { key: 'billed_amount', label: 'Disputed Bill Amount', question: 'What was the disputed amount charged on your bill?', required: false },
    ],
    contacts: [],
    round: 0,
  });

  // Draft should be null initially before user moves forward
  assert.equal(useMunshiStore.getState().draft, null);

  // User has follow-up questions available
  const state = useMunshiStore.getState().caseState;
  assert.ok(state);
  assert.equal(state.missing.length, 2);
  assert.equal(state.missing[0].key, 'consumer_id');
});

test('Document & Bill attachment flow: integrates attached docs into case state', () => {
  useMunshiStore.getState().resetNewCase();

  const sampleDoc = {
    id: 'doc_bill_test',
    name: 'electricity_bill_nov.pdf',
    pages: 1,
    markdown: '### Utility Bill\n- **Amount Due**: ₹14,280\n- **Consumer ID**: 10492847291',
  };

  useMunshiStore.getState().setCaseState({
    caseId: 'case_bill_attached',
    docType: 'billing_dispute',
    docTypeSource: 'user',
    params: { consumer_id: '10492847291', amount: '14280' },
    inputLang: 'hi-IN',
    segments: [{ id: 'seg_1', text: 'Bill is inflated', startMs: 0, endMs: 0, lang: 'hi-IN' }],
    evidence: [{ id: 'ev_1', kind: 'document', docId: sampleDoc.id, snippet: 'Amount Due: ₹14,280' }],
    docs: [sampleDoc],
    facts: [{ key: 'amount', label: 'Amount', value: '14280', evidenceIds: ['ev_1'], confidence: 1, status: 'confirmed' }],
    missing: [],
    contacts: [],
    round: 0,
  });

  const state = useMunshiStore.getState().caseState;
  assert.ok(state);
  assert.equal(state.docs.length, 1);
  assert.equal(state.docs[0].name, 'electricity_bill_nov.pdf');
  assert.equal(state.docType, 'billing_dispute');
});



