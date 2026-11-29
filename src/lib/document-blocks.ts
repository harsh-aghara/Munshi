import type { BlockRole, Draft } from '@/contracts';

const SUBJECT_PREFIX_REGEX =
  /^(subject|विषय|વિષય|பொருள்|విషయం|ವಿಷಯ|വിഷയം|ਵਿਸ਼ਾ|বিষয়|বিষয়)\s*[:\-—]\s*/i;

const ENCLOSURE_PREFIX_REGEX =
  /^(enclosure|enclosures|संलग्नक|બીડાણ|બિડાણ|இணைப்பு|সংযুক্তি)\s*[:\-—]/i;

const SUBJECT_LABELS: Record<string, string> = {
  hi: 'विषय',
  gu: 'વિષય',
  mr: 'विषय',
  bn: 'বিষয়',
  ta: 'பொருள்',
  te: 'విషయం',
  kn: 'ವಿಷಯ',
  ml: 'വിഷയം',
  pa: 'ਵਿਸ਼ਾ',
  or: 'ବିଷୟ',
  en: 'Subject',
};

const ENCLOSURE_LABELS: Record<string, string> = {
  hi: 'संलग्नक',
  gu: 'બીડાણ',
  mr: 'संलग्नक',
  bn: 'সংযুক্তি',
  ta: 'இணைப்பு',
  en: 'Enclosures',
};

const RECIPIENT_PREFIX_LABELS: Record<string, string> = {
  gu: 'પ્રતિ,',
  hi: 'प्रति,',
  en: 'To,',
};

export function hasExistingSubjectPrefix(text: string): boolean {
  return SUBJECT_PREFIX_REGEX.test(text.trim());
}

export function stripSubjectPrefix(text: string): string {
  return text.replace(SUBJECT_PREFIX_REGEX, '').trim();
}

export function hasExistingEnclosurePrefix(text: string): boolean {
  return ENCLOSURE_PREFIX_REGEX.test(text.trim());
}

export function getLocalizedBlockLabel(
  role: 'subject' | 'recipient' | 'enclosures',
  lang?: string,
): string {
  const code = (lang || 'en').toLowerCase().split('-')[0];
  switch (role) {
    case 'subject':
      return SUBJECT_LABELS[code] || SUBJECT_LABELS.en;
    case 'enclosures':
      return ENCLOSURE_LABELS[code] || ENCLOSURE_LABELS.en;
    case 'recipient':
      return RECIPIENT_PREFIX_LABELS[code] || RECIPIENT_PREFIX_LABELS.en;
  }
}

export function formatDraftPlainText(draft: Draft): string {
  return draft.blocks.map((b) => b.text).join('\n\n');
}

export function getDraftWordCount(draft: Draft | null | undefined): number {
  if (!draft) return 0;
  const fullText = draft.blocks.map((b) => b.text || '').join(' ').trim();
  return fullText ? fullText.split(/\s+/).filter(Boolean).length : 0;
}

export function getDraftTitle(
  draft: Draft | null | undefined,
  fallbackTitle: string,
  maxLength = 40,
): string {
  if (draft?.blocks) {
    const subjectBlock = draft.blocks.find(
      (b) => b.role === 'subject' && b.text.trim().length > 0,
    );
    if (subjectBlock) {
      const cleanSubject = stripSubjectPrefix(subjectBlock.text);
      if (cleanSubject.length > 0) {
        return cleanSubject.length > maxLength
          ? `${cleanSubject.slice(0, maxLength)}...`
          : cleanSubject;
      }
    }

    const titleBlock = draft.blocks.find(
      (b) => b.role === 'title' && b.text.trim().length > 0,
    );
    if (titleBlock) {
      const cleanTitle = titleBlock.text.trim();
      if (cleanTitle.length > 0) {
        return cleanTitle.length > maxLength
          ? `${cleanTitle.slice(0, maxLength)}...`
          : cleanTitle;
      }
    }
  }

  return fallbackTitle;
}

export function getUnfilledBlankSlots(draft: Draft | null | undefined): string[] {
  if (!draft) return [];
  const slotRegex = /\[[^\]]+\]/g;
  const found = new Set<string>();
  for (const block of draft.blocks) {
    const matches = block.text.match(slotRegex);
    if (matches) {
      for (const match of matches) {
        found.add(match);
      }
    }
  }
  return Array.from(found);
}

export const EMAIL_BODY_ROLES: ReadonlySet<BlockRole> = new Set([
  'salutation',
  'heading',
  'body',
  'stanza',
  'closing',
]);

export interface EmailComposition {
  subject: string;
  body: string;
}

/**
 * Extracts an email-optimized subject and body from a draft.
 * Excludes letter-envelope metadata (sender, date, recipient, enclosures, disclaimer).
 */
export function extractEmailComposition(
  draft: Draft,
  fallbackSubject = 'Draft',
): EmailComposition {
  const subjectBlock = draft.blocks.find(
    (b) => b.role === 'subject' && b.text.trim().length > 0,
  );
  const titleBlock = draft.blocks.find(
    (b) => b.role === 'title' && b.text.trim().length > 0,
  );
  const rawSubject = subjectBlock?.text || titleBlock?.text || fallbackSubject;
  const subject = stripSubjectPrefix(rawSubject) || fallbackSubject;

  const emailBodyBlocks = draft.blocks.filter(
    (b) => EMAIL_BODY_ROLES.has(b.role) && b.text.trim().length > 0,
  );
  const fallbackBlocks = draft.blocks.filter(
    (b) => b.role !== 'subject' && b.role !== 'disclaimer' && b.text.trim().length > 0,
  );
  const chosenBlocks = emailBodyBlocks.length > 0 ? emailBodyBlocks : fallbackBlocks;

  return {
    subject,
    body: chosenBlocks.map((b) => b.text.trim()).join('\n\n'),
  };
}

export function buildSafeDownloadFilename(
  draft: Draft,
  fallbackPrefix = 'Munshi_Document',
  suffix = '',
  extension = 'txt',
): string {
  const cleanSubject =
    draft.blocks.find((b) => b.role === 'subject')?.text || fallbackPrefix;
  const cleanTitle =
    stripSubjectPrefix(cleanSubject)
      .replace(/[^a-zA-Z0-9_\-\u0900-\u0D7F]/g, '_')
      .slice(0, 36) || fallbackPrefix;
  const safeExt = extension.replace(/^\.+/, '') || 'txt';
  return `${cleanTitle}${suffix}.${safeExt}`;
}

export function downloadDraftAsText(
  draft: Draft,
  options?: { fallbackPrefix?: string; suffix?: string },
): void {
  if (typeof window === 'undefined') return;
  const fullText = formatDraftPlainText(draft);
  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = buildSafeDownloadFilename(
    draft,
    options?.fallbackPrefix,
    options?.suffix,
  );
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
