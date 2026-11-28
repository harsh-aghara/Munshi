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
