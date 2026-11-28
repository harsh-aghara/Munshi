export interface MailtoParams {
  to: string;
  subject: string;
  body: string;
}

export interface MailtoResult {
  url: string;
  isTruncated: boolean;
  copiedToClipboard: boolean;
  type: 'full' | 'clipboard_fallback';
}

const MAX_SAFE_URI_LENGTH = 1900; // Safe threshold under ~2000 chars

async function copyBodyAndBuildFallback(
  body: string,
  buildUrl: (bodyText: string) => string,
  shortBody: string,
): Promise<MailtoResult> {
  const fullUrl = buildUrl(body);
  if (fullUrl.length <= MAX_SAFE_URI_LENGTH) {
    return {
      url: fullUrl,
      isTruncated: false,
      copiedToClipboard: false,
      type: 'full',
    };
  }

  let copied = false;
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(body);
      copied = true;
    } catch (e) {
      console.warn('Clipboard write failed', e);
    }
  }

  return {
    url: buildUrl(shortBody),
    isTruncated: true,
    copiedToClipboard: copied,
    type: 'clipboard_fallback',
  };
}

/**
 * Builds a mailto link safely, falling back to clipboard copy when Indic UTF-8
 * encoding pushes the URI past browser length limits.
 */
export async function buildMailtoUrl(params: MailtoParams): Promise<MailtoResult> {
  const { to, subject, body } = params;
  return copyBodyAndBuildFallback(
    body,
    (text) =>
      `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`,
    '[Text copied to clipboard. Please paste here / कृपया यहाँ पेस्ट करें]',
  );
}

/**
 * Builds a web Gmail compose link with the same URI length safety check.
 */
export async function buildGmailUrl(params: MailtoParams): Promise<MailtoResult> {
  const { to, subject, body } = params;
  const base = 'https://mail.google.com/mail/?view=cm&fs=1';
  return copyBodyAndBuildFallback(
    body,
    (text) =>
      `${base}&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`,
    '[Text copied to clipboard. Please paste here]',
  );
}
