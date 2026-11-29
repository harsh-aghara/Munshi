import { MunshiApiClient } from '@/lib/api-client';
import { getDocTypeById } from '@/config/doctypes';
import type {
  BlockRole,
  CaseState,
  Draft,
  DraftBlock,
  DraftEvent,
  ToneChoice,
  UserProfileContract,
} from '@/contracts';
import type { EditorActivity, EditorOrbState } from '@/store/useMunshiStore';

export function resolveLetterLang(letterLangPref: string, inputLang?: string): string {
  return letterLangPref === 'same' ? inputLang || 'en-IN' : letterLangPref;
}

export function createInitialDraftSnapshot(
  caseState: CaseState,
  letterLang: string,
  tone: ToneChoice = { id: 'formal' },
): Draft {
  const docDef = getDocTypeById(caseState.docType);
  return {
    caseId: caseState.caseId,
    version: 1,
    lang: letterLang,
    docType: caseState.docType,
    layout: caseState.customDef?.layout || docDef?.layout || 'letter',
    tone,
    blocks: [],
  };
}

const ROLE_LABELS: Record<BlockRole, string> = {
  sender: 'sender details',
  date: 'date',
  recipient: 'recipient',
  subject: 'subject',
  salutation: 'salutation',
  title: 'title',
  heading: 'heading',
  body: 'body',
  stanza: 'stanza',
  closing: 'closing',
  enclosures: 'enclosures',
  disclaimer: 'notice',
};

function formatRole(role?: BlockRole): string {
  return role ? ROLE_LABELS[role] || role : 'document';
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError') ||
    (typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: string }).name === 'AbortError')
  );
}

export async function runDraftStreamWithActivity(options: {
  payload: {
    case: CaseState;
    letterLang: string;
    tone: ToneChoice;
    params: Record<string, string | number | boolean>;
    today: string;
    mode?: 'rewrite';
    instruction?: string;
    toneChange?: ToneChoice;
    currentDraft?: Draft;
    senderProfile?: Partial<UserProfileContract>;
  };
  snapshotDraft?: Draft | null;
  initialOrbState?: EditorOrbState;
  initialText: string;
  controller: AbortController;
  setDraft: (draft: Draft | null, addToHistory?: boolean) => void;
  setEditorActivity: (activity: EditorActivity | null) => void;
}): Promise<{ draft?: Draft; aborted: boolean }> {
  const {
    payload,
    snapshotDraft,
    initialOrbState = 'solving',
    initialText,
    controller,
    setDraft,
    setEditorActivity,
  } = options;

  const cancel = () => controller.abort();
  setEditorActivity({ orbState: initialOrbState, text: initialText, cancel });

  const streamedBlocks: DraftBlock[] = [];

  try {
    const finalDraft = await MunshiApiClient.streamDraft(
      payload,
      (event: DraftEvent) => {
        if (controller.signal.aborted) return;

        if (event.type === 'stage') {
          if (event.stage === 'planning') {
            setEditorActivity({
              orbState: 'solving',
              text: initialText,
              cancel,
            });
          } else if (event.stage === 'drafting') {
            setEditorActivity({
              orbState: 'composing',
              text: event.role
                ? `Drafting ${formatRole(event.role)}...`
                : 'Drafting document...',
              cancel,
            });
          } else if (event.stage === 'verifying') {
            setEditorActivity({
              orbState: 'working',
              text: event.role
                ? `Verifying ${formatRole(event.role)}...`
                : 'Verifying facts...',
              cancel,
            });
          }
        } else if (event.type === 'block') {
          streamedBlocks.push(event.block);
          if (snapshotDraft) {
            setDraft({ ...snapshotDraft, blocks: [...streamedBlocks] }, false);
          }
          setEditorActivity({
            orbState: 'composing',
            text: `Updating ${formatRole(event.block.role)}...`,
            cancel,
          });
        }
      },
      controller.signal,
    );

    return { draft: finalDraft, aborted: false };
  } catch (err) {
    if (controller.signal.aborted || isAbortError(err)) {
      if (snapshotDraft && streamedBlocks.length > 0) {
        setDraft(snapshotDraft, false);
      }
      return { aborted: true };
    }
    throw err;
  }
}

export async function runTranslateStreamWithActivity(options: {
  currentDraft: Draft;
  targetLang: string;
  initialText: string;
  controller: AbortController;
  setDraft: (draft: Draft | null, addToHistory?: boolean) => void;
  setEditorActivity: (activity: EditorActivity | null) => void;
}): Promise<{ draft?: Draft; aborted: boolean }> {
  const {
    currentDraft,
    targetLang,
    initialText,
    controller,
    setDraft,
    setEditorActivity,
  } = options;

  const cancel = () => controller.abort();
  setEditorActivity({ orbState: 'weaving', text: initialText, cancel });

  const workingBlocks = [...currentDraft.blocks];
  const total = workingBlocks.length;
  let translatedIndex = 0;

  try {
    const translated = await MunshiApiClient.translateDraft(
      currentDraft,
      targetLang,
      controller.signal,
      (event) => {
        if (controller.signal.aborted) return;

        if (event.type === 'block') {
          if (translatedIndex < workingBlocks.length) {
            workingBlocks[translatedIndex] = event.block;
          } else {
            workingBlocks.push(event.block);
          }
          translatedIndex += 1;

          setDraft(
            {
              ...currentDraft,
              lang: targetLang,
              blocks: [...workingBlocks],
            },
            false,
          );
          setEditorActivity({
            orbState: 'weaving',
            text: `Translating ${formatRole(event.block.role)} (${translatedIndex}/${total})...`,
            cancel,
          });
        }
      },
    );

    return { draft: translated, aborted: false };
  } catch (err) {
    if (controller.signal.aborted || isAbortError(err)) {
      if (translatedIndex > 0) {
        setDraft(currentDraft, false);
      }
      return { aborted: true };
    }
    throw err;
  }
}
