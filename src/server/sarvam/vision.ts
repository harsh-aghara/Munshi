/**
 * Document reading and Vision wrapper.
 * - Validates file types by magic bytes (PDF, PNG, JPG)
 * - Page count limits (at most 10 pages)
 * - Runs Sarvam Vision / OCR
 * - Extracts contacts and fields
 * - In-memory job state tracker for polling
 */
import { sarvamFetch } from './client';
import { extractContactsFromText } from '../extract';
import type { Contact, Fact } from '@/contracts';
import { AppError } from '../errors';
import { log } from '../logger';
import { sanitizeOcrMarkdown } from '../text-budget';
import zlib from 'node:zlib';

export type AllowedFileType = 'pdf' | 'png' | 'jpeg';

/**
 * Validates file magic bytes against supported binary signatures.
 */
export function validateFileMagic(buffer: Uint8Array): AllowedFileType {
  if (buffer.length < 4) {
    throw new AppError('FILE_UNSUPPORTED', 'File is too small or corrupted.');
  }

  // PDF: %PDF (0x25, 0x50, 0x44, 0x46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return 'pdf';
  }

  // PNG: 0x89, 0x50, 0x4E, 0x47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }

  // JPEG: 0xFF, 0xD8, 0xFF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  throw new AppError(
    'FILE_UNSUPPORTED',
    'Unsupported file type. Only PDF, PNG, and JPG files are accepted.',
  );
}

export interface VisionJobState {
  jobId: string;
  state: 'processing' | 'done' | 'failed';
  progress?: number;
  pages?: number;
  markdown?: string;
  fields?: Fact[];
  contacts?: Contact[];
  error?: string;
  createdAt: number;
}

// In-memory job cache with 15-minute TTL
const jobs = new Map<string, VisionJobState>();

export function getVisionJob(jobId: string): VisionJobState | undefined {
  return jobs.get(jobId);
}

function findLastBytes(haystack: Uint8Array, needle: Uint8Array): number {
  outer: for (let i = haystack.length - needle.length; i >= 0; i--) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

/**
 * Extracts and sanitizes Markdown from Sarvam Doc AI download bytes (ZIP archive or text payload).
 */
export function extractMarkdownFromVisionPayload(
  fileBytes: Uint8Array,
  contentType = '',
): string {
  let rawMarkdown = '';

  const isZip =
    fileBytes.length > 4 &&
    new DataView(fileBytes.buffer, fileBytes.byteOffset, fileBytes.byteLength).getUint32(0, true) === 0x04034b50;

  if (isZip) {
    const extracted = parseZipInMem(fileBytes);
    const mdEntries = Object.entries(extracted)
      .filter(([name, text]) => name.toLowerCase().endsWith('.md') && text.trim().length > 0)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));

    const combinedDoc = mdEntries.find(([name]) => /(^|\/)document\.md$/i.test(name));
    rawMarkdown = combinedDoc
      ? combinedDoc[1]
      : mdEntries.map(([, text]) => text.trim()).join('\n\n');
  } else {
    const ct = contentType.toLowerCase();
    const isBinary =
      ct.startsWith('image/') ||
      ct.includes('application/pdf') ||
      ct.includes('application/octet-stream');
    if (isBinary) {
      throw new AppError(
        'UPSTREAM_ERROR',
        `Unexpected binary document parser response (${contentType}).`,
      );
    }

    const decoded = new TextDecoder('utf-8').decode(fileBytes);
    if (ct.includes('application/json')) {
      try {
        const parsed = JSON.parse(decoded) as Record<string, unknown>;
        const candidate = parsed.markdown ?? parsed.text ?? parsed.content;
        rawMarkdown = typeof candidate === 'string' ? candidate : decoded;
      } catch {
        rawMarkdown = decoded;
      }
    } else {
      rawMarkdown = decoded;
    }
  }

  const sanitized = sanitizeOcrMarkdown(rawMarkdown);
  if (rawMarkdown.length > sanitized.length) {
    log.warn(`Sanitized oversized OCR markdown output (originalChars=${rawMarkdown.length}, finalChars=${sanitized.length})`, {
      route: '/api/vision',
    });
  }
  return sanitized;
}

/**
 * Extracts files from Sarvam Doc AI ZIP output in memory.
 */
