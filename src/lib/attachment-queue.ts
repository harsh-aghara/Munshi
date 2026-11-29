import type { CaseDoc, Contact } from '@/contracts';
import {
  MAX_ATTACHMENTS_PER_CASE,
  MAX_TOTAL_BATCH_BYTES,
  MAX_TOTAL_PAGES_PER_CASE,
  validateBatchSlot,
} from './document-validation';

export type AttachmentStatus =
  | 'staged'
  | 'preparing'
  | 'uploading'
  | 'processing'
  | 'ready'
  | 'failed';

export interface StagedAttachment {
  id: string;
  fingerprint: string;
  file: File;
  name: string;
  size: number;
  pages: number;
  isPdf: boolean;
  previewUrl?: string;
  status: AttachmentStatus;
  progress: number;
  error?: string;
  doc?: CaseDoc;
  contacts?: Contact[];
}

export interface CachedOcrEntry {
  doc: CaseDoc;
  contacts: Contact[];
}

export interface ExternalUsageBaseline {
  count?: number;
  bytes?: number;
  pages?: number;
}

export interface BatchSummary {
  count: number;
  maxCount: number;
  totalBytes: number;
  maxBytes: number;
  totalPages: number;
  maxPages: number;
  atCapacity: boolean;
}

const MAX_OCR_CACHE_ENTRIES = 20;
const ocrResultCache = new Map<string, CachedOcrEntry>();

export function getFileFingerprint(file: {
  name: string;
  size: number;
  lastModified?: number;
}): string {
  return `${file.name}::${file.size}::${file.lastModified ?? 0}`;
}

export function getCachedOcrResult(fingerprint: string): CachedOcrEntry | undefined {
  return ocrResultCache.get(fingerprint);
}

export function setCachedOcrResult(fingerprint: string, entry: CachedOcrEntry): void {
  if (ocrResultCache.has(fingerprint)) {
    ocrResultCache.delete(fingerprint);
  } else if (ocrResultCache.size >= MAX_OCR_CACHE_ENTRIES) {
    const oldestKey = ocrResultCache.keys().next().value;
    if (oldestKey) ocrResultCache.delete(oldestKey);
  }
  ocrResultCache.set(fingerprint, entry);
}

export function clearOcrResultCache(): void {
  ocrResultCache.clear();
}

export function computeBatchSummary(
  items: Array<Pick<StagedAttachment, 'size' | 'pages'>>,
  external: ExternalUsageBaseline = {},
): BatchSummary {
  const baseCount = external.count ?? 0;
  const baseBytes = external.bytes ?? 0;
  const basePages = external.pages ?? 0;

  const stagedBytes = items.reduce((sum, item) => sum + item.size, 0);
  const stagedPages = items.reduce((sum, item) => sum + Math.max(1, item.pages), 0);

  const count = baseCount + items.length;
  return {
    count,
    maxCount: MAX_ATTACHMENTS_PER_CASE,
    totalBytes: baseBytes + stagedBytes,
    maxBytes: MAX_TOTAL_BATCH_BYTES,
    totalPages: basePages + stagedPages,
    maxPages: MAX_TOTAL_PAGES_PER_CASE,
    atCapacity: count >= MAX_ATTACHMENTS_PER_CASE,
  };
}

export interface CandidateFileInspection {
  file: File;
  valid: boolean;
  error?: string;
  pages: number;
  isPdf: boolean;
}

export function applyValidatedBatchAdditions(params: {
  existing: StagedAttachment[];
  candidates: CandidateFileInspection[];
  external?: ExternalUsageBaseline;
  createPreviewUrl?: (file: File) => string | undefined;
}): {
  nextItems: StagedAttachment[];
  addedCount: number;
  skippedMessages: string[];
} {
  const { existing, candidates, external = {}, createPreviewUrl } = params;
  const nextItems = [...existing];
  const seenFingerprints = new Set(existing.map((item) => item.fingerprint));
  const skippedMessages: string[] = [];
  let addedCount = 0;

  for (const candidate of candidates) {
    if (!candidate.valid) {
      if (candidate.error) skippedMessages.push(candidate.error);
      continue;
    }

    const fingerprint = getFileFingerprint(candidate.file);
    if (seenFingerprints.has(fingerprint)) {
      skippedMessages.push(`"${candidate.file.name}" is already attached.`);
      continue;
    }

    const summary = computeBatchSummary(nextItems, external);
    const slotCheck = validateBatchSlot({
      fileName: candidate.file.name,
      fileSize: candidate.file.size,
      filePages: candidate.pages,
      existingCount: summary.count,
      existingBytes: summary.totalBytes,
      existingPages: summary.totalPages,
    });

    if (!slotCheck.valid) {
      if (slotCheck.error) skippedMessages.push(slotCheck.error);
      continue;
    }

    const cached = getCachedOcrResult(fingerprint);
    const isImage = !candidate.isPdf;
    const previewUrl = isImage && createPreviewUrl ? createPreviewUrl(candidate.file) : undefined;

    nextItems.push({
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      fingerprint,
      file: candidate.file,
      name: candidate.file.name,
      size: candidate.file.size,
      pages: candidate.pages,
      isPdf: candidate.isPdf,
      previewUrl,
      status: cached ? 'ready' : 'staged',
      progress: cached ? 100 : 0,
      doc: cached?.doc,
      contacts: cached?.contacts,
    });
    seenFingerprints.add(fingerprint);
    addedCount++;
  }

  return { nextItems, addedCount, skippedMessages };
}

export interface ProcessedAttachmentsSummary {
  docs: CaseDoc[];
  contacts: Contact[];
  allSucceeded: boolean;
  aborted: boolean;
  failedCount: number;
}

/**
 * Summarizes the final state of a staged attachment batch after processing.
 */
export function summarizeProcessedAttachments(
  items: StagedAttachment[],
  aborted: boolean,
): ProcessedAttachmentsSummary {
  const docs: CaseDoc[] = [];
  const contacts: Contact[] = [];
  const seenEmails = new Set<string>();
  let failedCount = 0;

  for (const item of items) {
    if (item.status === 'ready' && item.doc) {
      docs.push(item.doc);
      for (const c of item.contacts || []) {
        if (!seenEmails.has(c.email)) {
          seenEmails.add(c.email);
          contacts.push(c);
        }
      }
    } else if (item.status === 'failed') {
      failedCount++;
    }
  }

  return {
    docs,
    contacts,
    allSucceeded: !aborted && failedCount === 0 && docs.length === items.length,
    aborted,
    failedCount,
  };
}
