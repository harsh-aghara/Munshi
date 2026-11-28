/**
 * Drafting engine and streaming generator (BE-12, BE-13).
 */
import { callSarvamLlm } from './sarvam/llm';
import { translateText, checkScriptMismatch } from './sarvam/translate';
import {
  buildDraftPrompt,
  DraftLlmOutputSchema,
  type DraftLlmOutput,
} from './prompts/draft';
import {
  type BlockRole,
  type Draft,
  type DraftBlock,
  type DraftRequest,
  type DraftEvent,
  BlockRoleSchema,
} from '@/contracts';
import { getDocType } from '@/config/doctypes';
import { verifyBlockGrounding, ensureDisclaimerBlock } from './grounding';

function extractStreamingBlockRole(jsonBuffer: string): {
  role?: BlockRole;
  blockCount: number;
} | null {
  const roleMatches = Array.from(jsonBuffer.matchAll(/"role"\s*:\s*"([^"]+)"/g));
  if (roleMatches.length === 0) return null;

  const lastRoleRaw = roleMatches[roleMatches.length - 1]?.[1];
  const parsedRole = BlockRoleSchema.safeParse(lastRoleRaw);
  return {
    role: parsedRole.success ? parsedRole.data : undefined,
    blockCount: roleMatches.length,
  };
}

export async function streamGenerateDraft(
  request: DraftRequest,
  onEvent: (event: DraftEvent) => void,
  signal?: AbortSignal,
): Promise<{
  draft: Draft;
  changedBlockIds?: string[];
  events: DraftEvent[];
}> {
  const {
    case: caseState,
    letterLang,
    tone,
    params,
    today,
    mode,
    instruction,
    toneChange,
    currentDraft,
  } = request;

  const docDef = getDocType(caseState.docType);
  const layout = caseState.customDef?.layout || docDef?.layout || 'letter';
  const groundingPolicy = docDef?.grounding || 'facts';
  const needsDisclaimer = Boolean(docDef?.disclaimer);

  // Build prompts
  const { systemPrompt, userPrompt } = buildDraftPrompt({
    caseState,
    letterLang,
    tone,
    params,
    today,
    mode,
    instruction,
    toneChange,
    currentDraft,
  });

  onEvent({ type: 'stage', stage: 'planning' });

  let lastStageKey = '';
  const llmResult = await callSarvamLlm<DraftLlmOutput>({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    schema: DraftLlmOutputSchema,
    temperature: groundingPolicy === 'creative' ? 0.7 : 0.2,
    signal,
    onPlanning: () => {
      onEvent({ type: 'stage', stage: 'planning' });
    },
    onContentDelta: (_delta, fullContent) => {
      const progress = extractStreamingBlockRole(fullContent);
      const key = progress
        ? `${progress.blockCount}:${progress.role || ''}`
        : 'drafting';
      if (key !== lastStageKey) {
        lastStageKey = key;
        onEvent({
          type: 'stage',
          stage: 'drafting',
          role: progress?.role,
        });
      }
    },
  });

  const contactText = (caseState.contacts || [])
    .map((c) => `${c.label} ${c.email} ${c.snippet}`)
    .join(' ');
  const recipientText = caseState.recipientHint
    ? `${caseState.recipientHint.org} ${caseState.recipientHint.dept || ''} ${caseState.recipientHint.location || ''}`
    : '';
  const sourceText = `${caseState.segments.map((s) => s.text).join(' ')} ${caseState.docs.map((d) => d.markdown).join(' ')} ${contactText} ${recipientText}`;
  const userFactValues = caseState.facts.map((f) => f.value);

  // Assemble and verify draft blocks, streaming each block as it completes
  const blocks: DraftBlock[] = [];
  const events: DraftEvent[] = [];
  const changedBlockIds: string[] = [];

  for (let i = 0; i < llmResult.blocks.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const rawBlock = llmResult.blocks[i];
    onEvent({ type: 'stage', stage: 'verifying', role: rawBlock.role });
    const blockId = `blk_${Date.now()}_${i + 1}`;

    // Link evidence if snippet was returned
    const evidenceIds: string[] = [];
    if (rawBlock.evidenceSnippet) {
      const matchingEv = caseState.evidence.find(
        (e) =>
          e.snippet.toLowerCase() ===
          rawBlock.evidenceSnippet?.toLowerCase().trim(),
      );
      if (matchingEv) {
        evidenceIds.push(matchingEv.id);
      }
    }

    let blockText = rawBlock.text;
    const scriptMismatch = checkScriptMismatch(blockText, letterLang);
    if (scriptMismatch.hasMismatch) {
      try {
        blockText = await translateText(
          blockText,
          scriptMismatch.detectedLang || 'auto',
          letterLang,
        );
      } catch (err) {
        console.warn(`Auto-translation for block ${i + 1} script mismatch failed`, err);
      }
    }

    const candidateBlock: DraftBlock = {
      id: blockId,
      role: rawBlock.role,
      text: blockText,
      evidenceIds,
      grounding: 'verified',
    };

    // Apply grounding verification
    candidateBlock.grounding = verifyBlockGrounding(
      candidateBlock,
      groundingPolicy,
      sourceText,
      userFactValues,
    );

    blocks.push(candidateBlock);
    changedBlockIds.push(blockId);

    const blockEv: DraftEvent = {
      type: 'block',
      block: candidateBlock,
    };
    events.push(blockEv);
    onEvent(blockEv);
  }

  // Ensure disclaimer block if applicable (BE-13: legal-style types always carry disclaimer, locked)
  const finalBlocks = ensureDisclaimerBlock(blocks, needsDisclaimer);

  const newVersion = (currentDraft?.version ?? 0) + 1;
  const finalDraft: Draft = {
    caseId: caseState.caseId,
    version: newVersion,
    lang: letterLang,
    docType: caseState.docType,
    layout,
    tone: toneChange || tone,
    blocks: finalBlocks,
  };

  const doneEv: DraftEvent = {
    type: 'done',
    draft: finalDraft,
    changedBlockIds,
  };
  events.push(doneEv);
  onEvent(doneEv);

  return {
    draft: finalDraft,
    changedBlockIds,
    events,
  };
}

export async function generateDraft(request: DraftRequest): Promise<{
  draft: Draft;
  changedBlockIds?: string[];
  events: DraftEvent[];
}> {
  return streamGenerateDraft(request, () => {});
}
