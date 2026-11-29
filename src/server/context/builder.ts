/**
 * Budgeted document context builder with pluggable retrieval boundary.
 * v1 uses BudgetedDocumentContextProvider (full XML envelopes when within budget,
 * paragraph/heading scoring + head/tail preservation when dense PDFs exceed budget).
 * Future Hybrid Vector RAG can implement DocumentContextBuilder without changing callers.
 */
import type { Doc } from '@/contracts';
import { estimateTokens, fitTextToTokenBudget } from '../text-budget';

export interface ContextSelectionRequest {
  queryText: string;
  docs: Doc[];
  tokenBudget: number;
}

export interface SelectedDocumentContext {
  formattedContext: string;
  includedChars: number;
  usedExcerptSelection: boolean;
}

export interface DocumentContextBuilder {
  buildContext(req: ContextSelectionRequest): Promise<SelectedDocumentContext>;
}

interface ScoredChunk {
  index: number;
  text: string;
  tokens: number;
  score: number;
}

function tokenizeQuery(queryText: string): string[] {
  return Array.from(
    new Set(
      queryText
        .toLowerCase()
        .split(/[\s,.;:!?()[\]{}"'<>\/\\|]+/)
        .filter((tok) => tok.length >= 3),
    ),
  );
}

function splitMarkdownIntoChunks(markdown: string): string[] {
  const normalized = markdown.trim();
  if (!normalized) return [];

  const rawBlocks = normalized.split(/\n{2,}|\n(?=#{1,6}\s)/);
  const merged: string[] = [];
  let current = '';

  for (const raw of rawBlocks) {
    const block = raw.trim();
    if (!block) continue;

    if (!current) {
      current = block;
    } else if (estimateTokens(current) + estimateTokens(block) < 260) {
      current = `${current}\n\n${block}`;
    } else {
      merged.push(current);
      current = block;
    }
  }
  if (current) merged.push(current);

  // If a single block had no double newlines and is huge, split by lines
  if (merged.length === 1 && estimateTokens(merged[0]) > 800) {
    const lines = merged[0].split('\n');
    const lineChunks: string[] = [];
    let buf = '';
    for (const line of lines) {
      if (buf && estimateTokens(buf) + estimateTokens(line) > 350) {
        lineChunks.push(buf);
        buf = line;
      } else {
        buf = buf ? `${buf}\n${line}` : line;
      }
    }
    if (buf) lineChunks.push(buf);
    return lineChunks;
  }

  return merged;
}

function scoreChunk(
  text: string,
  index: number,
  totalChunks: number,
  queryTokens: string[],
): number {
  let score = 0;

  // Structural priority: preserve headers/IDs at start and totals/signatures at end
  if (index === 0) score += 6;
  if (index === totalChunks - 1 && totalChunks > 1) score += 5;

  const lower = text.toLowerCase();
  for (const qt of queryTokens) {
    if (lower.includes(qt)) score += 3;
  }

  // Boost chunks carrying identifiers, currency amounts, dates, or emails
  if (/(?:₹|rs\.?|inr|\$)\s*[\d,]+/i.test(text)) score += 2.5;
  if (/\b\d{4,}\b|\b[A-Z]{2,}\d{4,}\b/.test(text)) score += 2;
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) score += 2;

  return score;
}

function selectDocExcerpts(
  markdown: string,
  queryTokens: string[],
  maxTokens: number,
): { text: string; truncated: boolean } {
  if (estimateTokens(markdown) <= maxTokens) {
    return { text: markdown, truncated: false };
  }

  const rawChunks = splitMarkdownIntoChunks(markdown);
  if (rawChunks.length <= 1) {
    return { text: fitTextToTokenBudget(markdown, maxTokens), truncated: true };
  }

  const scored: ScoredChunk[] = rawChunks.map((text, index) => ({
    index,
    text,
    tokens: estimateTokens(text),
    score: scoreChunk(text, index, rawChunks.length, queryTokens),
  }));

  // Rank highest-value chunks greedily within budget, then restore document order
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index);
  const chosenIndices = new Set<number>();
  let usedTokens = 0;

  for (const chunk of ranked) {
    if (usedTokens + chunk.tokens + 15 <= maxTokens) {
      chosenIndices.add(chunk.index);
      usedTokens += chunk.tokens + 15;
    }
  }

  if (chosenIndices.size === 0) {
    return { text: fitTextToTokenBudget(markdown, maxTokens), truncated: true };
  }

  const ordered = Array.from(chosenIndices).sort((a, b) => a - b);
  const parts: string[] = [];
  let prevIdx = -1;

  for (const idx of ordered) {
    if (prevIdx !== -1 && idx > prevIdx + 1) {
      parts.push('[... excerpt omitted for length ...]');
    }
    parts.push(rawChunks[idx]);
    prevIdx = idx;
  }

  if (ordered[ordered.length - 1] < rawChunks.length - 1) {
    parts.push('[... trailing section omitted for length ...]');
  }

  return {
    text: fitTextToTokenBudget(parts.join('\n\n'), maxTokens),
    truncated: true,
  };
}

/**
 * Synchronous helper used by both BudgetedDocumentContextProvider and pure prompt builders.
 */
export function buildBudgetedDocumentContext(
  req: ContextSelectionRequest,
): SelectedDocumentContext {
  const { queryText, docs, tokenBudget } = req;
  if (!docs || docs.length === 0 || tokenBudget <= 0) {
    return { formattedContext: '', includedChars: 0, usedExcerptSelection: false };
  }

  const fullBlocks = docs.map(
    (d, i) =>
      `<document index="${i + 1}" id="${d.id}" name="${d.name}" pages="${d.pages}">\n${d.markdown}\n</document>`,
  );
  const combinedFull = fullBlocks.join('\n\n');

  if (estimateTokens(combinedFull) <= tokenBudget) {
    return {
      formattedContext: combinedFull,
      includedChars: combinedFull.length,
      usedExcerptSelection: false,
    };
  }

  // Exceeded budget: allocate fairly so shorter docs keep full text and dense docs use ranked excerpts
  const queryTokens = tokenizeQuery(queryText);
  const wrapperOverheadPerDoc = 40;
  const availableBodyTokens = Math.max(
    docs.length * 150,
    tokenBudget - docs.length * wrapperOverheadPerDoc,
  );

  const docTokenCounts = docs.map((d) => estimateTokens(d.markdown));
  const equalShare = Math.floor(availableBodyTokens / docs.length);
  const allocations = new Array<number>(docs.length).fill(0);
  let surplus = 0;
  const largeIndices: number[] = [];

  for (let i = 0; i < docs.length; i++) {
    if (docTokenCounts[i] <= equalShare) {
      allocations[i] = docTokenCounts[i];
      surplus += equalShare - docTokenCounts[i];
    } else {
      allocations[i] = equalShare;
      largeIndices.push(i);
    }
  }

  if (largeIndices.length > 0 && surplus > 0) {
    const extraEach = Math.floor(surplus / largeIndices.length);
    for (const idx of largeIndices) {
      allocations[idx] += extraEach;
    }
  }

  let usedExcerptSelection = false;
  const boundedBlocks = docs.map((d, i) => {
    const { text, truncated } = selectDocExcerpts(
      d.markdown,
      queryTokens,
      Math.max(150, allocations[i]),
    );
    if (truncated) usedExcerptSelection = true;
    return `<document index="${i + 1}" id="${d.id}" name="${d.name}" pages="${d.pages}">\n${text}\n</document>`;
  });

  const formatted = fitTextToTokenBudget(boundedBlocks.join('\n\n'), tokenBudget);
  return {
    formattedContext: formatted,
    includedChars: formatted.length,
    usedExcerptSelection,
  };
}

export class BudgetedDocumentContextProvider implements DocumentContextBuilder {
  async buildContext(req: ContextSelectionRequest): Promise<SelectedDocumentContext> {
    return buildBudgetedDocumentContext(req);
  }
}

export const defaultDocumentContextBuilder: DocumentContextBuilder =
  new BudgetedDocumentContextProvider();