function parseZipInMem(bytes: Uint8Array): Record<string, string> {
  const files: Record<string, string> = {};
  const eocdSig = new Uint8Array([0x50, 0x4b, 0x05, 0x06]);
  const eocdOffset = findLastBytes(bytes, eocdSig);
  if (eocdOffset === -1 || eocdOffset + 22 > bytes.length) return files;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const utf8 = new TextDecoder('utf-8');
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);

  let cur = cdOffset;
  for (let i = 0; i < totalEntries && cur <= bytes.length - 46; i++) {
    if (view.getUint32(cur, true) !== 0x02014b50) break;
    const method = view.getUint16(cur + 10, true);
    const compSize = view.getUint32(cur + 20, true);
    const nameLen = view.getUint16(cur + 28, true);
    const extraLen = view.getUint16(cur + 30, true);
    const commentLen = view.getUint16(cur + 32, true);
    const localHeaderOffset = view.getUint32(cur + 42, true);

    if (cur + 46 + nameLen > bytes.length) break;
    const name = utf8.decode(bytes.subarray(cur + 46, cur + 46 + nameLen));

    if (localHeaderOffset + 30 <= bytes.length) {
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataOffset = localHeaderOffset + 30 + localNameLen + localExtraLen;

      if (dataOffset + compSize <= bytes.length) {
        const compData = bytes.subarray(dataOffset, dataOffset + compSize);
        if (method === 0) {
          files[name] = utf8.decode(compData);
        } else if (method === 8) {
          try {
            const inflated = zlib.inflateRawSync(compData);
            files[name] = utf8.decode(
              new Uint8Array(inflated.buffer, inflated.byteOffset, inflated.byteLength),
            );
          } catch {
            // Skip unreadable compressed ZIP entry
          }
        }
      }
    }

    cur += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

export async function startVisionJob(
  fileBuffer: Uint8Array,
  fileName: string,
): Promise<{ jobId: string }> {
  // 1. Magic byte check
  const fileType = validateFileMagic(fileBuffer);

  const jobId = `job_vis_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  // Store initial state
  const jobState: VisionJobState = {
    jobId,
    state: 'processing',
    progress: 10,
    createdAt: Date.now(),
  };
  jobs.set(jobId, jobState);

  // Clean old jobs (> 15 minutes)
  const fifteenMinsAgo = Date.now() - 15 * 60_000;
  for (const [id, j] of jobs.entries()) {
    if (j.createdAt < fifteenMinsAgo) jobs.delete(id);
  }

  // Asynchronously execute Sarvam Document AI pipeline
  (async () => {
    try {
      const mime =
        fileType === 'pdf'
          ? 'application/pdf'
          : fileType === 'png'
            ? 'image/png'
            : 'image/jpeg';

      const formData = new FormData();
      formData.append(
        'file',
        new Blob([fileBuffer as unknown as BlobPart], { type: mime }),
        fileName,
      );
      formData.append('output_format', 'md');
      formData.append('language', 'en-IN');

      // 1. Submit Doc AI parsing job
      const startRes = await sarvamFetch<{ job_id: string }>(
        '/doc-ai/v1/job/parse',
        {
          method: 'POST',
          body: formData,
        },
        { timeoutMs: 30_000 },
      );

      const sarvamJobId = startRes.job_id;
      if (!sarvamJobId) {
        throw new Error('Sarvam Doc AI did not return a job_id');
      }

      // 2. Poll Sarvam for completion
      const pollStartTime = Date.now();
      let statusData: { status: string; usage?: { pages_total?: number } } | null = null;

      while (Date.now() - pollStartTime < 60_000) {
        await new Promise((r) => setTimeout(r, 2000));
        const res = await sarvamFetch<{ status: string; usage?: { pages_total?: number } }>(
          `/doc-ai/v1/job/${sarvamJobId}/status`,
          { method: 'GET' },
          { timeoutMs: 15_000 },
        );

        const elapsed = Date.now() - pollStartTime;
        jobState.progress = Math.min(85, Math.round(20 + (elapsed / 60_000) * 65));

        if (res.status === 'completed' || res.status === 'partially_completed') {
          statusData = res;
          break;
        } else if (res.status === 'failed' || res.status === 'rejected') {
          throw new Error(`Sarvam Document AI job failed with status: ${res.status}`);
        }
      }

      if (!statusData) {
        throw new Error('Document processing timed out after 60 seconds.');
      }

      // 3. Get download URL
      const dlRes = await sarvamFetch<{ url: string }>(
        `/doc-ai/v1/job/${sarvamJobId}/download-url`,
        { method: 'GET' },
        { timeoutMs: 15_000 },
      );

      if (!dlRes.url) {
        throw new Error('Sarvam did not return a document download URL.');
      }

      // 4. Download and unpack parsed markdown
      const fileRes = await fetch(dlRes.url);
      if (!fileRes.ok) {
        throw new Error(`Failed to download parsed document: HTTP ${fileRes.status}`);
      }

      const fileBytes = new Uint8Array(await fileRes.arrayBuffer());
      const markdown = extractMarkdownFromVisionPayload(
        fileBytes,
        fileRes.headers.get('content-type') || '',
      );

      const pageCount = statusData.usage?.pages_total || 1;
      if (pageCount > 10) {
        throw new AppError('FILE_UNSUPPORTED', 'Document exceeds maximum 10 pages limit.');
      }

      // Extract contacts from parsed markdown
      const { contacts } = extractContactsFromText(markdown, jobId);

      // Update state to done
      jobState.state = 'done';
      jobState.progress = 100;
      jobState.pages = pageCount;
      jobState.markdown = markdown;
      jobState.contacts = contacts;
      jobState.fields = [];
    } catch (err: unknown) {
      jobState.state = 'failed';
      jobState.error = err instanceof Error ? err.message : String(err);
    }
  })();

  return { jobId };
}
