'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getDocTypeById } from '@/config/doctypes';
import { getLanguageByCode } from '@/config/languages';
import { MunshiApiClient } from '@/lib/api-client';
import { globalAudioPlayer } from '@/lib/audio';
import { LetterLayout } from './LetterLayout';
import { EmailLayout } from './EmailLayout';
import { ProseLayout } from './ProseLayout';
import { VerseLayout } from './VerseLayout';
import { Copy, Check, Volume2, Square, Download, Printer } from 'lucide-react';
import type { Draft } from '@/contracts';

interface DocumentCanvasProps {
  draft: Draft;
}

export const DocumentCanvas: React.FC<DocumentCanvasProps> = ({ draft }) => {
  const { prefs } = useMunshiStore();

  const [copied, setCopied] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const docTypeDef = getDocTypeById(draft.docType);
  const groundingPolicy = docTypeDef?.grounding || 'facts';
  const langDef = getLanguageByCode(draft.lang);

  const fontFamilyStyle = langDef?.fontFamily
    ? { fontFamily: langDef.fontFamily }
    : undefined;

  // 1. Copy document text to clipboard
  const handleCopy = async () => {
    const fullText = draft.blocks.map((b) => b.text).join('\n\n');
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 2. Bulbul TTS audio read-aloud for output document
  const handleToggleAudio = async () => {
    if (isPlayingAudio) {
      globalAudioPlayer.stop();
      setIsPlayingAudio(false);
      return;
    }

    if (!draft || draft.blocks.length === 0) return;
    globalAudioPlayer.stop();
    setIsPlayingAudio(true);

    try {
      for (const block of draft.blocks) {
        if (!block.text.trim()) continue;
        const chunks = await MunshiApiClient.textToSpeech(block.text, draft.lang);
        const cont = await globalAudioPlayer.playBase64Chunks(chunks);
        if (!cont) break;
      }
    } catch (e) {
      console.warn('Document audio playback failed', e);
    } finally {
      setIsPlayingAudio(false);
    }
  };

  // 3. Download document file
  const handleDownload = () => {
    if (typeof window === 'undefined') return;
    const fullText = draft.blocks.map((b) => b.text).join('\n\n');
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const cleanTitle = (draft.blocks.find((b) => b.role === 'subject')?.text || 'Munshi_Document')
      .replace(/^(subject|विषय|વિષય)\s*[:\-—]\s*/i, '')
      .replace(/[^a-zA-Z0-9_\-\u0900-\u0D7F]/g, '_')
      .slice(0, 36) || 'Munshi_Document';
    a.download = `${cleanTitle}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 4. Print document directly from print symbol
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const renderLayout = () => {
    switch (draft.layout) {
      case 'letter':
        return (
          <LetterLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'email':
        return (
          <EmailLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'verse':
        return (
          <VerseLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'prose':
      default:
        return (
          <ProseLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-start py-1 px-1 sm:px-2">
      {/* Compact, Content-Adaptive Document Sheet */}
      <div
        id="munshi-document-preview"
        style={fontFamilyStyle}
        className="document-sheet w-full max-w-[540px] xl:max-w-[580px] min-h-[460px] sm:min-h-[500px] rounded-xl sm:rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] p-5 sm:p-7 md:p-8 shadow-paper transition-all select-text"
      >
        {renderLayout()}
      </div>

      {/* Action buttons below the document: Copy, Read aloud, Download, Print (Mid-size icons) */}
      <div className="mt-3 flex items-center justify-center gap-2.5 select-none no-print">
        {/* Copy */}
        <button
          type="button"
          onClick={handleCopy}
          title={copied ? 'Copied!' : 'Copy document text'}
          className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
        >
          {copied ? (
            <Check className="w-4.5 h-4.5 text-emerald-600 stroke-[2.2]" />
          ) : (
            <Copy className="w-4.5 h-4.5 text-munshi-muted hover:text-munshi-foreground stroke-[1.8]" />
          )}
        </button>

        {/* Read aloud */}
        <button
          type="button"
          onClick={handleToggleAudio}
          title={isPlayingAudio ? 'Stop reading' : `Read aloud in ${langDef?.nativeLabel || 'document language'}`}
          className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95 ${
            isPlayingAudio
              ? 'border-munshi-accent bg-munshi-accent text-white animate-pulse'
              : 'border-munshi-border bg-munshi-surface text-munshi-foreground hover:bg-munshi-surface-subtle hover:text-munshi-accent'
          }`}
        >
          {isPlayingAudio ? (
            <Square className="w-4 h-4 fill-current stroke-current" />
          ) : (
            <Volume2 className="w-4.5 h-4.5 text-munshi-accent stroke-[1.8]" />
          )}
        </button>

        {/* Download */}
        <button
          type="button"
          onClick={handleDownload}
          title="Download document (.txt)"
          className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
        >
          <Download className="w-4.5 h-4.5 text-munshi-muted hover:text-munshi-foreground stroke-[1.8]" />
        </button>

        {/* Print */}
        <button
          type="button"
          onClick={handlePrint}
          title="Print document"
          className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
        >
          <Printer className="w-4.5 h-4.5 text-munshi-muted hover:text-munshi-foreground stroke-[1.8]" />
        </button>
      </div>
    </div>
  );
};
