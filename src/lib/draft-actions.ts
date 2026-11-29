import type { Draft } from '@/contracts';
import { MunshiApiClient } from '@/lib/api-client';
import { globalAudioPlayer } from '@/lib/audio';
import { formatDraftPlainText } from '@/lib/document-blocks';

export async function copyDraftToClipboard(draft: Draft): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(formatDraftPlainText(draft));
    return true;
  } catch (err) {
    console.warn('Copy failed', err);
    return false;
  }
}

export async function toggleDraftReadAloud(options: {
  draft: Draft | null;
  isPlayingTTS: boolean;
  isStillPlaying: () => boolean;
  setIsPlayingTTS: (playing: boolean, blockId?: string | null) => void;
}): Promise<void> {
  const { draft, isPlayingTTS, isStillPlaying, setIsPlayingTTS } = options;

  if (isPlayingTTS) {
    globalAudioPlayer.stop();
    setIsPlayingTTS(false, null);
    return;
  }

  if (!draft || draft.blocks.length === 0) return;

  globalAudioPlayer.stop();
  setIsPlayingTTS(true);

  try {
    for (const block of draft.blocks) {
      if (!block.text.trim()) continue;
      if (!isStillPlaying()) break;

      setIsPlayingTTS(true, block.id);
      const audioChunks = await MunshiApiClient.textToSpeech(block.text, draft.lang);
      if (!isStillPlaying()) break;

      const finished = await globalAudioPlayer.playBase64Chunks(audioChunks);
      if (!finished || !isStillPlaying()) break;
    }
  } catch (err) {
    console.warn('TTS playback error', err);
  } finally {
    globalAudioPlayer.stop();
    setIsPlayingTTS(false, null);
  }
}

export function printElementContent(element: HTMLElement | null, fontFamily?: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!element) {
    window.print();
    return;
  }

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  const headStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((node) => node.outerHTML)
    .join('\n');

  doc.open();
  doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    ${headStyles}
    <style>
      @page { size: A4; margin: 2cm; }
      html, body { background: #ffffff !important; color: #111111 !important; margin: 0; padding: 0; }
      body { ${fontFamily ? `font-family: ${fontFamily};` : ''} }
    </style>
  </head>
  <body>
    <div class="text-sm leading-relaxed">${element.innerHTML}</div>
  </body>
</html>`);
  doc.close();

  const cleanup = () => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  };

  win.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(() => {
    win.focus();
    win.print();
    setTimeout(cleanup, 1000);
  }, 150);
}
