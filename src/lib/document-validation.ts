import { inspectDocumentMagic, inspectPdfStructure } from './pdf-inspect';

export const SUPPORTED_DOCUMENT_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp'] as const;
export const BLOCKED_ARCHIVE_EXTENSIONS = ['.zip', '.rar', '.7z', '.tar', '.gz', '.tgz', '.bz2', '.xz'] as const;

export const MAX_ATTACHMENTS_PER_CASE = 5;
export const MAX_DOCUMENT_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_TOTAL_BATCH_BYTES = 30 * 1024 * 1024; // 30 MB
export const MAX_PDF_PAGES_PER_DOC = 10;
export const MAX_TOTAL_PAGES_PER_CASE = 20;

const BLOCKED_ARCHIVE_MIMES = new Set([
  'application/zip',
  'application/x-zip-compressed',
  'multipart/x-zip',
  'application/x-rar-compressed',
  'application/vnd.rar',
  'application/x-7z-compressed',
  'application/gzip',
  'application/x-gzip',
  'application/x-tar',
]);

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export interface PreflightInspectionResult extends FileValidationResult {
  pages: number;
  isPdf: boolean;
}

export function validateDocumentFile(file: {
  name: string;
  size: number;
  type?: string;
}): FileValidationResult {
  if (!file || !file.name) {
    return { valid: false, error: 'No file selected.' };
  }

  const fileName = file.name.toLowerCase();
  const fileType = (file.type || '').toLowerCase();

  // Explicitly block archives first with a crisp message
  const blockedExt = BLOCKED_ARCHIVE_EXTENSIONS.find((ext) => fileName.endsWith(ext));
  if (blockedExt || BLOCKED_ARCHIVE_MIMES.has(fileType)) {
    const label = blockedExt || '.zip';
    return {
      valid: false,
      error: `Unsupported ${label} archive ("${file.name}"). Archive files cannot be attached — please select individual PDF, PNG, JPG, or WebP files.`,
    };
  }

  const hasValidExt = SUPPORTED_DOCUMENT_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  const hasValidMime =
    fileType === 'application/pdf' ||
    fileType === 'image/png' ||
    fileType === 'image/jpeg' ||
    fileType === 'image/jpg' ||
    fileType === 'image/webp';

  if (!hasValidMime && !hasValidExt) {
    const ext = fileName.includes('.') ? `.${fileName.split('.').pop()}` : 'format';
    return {
      valid: false,
      error: `Unsupported ${ext} file. Please drop a PDF, PNG, JPG, or WebP document.`,
    };
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `"${file.name}" is too large (${sizeMb} MB). Maximum allowed size is 15 MB.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `"${file.name}" is empty (0 bytes). Please choose a valid document.`,
    };
  }

  return { valid: true };
}

/**
 * Inspects binary magic bytes and PDF page count in-browser before staging a file.
 * Blocks renamed ZIP/archive bombs and oversized PDFs prior to any upload.
 */
export async function preflightInspectFile(file: File): Promise<PreflightInspectionResult> {
  const basic = validateDocumentFile(file);
  if (!basic.valid) {
    return { valid: false, error: basic.error, pages: 0, isPdf: false };
  }

  try {
    const headerSlice = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const magic = inspectDocumentMagic(headerSlice);
    if (!magic.valid) {
      return {
        valid: false,
        error: `"${file.name}": ${magic.error}`,
        pages: 0,
        isPdf: false,
      };
    }

    if (magic.kind !== 'pdf') {
      return { valid: true, pages: 1, isPdf: false };
    }

    const fullBytes = new Uint8Array(await file.arrayBuffer());
    const pdfInfo = inspectPdfStructure(fullBytes);

    if (pdfInfo.encrypted) {
      return {
        valid: false,
        error: `"${file.name}" appears to be password-protected. Please unlock the PDF before attaching.`,
        pages: 0,
        isPdf: true,
      };
    }

    if (pdfInfo.pageCount !== null && pdfInfo.pageCount > MAX_PDF_PAGES_PER_DOC) {
      return {
        valid: false,
        error: `"${file.name}" has ${pdfInfo.pageCount} pages. Maximum allowed is ${MAX_PDF_PAGES_PER_DOC} pages per PDF.`,
        pages: pdfInfo.pageCount,
        isPdf: true,
      };
    }

    // If compressed /ObjStm hid the page tree from quick client scan, default conservatively to 1 (server re-verifies)
    const pages = pdfInfo.pageCount && pdfInfo.pageCount > 0 ? pdfInfo.pageCount : 1;
    return { valid: true, pages, isPdf: true };
  } catch {
    return {
      valid: false,
      error: `Could not read "${file.name}". Please ensure the file is accessible and uncorrupted.`,
      pages: 0,
      isPdf: false,
    };
  }
}

export function validateBatchSlot(params: {
  fileName: string;
  fileSize: number;
  filePages: number;
  existingCount: number;
  existingBytes: number;
  existingPages: number;
}): FileValidationResult {
  const { fileName, fileSize, filePages, existingCount, existingBytes, existingPages } = params;

  if (existingCount >= MAX_ATTACHMENTS_PER_CASE) {
    return {
      valid: false,
      error: `Maximum ${MAX_ATTACHMENTS_PER_CASE} attachments allowed per draft.`,
    };
  }

  if (existingBytes + fileSize > MAX_TOTAL_BATCH_BYTES) {
    const maxMb = Math.round(MAX_TOTAL_BATCH_BYTES / (1024 * 1024));
    return {
      valid: false,
      error: `Adding "${fileName}" exceeds the ${maxMb} MB combined attachment limit.`,
    };
  }

  if (existingPages + filePages > MAX_TOTAL_PAGES_PER_CASE) {
    return {
      valid: false,
      error: `Adding "${fileName}" (${filePages}p) exceeds the ${MAX_TOTAL_PAGES_PER_CASE}-page total limit across attachments.`,
    };
  }

  return { valid: true };
}
