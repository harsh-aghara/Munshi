'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { globalAudioPlayer } from '@/lib/audio';
import { languages, getLanguageByCode } from '@/config/languages';
import { getDocTypeById } from '@/config/doctypes';
import { LetterLayout } from './LetterLayout';
import { EmailLayout } from './EmailLayout';
import { ProseLayout } from './ProseLayout';
import { VerseLayout } from './VerseLayout';
import {
  Sparkles,
  Volume2,
  Square,
  Copy,
  Check,
  Languages,
  CheckCircle2,
  Download,
  Printer,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Draft } from '@/contracts';

interface InputLanguageCompanionPageProps {
  primaryDraft: Draft;
  targetLangCode?: string;
  onTargetLangChange?: (code: string) => void;
  onDraftGenerated?: (draft: Draft) => void;
}

export const InputLanguageCompanionPage: React.FC<InputLanguageCompanionPageProps> = ({
  primaryDraft,
  targetLangCode = 'hi-IN',
  onDraftGenerated,
}) => {
  const { setDraft, setLoading, setError } = useMunshiStore();

  const [translatedDraft, setTranslatedDraft] = useState<Draft | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [copied, setCopied] = useState(false);

  const targetLangDef = getLanguageByCode(targetLangCode) || languages[1];
  const primaryLangDef = getLanguageByCode(primaryDraft.lang) || languages[0];
  const docTypeDef = getDocTypeById(primaryDraft.docType);
  const groundingPolicy = docTypeDef?.grounding || 'facts';

  // If language changed or primary version updated, reset companion for regeneration
  useEffect(() => {
    if (translatedDraft && translatedDraft.lang !== targetLangCode) {
      setTranslatedDraft(null);
    }
  }, [targetLangCode, primaryDraft.version]);

  const handleGenerate = async (overrideTargetLang?: string): Promise<Draft | null> => {
    const langToUse = overrideTargetLang || targetLangCode;
    try {
      setIsTranslating(true);
      setLoading(true, `Translating document into ${getLanguageByCode(langToUse)?.nativeLabel || langToUse}...`);

      const result = await MunshiApiClient.translateDraft(primaryDraft, langToUse);
      setTranslatedDraft(result);
      if (onDraftGenerated) {
        onDraftGenerated(result);
      }
      return result;
    } catch (err: any) {
      setError(err);
      return null;
    } finally {
      setIsTranslating(false);
      setLoading(false);
    }
  };

  // 1. Copy translated text
  const handleCopyAction = async () => {
    let doc = translatedDraft;
    if (!doc) {
      doc = await handleGenerate();
      if (!doc) return;
    }
    const fullText = doc.blocks.map((b) => b.text).join('\n\n');
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 2. Read aloud Bulbul TTS
  const handleAudioAction = async () => {
    if (isPlayingAudio) {
      globalAudioPlayer.stop();
      setIsPlayingAudio(false);
      return;
    }

    let doc = translatedDraft;
    if (!doc) {
      doc = await handleGenerate();
      if (!doc) return;
    }

    globalAudioPlayer.stop();
    setIsPlayingAudio(true);

    try {
      for (const block of doc.blocks) {
        if (!block.text.trim()) continue;
        const chunks = await MunshiApiClient.textToSpeech(block.text, doc.lang);
        const cont = await globalAudioPlayer.playBase64Chunks(chunks);
        if (!cont) break;
      }
    } catch (e) {
      console.warn('Companion audio playback failed', e);
    } finally {
      setIsPlayingAudio(false);
    }
  };

  // 3. Download translated text file
  const handleDownloadAction = async () => {
    let doc = translatedDraft;
    if (!doc) {
      doc = await handleGenerate();
      if (!doc) return;
    }
    if (typeof window === 'undefined') return;
    const fullText = doc.blocks.map((b) => b.text).join('\n\n');
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const cleanTitle = (doc.blocks.find((b) => b.role === 'subject')?.text || 'Munshi_Document')
      .replace(/^(subject|विषय|વિષય)\s*[:\-—]\s*/i, '')
      .replace(/[^a-zA-Z0-9_\-\u0900-\u0D7F]/g, '_')
      .slice(0, 36) || 'Munshi_Document';
    a.download = `${cleanTitle}_${doc.lang}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 4. Print directly from print symbol
  const handlePrintAction = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const fontFamilyStyle = targetLangDef?.fontFamily
    ? { fontFamily: targetLangDef.fontFamily }
    : undefined;

  const renderTranslatedLayout = () => {
    if (!translatedDraft) return null;

    switch (translatedDraft.layout) {
      case 'letter':
        return (
          <LetterLayout
            blocks={translatedDraft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'email':
        return (
          <EmailLayout
            blocks={translatedDraft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'verse':
        return (
          <VerseLayout
            blocks={translatedDraft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'prose':
      default:
        return (
          <ProseLayout
            blocks={translatedDraft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
    }
  };

  return (
    <div className="w-full flex flex-col items-center select-text py-1 px-1 sm:px-2">
      {/* Main Sheet Container */}
      {!translatedDraft ? (
        /* Empty / Generation Proposal Sheet */
        <div className="document-sheet w-full max-w-[540px] xl:max-w-[580px] min-h-[460px] sm:min-h-[500px] rounded-xl sm:rounded-2xl border border-munshi-border bg-munshi-surface p-6 sm:p-8 flex flex-col items-center justify-center text-center shadow-paper transition-all">
          <div className="w-12 h-12 rounded-2xl bg-munshi-accent-soft text-munshi-accent-strong flex items-center justify-center mb-4">
            <Languages className="w-6 h-6 text-munshi-accent" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-munshi-surface-subtle border border-munshi-border text-[11px] font-medium text-munshi-muted mb-2">
            <span>Input Language: {targetLangDef.nativeLabel}</span>
          </div>

          <h3 className="font-editorial text-2xl font-semibold text-munshi-foreground mb-2">
            Generate in {targetLangDef.nativeLabel}
          </h3>

          <p className="text-xs sm:text-sm text-munshi-muted max-w-sm mb-6 leading-relaxed">
            Your primary draft is prepared in {primaryLangDef.nativeLabel}. Munshi can generate an identical parallel version in {targetLangDef.nativeLabel} keeping all legal structures, dates, and official terms verified.
          </p>

          <div className="w-full max-w-xs space-y-2 mb-6 text-left">
            <div className="flex items-center gap-2 text-xs text-munshi-foreground/90">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Accurate native Indic script formatting</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-munshi-foreground/90">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Verifies citations and identifier preservation</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-munshi-foreground/90">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Bilingual dual-language submission ready</span>
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            isLoading={isTranslating}
            onClick={() => handleGenerate()}
            icon={<Sparkles className="w-4 h-4" />}
            className="px-6 font-semibold shadow-xs"
          >
            <span>Generate in {targetLangDef.nativeLabel}</span>
          </Button>
        </div>
      ) : (
        /* Generated Translated Document Sheet */
        <div
          id="munshi-document-companion"
          style={fontFamilyStyle}
          className="document-sheet w-full max-w-[540px] xl:max-w-[580px] min-h-[460px] sm:min-h-[500px] rounded-xl sm:rounded-2xl border border-munshi-border bg-[#FFFFFF] p-5 sm:p-7 md:p-8 shadow-paper transition-all select-text"
        >
          {renderTranslatedLayout()}
        </div>
      )}

      {/* Action buttons below the document: Copy, Read aloud, Download, Print (Mid-size icons) */}
      <div className="mt-3 flex items-center justify-center gap-2.5 select-none no-print">
        {/* Copy */}
        <button
          type="button"
          onClick={handleCopyAction}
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
          onClick={handleAudioAction}
          title={isPlayingAudio ? 'Stop reading' : `Read aloud in ${targetLangDef.nativeLabel}`}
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
          onClick={handleDownloadAction}
          title={`Download translated document (${targetLangDef.nativeLabel})`}
          className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
        >
          <Download className="w-4.5 h-4.5 text-munshi-muted hover:text-munshi-foreground stroke-[1.8]" />
        </button>

        {/* Print */}
        <button
          type="button"
          onClick={handlePrintAction}
          title="Print document"
          className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground flex items-center justify-center transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
        >
          <Printer className="w-4.5 h-4.5 text-munshi-muted hover:text-munshi-foreground stroke-[1.8]" />
        </button>
      </div>
    </div>
  );
};
