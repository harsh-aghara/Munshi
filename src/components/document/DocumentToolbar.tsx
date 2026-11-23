'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getDocTypeById } from '@/config/doctypes';
import { getLanguageByCode, getDocumentLanguages } from '@/config/languages';
import { getTonesForCategory, isToneAllowedForType } from '@/config/tones';
import { exportToPdf } from '@/lib/pdf';
import { globalAudioPlayer } from '@/lib/audio';
import { MunshiApiClient } from '@/lib/api-client';
import { t } from '@/lib/i18n';
import { SaveStatus } from './SaveStatus';
import {
  ArrowLeft,
  PenTool,
  Languages,
  Undo2,
  Redo2,
  GitCompare,
  Volume2,
  Square,
  Copy,
  Check,
  Download,
  Printer,
  Send,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { SelectDropdown } from '@/components/ui/SelectDropdown';

interface DocumentToolbarProps {
  showDiff: boolean;
  onToggleDiff: () => void;
  showFactsDrawer: boolean;
  onToggleFactsDrawer: () => void;
}

export const DocumentToolbar: React.FC<DocumentToolbarProps> = ({
  showDiff,
  onToggleDiff,
  showFactsDrawer,
  onToggleFactsDrawer,
}) => {
  const {
    draft,
    draftHistory,
    draftHistoryIndex,
    undoDraft,
    redoDraft,
    prefs,
    setPrefs,
    caseState,
    setDraft,
    setLoading,
    setError,
    isPlayingTTS,
    setIsPlayingTTS,
    setShowSendModal,
    setShowLangChangeDialog,
    setActiveView,
  } = useMunshiStore();

  const [copied, setCopied] = useState(false);

  if (!draft) return null;

  const activeDocTypeId = draft.docType || caseState?.docType || prefs.lastDocType || 'grievance';
  const docTypeDef = getDocTypeById(activeDocTypeId);
  const categoryId = docTypeDef?.category || 'complaints';
  const allowedTones = docTypeDef?.allowedTones || 'all';
  const availableTones = getTonesForCategory(categoryId).filter((tone) =>
    isToneAllowedForType(tone.id, allowedTones, categoryId)
  );

  const previousDraft = draftHistoryIndex > 0 ? draftHistory[draftHistoryIndex - 1] : null;

  // Copy text to clipboard
  const handleCopyText = async () => {
    const fullText = draft.blocks.map((b) => b.text).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Copy failed', e);
    }
  };

  // Export PDF
  const handleExportPdf = () => {
    exportToPdf(draft.layout, draft.lang);
  };

  // Read Aloud with Bulbul TTS
  const handleToggleReadAloud = async () => {
    if (isPlayingTTS) {
      globalAudioPlayer.stop();
      setIsPlayingTTS(false, null);
      return;
    }

    if (draft.blocks.length === 0) return;

    globalAudioPlayer.stop();
    setIsPlayingTTS(true);

    try {
      for (const block of draft.blocks) {
        if (!block.text.trim()) continue;
        if (!useMunshiStore.getState().isPlayingTTS) break;

        setIsPlayingTTS(true, block.id);
        const audioChunks = await MunshiApiClient.textToSpeech(block.text, draft.lang);

        if (!useMunshiStore.getState().isPlayingTTS) break;

        const finished = await globalAudioPlayer.playBase64Chunks(audioChunks);
        if (!finished || !useMunshiStore.getState().isPlayingTTS) break;
      }
    } catch (e) {
      console.warn('TTS playback error', e);
    } finally {
      globalAudioPlayer.stop();
      setIsPlayingTTS(false, null);
    }
  };

  // Tone Switcher
  const handleSelectTone = async (toneId: string) => {
    if (!caseState) {
      setPrefs({ tone: { id: toneId } });
      return;
    }

    try {
      setLoading(true, `Refining document tone to ${toneId}...`);
      setPrefs({ tone: { id: toneId } });

      const targetLang =
        prefs.letterLang === 'same'
          ? caseState.inputLang || 'en-IN'
          : prefs.letterLang;

      const newDraft = await MunshiApiClient.streamDraft(
        {
          case: caseState,
          letterLang: targetLang,
          tone: { id: toneId },
          params: caseState.params || {},
          today: new Date().toISOString().split('T')[0],
          toneChange: { id: toneId },
          currentDraft: draft,
        },
        () => {}
      );

      setDraft(newDraft, true);
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="document-toolbar"
      className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-munshi-border bg-munshi-surface/95 backdrop-blur-md px-4 sm:px-6 py-2.5 select-none"
    >
      {/* Left controls: Back, Title / DocType, SaveStatus, Undo/Redo */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <IconButton
          label="Back to New Draft"
          size="sm"
          variant="ghost"
          onClick={() => setActiveView('home')}
          className="text-munshi-muted hover:text-munshi-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </IconButton>

        {/* Save Status indicator */}
        <SaveStatus lastSaved={new Date()} />

        {/* Undo / Redo & Version */}
        <div className="flex items-center gap-1 border-l border-munshi-border pl-2 sm:pl-3">
          <IconButton
            label="Undo (Ctrl+Z)"
            size="xs"
            variant="ghost"
            disabled={draftHistoryIndex <= 0}
            onClick={undoDraft}
            className="text-munshi-muted hover:text-munshi-foreground"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Redo (Ctrl+Y)"
            size="xs"
            variant="ghost"
            disabled={draftHistoryIndex >= draftHistory.length - 1}
            onClick={redoDraft}
            className="text-munshi-muted hover:text-munshi-foreground"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </IconButton>
          <span className="font-mono text-[11px] text-munshi-muted ml-1">
            v{draftHistoryIndex + 1}
          </span>
        </div>

        {/* Diff Toggle */}
        {previousDraft && (
          <button
            type="button"
            onClick={onToggleDiff}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
              showDiff
                ? 'bg-munshi-accent-soft text-munshi-accent-strong border-munshi-accent/40'
                : 'bg-munshi-surface text-munshi-muted border-munshi-border hover:bg-munshi-surface-subtle hover:text-munshi-foreground'
            }`}
          >
            <GitCompare className="h-3 w-3" />
            <span className="hidden sm:inline">{showDiff ? 'Hide diff' : 'Diff'}</span>
          </button>
        )}
      </div>

      {/* Center/Right controls: Tone, Language, Read Aloud, Export, Send */}
      <div className="flex items-center gap-2">
        {/* Tone Selector (Portal rendered with collision flipping) */}
        <SelectDropdown
          value={prefs.tone && 'id' in prefs.tone ? prefs.tone.id : 'formal'}
          options={availableTones.map((tDef) => ({
            value: tDef.id,
            label: t(`tone.${tDef.id}`, prefs.uiLang) || tDef.id,
          }))}
          onChange={handleSelectTone}
          icon={<PenTool className="h-3 w-3 text-munshi-accent" />}
          title={t('settings.tone', prefs.uiLang) || 'Writing Tone'}
          headerTitle={t('settings.tone', prefs.uiLang) || 'Writing Tone'}
          menuClassName="w-48"
          buttonClassName="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs capitalize"
        />

        {/* Language Selector (Portal rendered with collision flipping) */}
        <SelectDropdown
          value={draft.lang}
          options={getDocumentLanguages().map((lang) => ({
            value: lang.code,
            label: lang.nativeLabel || lang.label,
            secondaryLabel: lang.label.split(' ')[0],
          }))}
          onChange={(code) => setShowLangChangeDialog({ targetLang: code as any })}
          icon={<Languages className="h-3 w-3 text-munshi-muted" />}
          title={t('settings.doc_language', prefs.uiLang) || 'Translate Document'}
          headerTitle={t('settings.doc_language', prefs.uiLang) || 'Translate Document'}
          menuAlign="right"
          menuClassName="w-56"
          buttonClassName="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs"
        />

        {/* Read Aloud Button [Listen] */}
        <button
          type="button"
          onClick={handleToggleReadAloud}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer shadow-2xs ${
            isPlayingTTS
              ? 'border-munshi-accent bg-munshi-accent text-white font-semibold animate-pulse'
              : 'border-munshi-border bg-munshi-surface text-munshi-foreground hover:bg-munshi-surface-subtle'
          }`}
          title="Read document aloud"
        >
          {isPlayingTTS ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-munshi-muted" />
              <span>Listen</span>
            </>
          )}
        </button>

        {/* Copy Button [Copy] */}
        <button
          type="button"
          onClick={handleCopyText}
          className="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle px-2.5 py-1 text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs"
          title="Copy full text"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-munshi-success" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-munshi-muted" />
              <span>Copy</span>
            </>
          )}
        </button>

        {/* Download Button [Download] */}
        <button
          type="button"
          onClick={handleExportPdf}
          className="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle px-2.5 py-1 text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs"
          title="Download PDF"
        >
          <Download className="h-3.5 w-3.5 text-munshi-muted" />
          <span>Download</span>
        </button>

        {/* Print Button [Print] */}
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined') window.print();
          }}
          className="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle px-2.5 py-1 text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs"
          title="Print document"
        >
          <Printer className="h-3.5 w-3.5 text-munshi-muted" />
          <span>Print</span>
        </button>

        {/* Send / Mail Handoff */}
        <Button
          size="xs"
          variant={docTypeDef?.sendable ? 'accent' : 'secondary'}
          icon={<Send className="h-3 w-3" />}
          onClick={() => setShowSendModal(true)}
        >
          <span>Send</span>
        </Button>

        {/* Toggle Facts & Grounding Drawer */}
        {caseState && (caseState.facts.length > 0 || caseState.docs.length > 0) && (
          <IconButton
            label={showFactsDrawer ? 'Hide Facts Drawer' : 'Show Case Facts'}
            size="sm"
            variant={showFactsDrawer ? 'subtle' : 'ghost'}
            onClick={onToggleFactsDrawer}
          >
            <Layers className="h-3.5 w-3.5" />
          </IconButton>
        )}
      </div>
    </div>
  );
};
