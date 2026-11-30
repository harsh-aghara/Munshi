/**
 * Universal Web Search & Entity Resolution Planner.
 * Dynamically plans factual web search queries to ground user input, verify real-world
 * events, and resolve official authorities and contacts without hardcoding.
 */
import { callSarvamLlm } from '../sarvam/llm';
import { getDocType } from '@/config/doctypes';
import { z } from 'zod';

export const WebSearchPlanSchema = z.object({
  needsSearch: z.boolean(),
  queries: z.array(z.string()).default([]),
  targetEntity: z.string().optional(),
});

export type WebSearchPlan = z.infer<typeof WebSearchPlanSchema>;

const SYSTEM_PROMPT = `You are Munshi's Search & Entity Resolution Planner. Decide whether real-world internet search is needed for the user's request.

Search IS helpful (needsSearch=true) when the request:
1. Names an organization, institution, business, authority, or public office whose official email, portal, address, or jurisdiction may help ground the letter/complaint.
2. References verifiable real-world public events, policies, schemes, or organizations that benefit from factual grounding.
3. Uses a colloquial or ambiguous office title that should be resolved to its accurate official designation.

Set needsSearch=false and queries=[] for creative writing, personal notes, or requests with no external entity or public fact to verify.
Strip conversational request framing into 1-2 concise factual search queries.
Return ONLY valid JSON: { "needsSearch": boolean, "queries": string[], "targetEntity"?: string }`;

/**
 * Dynamically plans web search queries from user input or recipient hints.
 */
export async function planWebSearch(
  input: string,
  context?: { docTypeId?: string; isRecipientLookup?: boolean },
): Promise<WebSearchPlan> {
  const { isEnvConfigured } = await import('../env');
  const cleanInput = input.trim();
  if (!cleanInput || !isEnvConfigured('SEARCH_API_KEY')) {
    return { needsSearch: false, queries: [] };
  }

  // Creative non-recipient types never require web lookup
  if (!context?.isRecipientLookup && context?.docTypeId) {
    const docDef = getDocType(context.docTypeId);
    if (docDef && docDef.grounding === 'creative' && !docDef.hasRecipient) {
      return { needsSearch: false, queries: [] };
    }
  }

  try {
    const plan = await callSarvamLlm<WebSearchPlan>({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: context?.isRecipientLookup
            ? `Recipient Target: "${cleanInput}"`
            : `User Input: "${cleanInput}"\nWriting Type: "${context?.docTypeId || 'auto'}"`,
        },
      ],
      schema: WebSearchPlanSchema,
      temperature: 0.1,
    });

    if (plan) {
      const queries = Array.isArray(plan.queries) ? plan.queries.slice(0, 2) : [];
      return {
        needsSearch: Boolean(plan.needsSearch) && queries.length > 0,
        queries,
        targetEntity: plan.targetEntity?.trim() || undefined,
      };
    }
  } catch (err) {
    console.warn('Dynamic web search planning fallback due to error:', err);
  }

  // Minimal fallback heuristic only when LLM planner fails
  const stripped = cleanInput
    .replace(/^(?:write\s+(?:a\s+letter\s+)?to|letter\s+to|complaint\s+to|draft\s+an?\s+(?:email|letter)\s+to|send\s+to|contact)\s+/i, '')
    .trim()
    .slice(0, 140);

  if (context?.isRecipientLookup && stripped) {
    return {
      needsSearch: true,
      queries: [
        `${stripped} official contact email address`,
        `${stripped} official portal`,
      ],
      targetEntity: stripped,
    };
  }

  return { needsSearch: false, queries: [] };
}
