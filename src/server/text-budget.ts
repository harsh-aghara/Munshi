/**
 * Pure OCR sanitization and context-window token budgeting utilities.
 * Prevents oversized OCR blobs (inline base64 images, VLM repetition loops,
 * or raw multi-page dumps) from exceeding upstream LLM context limits.
 */

export const MAX_OCR_MARKDOWN_CHARS = 20_000;
export const MAX_SEARCH_SNIPPET_CHARS = 900;
export const MAX_SEARCH_CONTEXT_CHARS = 6_000;

const DEFAULT_CONTEXT_WINDOW = 32_000;
const MODEL_CONTEXT_WINDOWS: Record<string, number> = {
  'sarvam-105b': 128_000,
  'sarvam-105b-conversations': 32_000,
};

/**
 * Returns the token context limit for the given Sarvam model identifier.
 */
export function getModelContextWindow(model?: string): number {
  const resolved = (model || process.env.SARVAM_MODEL || 'sarvam-105b-conversations').trim();
  return MODEL_CONTEXT_WINDOWS[resolved] ?? DEFAULT_CONTEXT_WINDOW;
}

/**
 * Conservatively estimates token count using script-aware character weights
 * so non-Latin Indic text and dense ASCII strings (e.g. numbers/URLs) never
 * undercount against tight context limits.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  let ascii = 0;
  let nonAscii = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) <= 0x7f) {
      ascii++;
    } else {
      nonAscii++;
    }
  }
  return Math.ceil(ascii / 2.6 + nonAscii * 1.05);
}

/**
 * Truncates text to stay within maxChars while preserving both the beginning
 * (headers, IDs, dates) and ending (totals, signatures, conclusions).
 */
export function truncatePreserveEnds(
  text: string,
  maxChars: number,
  marker = '\n\n[... middle excerpt omitted for length ...]\n\n',
): string {
  if (maxChars <= 0) return '';
  if (text.length <= maxChars) return text;
  if (maxChars <= marker.length + 40) {
    return text.slice(0, maxChars).trimEnd();
  }

  const available = maxChars - marker.length;
  const headChars = Math.floor(available * 0.65);
  const tailChars = available - headChars;

  const head = text.slice(0, headChars).replace(/\s+\S*$/, '').trimEnd();
  const tail = text.slice(text.length - tailChars).replace(/^\S*\s+/, '').trimStart();

  return `${head}${marker}${tail}`;
}

/**
 * Truncates text so its conservative token estimate stays at or below maxTokens.
 */
export function fitTextToTokenBudget(text: string, maxTokens: number): string {
  if (!text || maxTokens <= 0) return '';
  const estimated = estimateTokens(text);
  if (estimated <= maxTokens) return text;

  const ratio = (maxTokens * 0.92) / estimated;
  let maxChars = Math.max(120, Math.floor(text.length * ratio));
  let trimmed = truncatePreserveEnds(text, maxChars);

  while (estimateTokens(trimmed) > maxTokens && maxChars > 120) {
    maxChars = Math.floor(maxChars * 0.8);
    trimmed = truncatePreserveEnds(text, maxChars);
  }

  return trimmed;
}

/**
 * Cleans OCR markdown by removing embedded base64 data URIs, collapsing
 * degenerate repetitive lines from VLM output, normalizing whitespace, and
 * bounding total length.
 */
export function sanitizeOcrMarkdown(
  raw: string,
  maxChars: number = MAX_OCR_MARKDOWN_CHARS,
): string {
  if (!raw) return '';

  let cleaned = raw
    // Strip markdown images with inline base64 data URIs
    .replace(/!\[[^\]]*\]\(\s*data:image\/[^)]+\)/gi, '[image omitted]')
    // Strip HTML <img> tags carrying inline base64 payloads
    .replace(/<img\b[^>]*\bsrc=["']\s*data:image\/[^"']+["'][^>]*>/gi, '[image omitted]')
    // Strip any standalone data:image/...;base64,... payloads
    .replace(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{64,}/gi, '[image data omitted]');

  // Collapse runs of identical lines (> 2 consecutive duplicates) to mitigate OCR repetition loops
  const lines = cleaned.split(/\r?\n/);
  const deduped: string[] = [];
  let prevLine = '';
  let repeatCount = 0;

  for (const line of lines) {
    const normalized = line.trimEnd();
    if (normalized === prevLine && normalized.length > 0) {
      repeatCount++;
      if (repeatCount <= 2) {
        deduped.push(normalized);
      } else if (repeatCount === 3) {
        deduped.push('[... repeated lines omitted ...]');
      }
    } else {
      prevLine = normalized;
      repeatCount = 1;
      deduped.push(normalized);
    }
  }

  cleaned = deduped
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return truncatePreserveEnds(cleaned, maxChars);
}
