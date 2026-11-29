/**
 * Pure TypeScript binary magic-byte and PDF page-count inspection utilities.
 * Browser- and Node-safe (no DOM or Node built-in dependencies).
 */

export type ValidBinaryKind = 'pdf' | 'png' | 'jpeg' | 'webp';
export type BlockedArchiveKind = 'zip' | 'gzip' | 'rar' | '7z';

export type MagicInspectionResult =
  | { valid: true; kind: ValidBinaryKind }
  | { valid: false; archiveKind?: BlockedArchiveKind; error: string };

export interface PdfInspectionResult {
  pageCount: number | null;
  encrypted: boolean;
  hasObjectStreams: boolean;
}

/**
 * Detects common compressed archive signatures (ZIP, GZIP, RAR, 7z)
 * so renamed archive bombs disguised as .pdf or .jpg are blocked immediately.
 */
export function detectArchiveMagic(bytes: Uint8Array): BlockedArchiveKind | null {
  if (bytes.length < 2) return null;

  // ZIP / OOXML / JAR: PK\x03\x04, PK\x05\x06 (empty), PK\x07\x08 (spanned)
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08))
  ) {
    return 'zip';
  }

  // GZIP: 1F 8B
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    return 'gzip';
  }

  // RAR: Rar! (52 61 72 21)
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x61 &&
    bytes[2] === 0x72 &&
    bytes[3] === 0x21
  ) {
    return 'rar';
  }

  // 7z: 37 7A BC AF 27 1C
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x37 &&
    bytes[1] === 0x7a &&
    bytes[2] === 0xbc &&
    bytes[3] === 0xaf &&
    bytes[4] === 0x27 &&
    bytes[5] === 0x1c
  ) {
    return '7z';
  }

  return null;
}

/**
 * Verifies leading file magic bytes against supported document formats
 * (PDF, PNG, JPEG, WebP) while explicitly rejecting archive formats.
 */
export function inspectDocumentMagic(bytes: Uint8Array): MagicInspectionResult {
  if (!bytes || bytes.length < 4) {
    return { valid: false, error: 'File is too small or corrupted.' };
  }

  const archiveKind = detectArchiveMagic(bytes);
  if (archiveKind) {
    return {
      valid: false,
      archiveKind,
      error: `Archive files (${archiveKind}) cannot be attached. Please select individual PDF, PNG, JPG, or WebP files.`,
    };
  }

  // PDF: %PDF
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return { valid: true, kind: 'pdf' };
  }

  // PNG: 89 50 4E 47
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { valid: true, kind: 'png' };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { valid: true, kind: 'jpeg' };
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { valid: true, kind: 'webp' };
  }

  return {
    valid: false,
    error: 'Unsupported file content. Only PDF, PNG, JPG, and WebP files are accepted.',
  };
}

/**
 * Strips binary `stream ... endstream` payloads before scanning PDF dictionaries
 * so image bytes cannot trigger false dictionary matches and scanning stays O(structure).
 */
function stripPdfBinaryStreams(latin1Text: string): string {
  const parts: string[] = [];
  let cursor = 0;

  while (cursor < latin1Text.length) {
    const streamIdx = latin1Text.indexOf('stream', cursor);
    if (streamIdx === -1) {
      parts.push(latin1Text.slice(cursor));
      break;
    }

    parts.push(latin1Text.slice(cursor, streamIdx));
    const endIdx = latin1Text.indexOf('endstream', streamIdx + 6);
    if (endIdx === -1) {
      // Unterminated stream — stop safely without scanning binary tail
      break;
    }
    parts.push(' ');
    cursor = endIdx + 9;
  }

  return parts.join('');
}

/**
 * Counts pages and detects encryption from PDF structural dictionaries.
 * Returns `pageCount: null` when pages are hidden inside compressed PDF 1.5+ object streams (/ObjStm).
 */
export function inspectPdfStructure(bytes: Uint8Array): PdfInspectionResult {
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const structural = stripPdfBinaryStreams(latin1);

  const hasObjectStreams = /\/Type\s*\/ObjStm\b/.test(structural);
  const encrypted =
    /\/Encrypt\s+(?:\d+\s+\d+\s+R|<<)/.test(structural) ||
    /\/Filter\s*\/Standard\b/.test(structural);

  // Extract /Count from any /Type /Pages dictionary (handles /Count before or after /Type /Pages)
  let maxPagesTreeCount = 0;
  const pagesTypeRegex = /\/Type\s*\/Pages\b/g;
  let match: RegExpExecArray | null;
  while ((match = pagesTypeRegex.exec(structural)) !== null) {
    const dictStart = structural.lastIndexOf('<<', match.index);
    const dictEnd = structural.indexOf('>>', match.index);
    const sliceStart = dictStart !== -1 && match.index - dictStart < 600 ? dictStart : Math.max(0, match.index - 200);
    const sliceEnd = dictEnd !== -1 && dictEnd - match.index < 600 ? dictEnd + 2 : Math.min(structural.length, match.index + 300);
    const dictSnippet = structural.slice(sliceStart, sliceEnd);
    const countMatch = dictSnippet.match(/\/Count\s+(\d+)\b/);
    if (countMatch) {
      const parsed = parseInt(countMatch[1], 10);
      if (Number.isFinite(parsed) && parsed > maxPagesTreeCount) {
        maxPagesTreeCount = parsed;
      }
    }
  }

  const leafPageMatches = structural.match(/\/Type\s*\/Page(?![a-zA-Z0-9_])/g);
  const leafCount = leafPageMatches ? leafPageMatches.length : 0;

  const detected = Math.max(maxPagesTreeCount, leafCount);
  if (detected > 0) {
    return { pageCount: detected, encrypted, hasObjectStreams };
  }

  return {
    pageCount: hasObjectStreams ? null : 0,
    encrypted,
    hasObjectStreams,
  };
}
