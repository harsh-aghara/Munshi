/**
 * Command intent classification prompt builder and router.
 * Parses user voice or typed utterances into structured intents.
 */
import { tones } from '@/config/tones';
import { docTypes } from '@/config/doctypes';
import { languages } from '@/config/languages';
import {
  type CommandRequest,
  type CommandResult,
  ToneChoiceSchema,
  RecipientHintSchema,
} from '@/contracts';
import { callSarvamLlm } from './sarvam/llm';
import { z } from 'zod';

const CommandLlmOutputSchema = z.object({
  intent: z.enum([
    'EDIT',
    'TRANSLATE',
    'SET_TONE',
    'SET_DOCTYPE',
    'READ_ALOUD',
    'EXPORT',
    'SET_RECIPIENT',
    'SEND',
    'UNDO',
    'REDO',
    'UNKNOWN',
  ]),
  instruction: z.string().optional(),
  targetLang: z.string().optional(),
  tone: ToneChoiceSchema.optional(),
  docType: z.string().optional(),
  recipientHint: RecipientHintSchema.optional(),
});

type CommandLlmOutput = z.infer<typeof CommandLlmOutputSchema>;

export async function routeCommand(
  request: CommandRequest,
  options?: {
    signal?: AbortSignal;
  },
): Promise<CommandResult> {
  const { text, draft, case: caseState } = request;

  const toneCatalog = tones.map((t) => `${t.id} (${t.labelKey})`).join(', ');
  const docTypeCatalog = docTypes.map((d) => d.id).join(', ');
  const langCatalog = languages.map((l) => `${l.code} (${l.label})`).join(', ');

  const attachedDocNames = (caseState.docs || []).map((d) => d.name).filter(Boolean);
  const attachmentSummary =
    attachedDocNames.length > 0 ? `, attachments=[${attachedDocNames.join(', ')}]` : '';

  const systemPrompt = `You are Munshi's Command Router. Map the user's utterance to one structured JSON intent:
- EDIT: Revise wording, update fields (date, ID, sender, recipient, enclosures), or add/remove details; preserve ALL specifics from the utterance in "instruction" -> { "intent": "EDIT", "instruction": string }
- TRANSLATE: Translate draft to a language code -> { "intent": "TRANSLATE", "targetLang": string }
- SET_TONE: Adjust tone by catalog ID or custom description -> { "intent": "SET_TONE", "tone": { "id": string } | { "custom": string } }
- SET_DOCTYPE: Switch writing type -> { "intent": "SET_DOCTYPE", "docType": string }
- SET_RECIPIENT: Specify recipient name/designation/org/dept/location -> { "intent": "SET_RECIPIENT", "recipientHint": { "raw": string, "name"?: string, "designation"?: string, "org": string, "dept"?: string, "location"?: string } }
- READ_ALOUD: Play audio -> { "intent": "READ_ALOUD" }
- EXPORT: Download/export PDF -> { "intent": "EXPORT" }
- SEND: Open mail/send -> { "intent": "SEND" }
- UNDO / REDO -> { "intent": "UNDO" | "REDO" }
- UNKNOWN: Anything else -> { "intent": "UNKNOWN" }

Catalogs:
- Tones: ${toneCatalog}
- DocTypes: ${docTypeCatalog}
- Languages: ${langCatalog}
Context: lang=${draft.lang}, docType=${draft.docType}${attachmentSummary}
Return ONLY valid JSON matching the schema.`;

  try {
    const output = await callSarvamLlm<CommandLlmOutput>({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Command: "${text}"` },
      ],
      schema: CommandLlmOutputSchema,
      temperature: 0.1,
      signal: options?.signal,
    });

    switch (output.intent) {
      case 'EDIT':
        return {
          intent: 'EDIT',
          instruction: output.instruction || text,
        };
      case 'TRANSLATE':
        return {
          intent: 'TRANSLATE',
          targetLang: output.targetLang || draft.lang,
        };
      case 'SET_TONE':
        return {
          intent: 'SET_TONE',
          tone: output.tone || { id: 'formal' },
        };
      case 'SET_DOCTYPE':
        return {
          intent: 'SET_DOCTYPE',
          docType: output.docType || draft.docType,
        };
      case 'SET_RECIPIENT':
        return {
          intent: 'SET_RECIPIENT',
          hint: output.recipientHint || { raw: text, org: text },
        };
      case 'READ_ALOUD':
        return { intent: 'READ_ALOUD' };
      case 'EXPORT':
        return { intent: 'EXPORT' };
      case 'SEND':
        return { intent: 'SEND' };
      case 'UNDO':
        return { intent: 'UNDO' };
      case 'REDO':
        return { intent: 'REDO' };
      case 'UNKNOWN':
      default:
        return { intent: 'UNKNOWN' };
    }
  } catch {
    // Fall back to UNKNOWN so natural-language edits still pass through cleanly
    return { intent: 'UNKNOWN' };
  }
}
