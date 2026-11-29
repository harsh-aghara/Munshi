/**
 * Prompt builders for drafting, editing, tone adjustment, and rewrites.
 */
import { buildToneInstruction } from './tone';
import {
  type CaseState,
  type Draft,
  type ToneChoice,
  type UserProfileContract,
  BlockRoleSchema,
} from '@/contracts';
import { getDocType } from '@/config/doctypes';
import { getLanguage } from '@/config/languages';
import {
  estimateTokens,
  fitTextToTokenBudget,
  getModelContextWindow,
} from '../text-budget';
import { buildBudgetedDocumentContext } from '../context/builder';
import { z } from 'zod';

export const DraftLlmOutputSchema = z.object({
  blocks: z.array(
    z.object({
      role: BlockRoleSchema,
      text: z.string(),
      evidenceSnippet: z.string().optional(),
    }),
  ),
});

export type DraftLlmOutput = z.infer<typeof DraftLlmOutputSchema>;

export function buildDraftPrompt(options: {
  caseState: CaseState;
  letterLang: string;
  tone: ToneChoice;
  params: Record<string, string | number | boolean>;
  today: string;
  mode?: 'rewrite';
  instruction?: string;
  toneChange?: ToneChoice;
  currentDraft?: Draft;
  docsContext?: string;
  senderProfile?: Partial<UserProfileContract>;
}): { systemPrompt: string; userPrompt: string } {
  const {
    caseState,
    letterLang,
    tone,
    params,
    today,
    mode,
    instruction,
    toneChange,
    currentDraft,
    docsContext,
    senderProfile,
  } = options;

  const docDef = getDocType(caseState.docType);
  const layout = caseState.customDef?.layout || docDef?.layout || 'letter';
  const skeleton = caseState.customDef?.skeleton || docDef?.skeleton || ['body'];

  const targetLangDef = getLanguage(letterLang);
  const targetLangLabel = targetLangDef
    ? `${targetLangDef.label} (${targetLangDef.nativeLabel})`
    : letterLang;
  const targetLangScript = targetLangDef?.script || 'Latin';

  const inputLangDef = getLanguage(caseState.inputLang);
  const inputLangLabel = inputLangDef
    ? `${inputLangDef.label} (${inputLangDef.nativeLabel})`
    : caseState.inputLang;

  const toneInstruction = buildToneInstruction({
    tone: toneChange || tone,
    docTypeId: caseState.docType,
    documentLang: letterLang,
  });

  const layoutRule =
    layout === 'email'
      ? "Layout 'email': output subject, salutation, body, closing; omit postal address headers."
      : layout === 'letter'
        ? "Layout 'letter': output sender, date, recipient, subject, salutation, body, closing, and enclosures as needed."
        : layout === 'verse'
          ? "Layout 'verse': output title, stanza blocks (preserving line breaks), and closing as needed."
          : "Layout 'prose': output title, heading, and body blocks.";

  const systemPrompt = `You are Munshi's Drafting Engine.

TARGET LANGUAGE: ${targetLangLabel} ("${letterLang}", ${targetLangScript} script).
Write EVERY block strictly in ${targetLangLabel} using ${targetLangScript} script, translating meaning from ${inputLangLabel} or source notes while keeping numbers, dates, IDs, and amounts exact.

CONFIGURATION:
- Type: "${caseState.docType}" | Layout: "${layout}" | Roles order: [${skeleton.join(', ')}] | Default Date (use unless user specifies another date): "${today}"
- ${layoutRule}
${toneInstruction}

RULES:
1. Document Voice (Never Echo Commands): Write strictly in the document's own finished, natural voice (e.g., first-person applicant/sender for letters/applications). Treat briefs, transcripts, and edit instructions strictly as directions ABOUT what to write or change—NEVER copy or paraphrase meta-commands (such as "should be updated to", "update X to Y", "change the date", "put X in enclosures", "write that...") into the prose. Integrate details organically into the right block (e.g., 'date', 'sender', 'recipient', 'subject', 'body', 'enclosures').
2. Grounding & Relevance: Rely only on established facts, source inputs, edit instructions, and verified contacts. Never invent phone numbers, emails, IDs, dates, or amounts, and include only details relevant to this document's purpose.
3. Recipient & Enclosures: Format recipient using only verified or explicitly stated organization, department, location, and contact details. Never copy or infer the recipient's city or address from the sender's residential address; omit unknown location lines. Include an 'enclosures' block only when documents are attached or explicitly referenced as enclosed.
4. Return ONLY valid JSON: { "blocks": [{ "role": string, "text": string, "evidenceSnippet"?: string }] }`;

  const userParts: string[] = [];

  if (instruction && currentDraft) {
    userParts.push(
      `TASK: APPLY THE EDIT INSTRUCTION BELOW TO THE CURRENT DRAFT IN ${targetLangLabel.toUpperCase()}.
- Edit only the blocks relevant to the instruction (e.g., update the 'date' block if a date is given, update 'sender'/'enclosures' directly, or rewrite affected sentences in 'body' in natural first-person prose).
- Preserve all locked blocks verbatim and keep unaffected blocks intact.`,
    );
    userParts.push(`USER EDIT INSTRUCTION (direction to follow, NOT prose to copy): "${instruction}"`);
    userParts.push(`CURRENT DRAFT TO EDIT (Target Language: ${targetLangLabel}):`);
    currentDraft.blocks.forEach((b) => {
      userParts.push(`- Role: ${b.role} (Locked: ${b.locked || false})\n  Text: "${b.text}"`);
    });
  } else if (toneChange && currentDraft) {
    userParts.push(
      `TASK: REGENERATE BODY BLOCKS ONLY IN THE NEW TONE IN ${targetLangLabel.toUpperCase()}. Keep non-body blocks and facts identical.`,
    );
    userParts.push(`CURRENT DRAFT:`);
    currentDraft.blocks.forEach((b) => {
      userParts.push(`- Role: ${b.role}\n  Text: "${b.text}"`);
    });
  } else {
    userParts.push(
      mode === 'rewrite'
        ? `TASK: REWRITE DRAFT ENTIRELY IN ${targetLangLabel.toUpperCase()} ("${letterLang}") FROM FACTS.`
        : `TASK: DRAFT NEW DOCUMENT ENTIRELY IN ${targetLangLabel.toUpperCase()} ("${letterLang}") FROM FACTS AND EVIDENCE.`,
    );
  }

  // Supply facts
  userParts.push(`ESTABLISHED FACTS (Translate meaning accurately into ${targetLangLabel}):`);
  if (caseState.facts.length === 0) {
    userParts.push(`(No structured facts extracted. Use user speech/brief.)`);
  } else {
    caseState.facts.forEach((f) => {
      userParts.push(`- ${f.label} (${f.key}): "${f.value}" (Status: ${f.status})`);
    });
  }

  // Supply user inputs / parameters
  if (Object.keys(params).length > 0) {
    userParts.push(`TYPE PARAMETERS:\n${JSON.stringify(params, null, 2)}`);
  }

  // Supply recipient and verified contacts
  if (caseState.recipientHint || (caseState.contacts && caseState.contacts.length > 0)) {
    const recipientDetails: string[] = ['RECIPIENT & VERIFIED CONTACT DETAILS:'];
    if (caseState.recipientHint) {
      recipientDetails.push(`- Official Organization / Office: "${caseState.recipientHint.org}"`);
      if (caseState.recipientHint.dept) recipientDetails.push(`- Department: "${caseState.recipientHint.dept}"`);
      if (caseState.recipientHint.location) recipientDetails.push(`- Location: "${caseState.recipientHint.location}"`);
    }
    if (caseState.contacts && caseState.contacts.length > 0) {
      recipientDetails.push(`- Verified Official Contacts:`);
      caseState.contacts.forEach((c) => {
        recipientDetails.push(`  * ${c.label}: ${c.email} (${c.trust})`);
      });
    }
    userParts.push(recipientDetails.join('\n'));
  }

  // Supply speech / document excerpts on initial/full rewrite (or when no structured facts exist)
  if (!(instruction && currentDraft && caseState.facts.length > 0)) {
    const segTextJoined = caseState.segments.map((s) => s.text.trim()).filter(Boolean).join('\n');
    const briefTrimmed = (caseState.customBrief || '').trim();
    const dedupedSpeech =
      segTextJoined && briefTrimmed && segTextJoined === briefTrimmed ? '' : segTextJoined;

    if (dedupedSpeech) {
      userParts.push(`USER SPEECH TRANSCRIPTS (Spoken in ${inputLangLabel}):\n"${dedupedSpeech}"`);
    }

    if (briefTrimmed) {
      userParts.push(`USER BRIEF: "${briefTrimmed}"`);
    }
  }

  if (senderProfile) {
    const profileLines = Object.entries(senderProfile)
      .filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
      .map(([k, val]) => `- ${k}: ${String(val).trim()}`);
    if (profileLines.length > 0) {
      userParts.push(
        `SENDER PROFILE (Use for 'sender' details only when writing for self and no other sender is specified):\n${profileLines.join('\n')}`,
      );
    }
  }

  const maxUserTokens = Math.max(
    2_000,
    getModelContextWindow() - 4_096 - 1_500 - estimateTokens(systemPrompt),
  );

  // Supply attached documents manifest (for enclosures) + budgeted attachment context
  if (caseState.docs && caseState.docs.length > 0) {
    const docList = caseState.docs
      .map((d) => `- ${d.name} (${d.pages} ${d.pages === 1 ? 'page' : 'pages'})`)
      .join('\n');
    userParts.push(
      `ATTACHED DOCUMENTS (List relevant attached items naturally in an 'enclosures' block in ${targetLangLabel} when appropriate):\n${docList}`,
    );

    const baseTokens = estimateTokens(userParts.join('\n\n'));
    const attachmentBudget = Math.max(400, maxUserTokens - baseTokens - 300);
    const resolvedDocsContext =
      docsContext !== undefined
        ? fitTextToTokenBudget(docsContext, attachmentBudget)
        : buildBudgetedDocumentContext({
            queryText: [
              instruction || '',
              caseState.customBrief || '',
              ...caseState.segments.map((s) => s.text),
            ]
              .filter(Boolean)
              .join(' '),
            docs: caseState.docs,
            tokenBudget: attachmentBudget,
          }).formattedContext;

    if (resolvedDocsContext) {
      userParts.push(`ATTACHMENT CONTEXT:\n${resolvedDocsContext}`);
    }
  }

  userParts.push(
    instruction && currentDraft
      ? `Apply the edit instruction cleanly to the draft blocks in ${targetLangLabel} using natural finished document prose (never echoing command phrasing) and return JSON.`
      : `Generate the complete draft blocks in ${targetLangLabel} now and return JSON.`,
  );

  return {
    systemPrompt,
    userPrompt: fitTextToTokenBudget(userParts.join('\n\n'), maxUserTokens),
  };
}
