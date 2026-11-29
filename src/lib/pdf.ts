import type { Draft, DraftBlock, LayoutType } from '@/contracts';
import { getLanguageByCode } from '@/config/languages';
import {
  buildSafeDownloadFilename,
  getLocalizedBlockLabel,
  hasExistingEnclosurePrefix,
  hasExistingSubjectPrefix,
} from '@/lib/document-blocks';

export interface PdfPageImage {
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

export const PDF_A4_WIDTH_PT = 595.28;
export const PDF_A4_HEIGHT_PT = 841.89;

const PDF_RENDER_SCALE = 2;
const CANVAS_WIDTH = Math.round(PDF_A4_WIDTH_PT * PDF_RENDER_SCALE);
const CANVAS_HEIGHT = Math.round(PDF_A4_HEIGHT_PT * PDF_RENDER_SCALE);
const PAGE_MARGIN_X = 56 * PDF_RENDER_SCALE;
const PAGE_MARGIN_TOP = 54 * PDF_RENDER_SCALE;
const PAGE_MARGIN_BOTTOM = 54 * PDF_RENDER_SCALE;
const CONTENT_WIDTH = CANVAS_WIDTH - PAGE_MARGIN_X * 2;

const ROLE_STYLE: Record<
  string,
  { fontSizePt: number; bold?: boolean; italic?: boolean; align?: CanvasTextAlign; gapBefore?: number; gapAfter?: number; muted?: boolean }
> = {
  sender: { fontSizePt: 10.5, bold: true, gapAfter: 10 },
  date: { fontSizePt: 10.5, muted: true, gapAfter: 12 },
  title: { fontSizePt: 15, bold: true, align: 'center', gapBefore: 4, gapAfter: 16 },
  recipient: { fontSizePt: 10.5, bold: true, gapAfter: 12 },
  subject: { fontSizePt: 11, bold: true, gapAfter: 14 },
  salutation: { fontSizePt: 11, bold: true, gapAfter: 10 },
  heading: { fontSizePt: 11.5, bold: true, gapBefore: 10, gapAfter: 6 },
  body: { fontSizePt: 11, gapAfter: 10 },
  stanza: { fontSizePt: 11.5, italic: true, align: 'center', gapBefore: 4, gapAfter: 14 },
  closing: { fontSizePt: 11, bold: true, gapBefore: 10, gapAfter: 10 },
  enclosures: { fontSizePt: 9.5, muted: true, gapBefore: 12, gapAfter: 6 },
};

function encodeAscii(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  let totalLength = 0;
  for (const chunk of chunks) totalLength += chunk.length;
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Builds a valid PDF 1.4 document from an array of JPEG-encoded page images.
 */
export function buildPdfFromJpegPages(
  pages: PdfPageImage[],
  pageWidthPt = PDF_A4_WIDTH_PT,
  pageHeightPt = PDF_A4_HEIGHT_PT,
): Uint8Array {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let currentOffset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    currentOffset += bytes.length;
  };
  const pushAscii = (text: string) => pushBytes(encodeAscii(text));

  pushAscii('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageCount = pages.length;
  const pageObjectIds: number[] = [];
  for (let i = 0; i < pageCount; i++) {
    pageObjectIds.push(3 + i * 3);
  }

  const startObject = (id: number) => {
    offsets[id] = currentOffset;
    pushAscii(`${id} 0 obj\n`);
  };

  // 1: Catalog
  startObject(1);
  pushAscii('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  startObject(2);
  pushAscii(
    `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`,
  );

  // Page, Image XObject, and Content stream per page
  const wStr = pageWidthPt.toFixed(2);
  const hStr = pageHeightPt.toFixed(2);

  for (let i = 0; i < pageCount; i++) {
    const page = pages[i];
    const pageId = 3 + i * 3;
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    const contentStream = `q ${wStr} 0 0 ${hStr} 0 0 cm /Im0 Do Q\n`;

    startObject(pageId);
    pushAscii(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wStr} ${hStr}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );

    startObject(imageId);
    pushAscii(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`,
    );
    pushBytes(page.jpegBytes);
    pushAscii('\nendstream\nendobj\n');

    startObject(contentId);
    pushAscii(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);
  }

  const xrefOffset = currentOffset;
  const totalObjects = 2 + pageCount * 3 + 1;
  pushAscii(`xref\n0 ${totalObjects}\n`);
  pushAscii('0000000000 65535 f \n');
  for (let id = 1; id < totalObjects; id++) {
    pushAscii(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushAscii(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  return concatUint8Arrays(chunks);
}

function wrapParagraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trimEnd();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          // Break oversized tokens cleanly
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function formatBlockTextForPdf(block: DraftBlock, langCode: string): string {
  const text = block.text.trim();
  if (!text) return '';
  if (block.role === 'subject' && !hasExistingSubjectPrefix(text)) {
    return `${getLocalizedBlockLabel('subject', langCode)}: ${text}`;
  }
  if (block.role === 'enclosures' && !hasExistingEnclosurePrefix(text)) {
    return `${getLocalizedBlockLabel('enclosures', langCode)}: ${text}`;
  }
  return text;
}

function createBlankPageCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for PDF export.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  return { canvas, ctx };
}

function renderDraftToPageImages(draft: Draft): PdfPageImage[] {
  const langDef = getLanguageByCode(draft.lang);
  const fontFamily = langDef?.fontFamily || 'system-ui, -apple-system, sans-serif';
  const isIndic = Boolean(langDef?.script && langDef.script !== 'Latin');
  const lineHeightFactor = isIndic ? 1.72 : 1.48;

  const pages: HTMLCanvasElement[] = [];
  let page = createBlankPageCanvas();
  pages.push(page.canvas);
  let cursorY = PAGE_MARGIN_TOP;

  const ensureSpace = (neededPx: number) => {
    if (cursorY + neededPx > CANVAS_HEIGHT - PAGE_MARGIN_BOTTOM) {
      page = createBlankPageCanvas();
      pages.push(page.canvas);
      cursorY = PAGE_MARGIN_TOP;
    }
  };

  const renderBlocks = draft.blocks.filter(
    (b) => b.role !== 'disclaimer' && b.text.trim().length > 0,
  );

  for (const block of renderBlocks) {
    const style = ROLE_STYLE[block.role] || ROLE_STYLE.body;
    const fontSizePx = style.fontSizePt * PDF_RENDER_SCALE * 1.25;
    const lineHeightPx = fontSizePx * lineHeightFactor;
    const fontPrefix = `${style.italic ? 'italic ' : ''}${style.bold ? '600 ' : '400 '}`;

    page.ctx.font = `${fontPrefix}${fontSizePx}px ${fontFamily}`;
    const formatted = formatBlockTextForPdf(block, draft.lang);
    const lines = wrapParagraph(page.ctx, formatted, CONTENT_WIDTH);

    cursorY += (style.gapBefore || 0) * PDF_RENDER_SCALE;

    for (const line of lines) {
      ensureSpace(lineHeightPx);
      const ctx = page.ctx;
      ctx.font = `${fontPrefix}${fontSizePx}px ${fontFamily}`;
      ctx.fillStyle = style.muted ? '#555555' : '#111827';
      ctx.textBaseline = 'top';

      const align: CanvasTextAlign =
        style.align || (draft.layout === 'verse' && block.role === 'stanza' ? 'center' : 'left');
      ctx.textAlign = align;

      const x =
        align === 'center'
          ? CANVAS_WIDTH / 2
          : align === 'right'
            ? CANVAS_WIDTH - PAGE_MARGIN_X
            : PAGE_MARGIN_X;

      if (line.length > 0) {
        ctx.fillText(line, x, cursorY);
      }
      cursorY += lineHeightPx;
    }

    cursorY += (style.gapAfter || 8) * PDF_RENDER_SCALE;
  }

  return pages.map((canvasEl) => {
    const dataUrl = canvasEl.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1] || '';
    return {
      jpegBytes: base64ToUint8Array(base64),
      width: canvasEl.width,
      height: canvasEl.height,
    };
  });
}

/**
 * Generates a real PDF file for the draft and triggers a browser download.
 */
export function downloadDraftAsPdf(
  draft: Draft,
  options?: { fallbackPrefix?: string; suffix?: string },
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const pageImages = renderDraftToPageImages(draft);
  const pdfBytes = buildPdfFromJpegPages(pageImages);
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = buildSafeDownloadFilename(
    draft,
    options?.fallbackPrefix,
    options?.suffix,
    'pdf',
  );
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Prepares the document view for browser native print-to-PDF.
 * Configures font family according to the script and layout class.
 */
export function exportToPdf(layout: LayoutType, langCode: string) {
  if (typeof window === 'undefined') return;

  const langDef = getLanguageByCode(langCode);
  const printContainer = document.getElementById('munshi-document-preview');

  if (printContainer) {
    // Apply font family dynamically
    if (langDef && langDef.fontFamily) {
      printContainer.style.fontFamily = langDef.fontFamily;
    }
  }

  // Trigger browser native print dialog
  window.print();
}
