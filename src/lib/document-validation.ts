export const SUPPORTED_DOCUMENT_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp'];
export const MAX_DOCUMENT_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export interface FileValidationResult {
  valid: boolean;
  error?: string;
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
  const hasValidExt = SUPPORTED_DOCUMENT_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  const fileType = (file.type || '').toLowerCase();
  const hasValidMime =
    fileType === 'application/pdf' ||
    fileType === 'image/png' ||
    fileType === 'image/jpeg' ||
    fileType === 'image/jpg' ||
    fileType === 'image/webp' ||
    hasValidExt;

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
