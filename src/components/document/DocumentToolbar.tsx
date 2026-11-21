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
  Printer,
  Send,
  ChevronDown,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';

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
  const [toneDropdownOpen, setToneDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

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
    setToneDropdownOpen(false);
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
        {/* Tone Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setToneDropdownOpen(!toneDropdownOpen)}
            className="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs"
          >
            <PenTool className="h-3 w-3 text-munshi-accent" />
            <span className="capitalize">
              {prefs.tone && 'id' in prefs.tone ? prefs.tone.id : 'Formal'}
            </span>
            <ChevronDown className="h-3 w-3 text-munshi-muted" />
          </button>

          {toneDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setToneDropdownOpen(false)}
              />
              <div className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-48 rounded-2xl border border-munshi-border bg-munshi-surface p-1.5 shadow-modal z-50 animate-in fade-in zoom-in-95 duration-100 max-h-60 overflow-y-auto scrollbar-thin">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border mb-1">
                  {t('settings.tone', prefs.uiLang) || 'Writing Tone'}
                </div>
                <div className="space-y-0.5">
                  {availableTones.map((tDef) => (
                    <button
                      key={tDef.id}
                      type="button"
                      onClick={() => handleSelectTone(tDef.id)}
                      className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium capitalize flex items-center justify-between transition-colors cursor-pointer ${
                        prefs.tone && 'id' in prefs.tone && prefs.tone.id === tDef.id
                          ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                          : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
                      }`}
                    >
                      <span>{t(`tone.${tDef.id}`, prefs.uiLang) || tDef.id}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Language Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setLangDropdownOpen(!langDropdownOpen)}
            className="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs"
          >
            <Languages className="h-3 w-3 text-munshi-muted" />
            <span className="uppercase font-mono text-[11px]">{draft.lang}</span>
            <ChevronDown className="h-3 w-3 text-munshi-muted" />
          </button>

          {langDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setLangDropdownOpen(false)}
              />
              <div className="absolute right-0 mt-1.5 w-56 max-h-64 overflow-y-auto scrollbar-thin rounded-2xl border border-munshi-border bg-munshi-surface p-1.5 shadow-modal z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border mb-1">
                  {t('settings.doc_language', prefs.uiLang) || 'Translate Document'}
                </div>
                <div className="space-y-0.5">
                  {getDocumentLanguages().map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLangDropdownOpen(false);
                        setShowLangChangeDialog({ targetLang: lang.code as any });
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        draft.lang === lang.code
                          ? 'bg-munshi-accent-soft font-semibold text-munshi-accent-strong'
                          : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
                      }`}
                    >
                      <span>{lang.nativeLabel || lang.label}</span>
                      <span className="text-[10px] text-munshi-muted">{lang.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Read Aloud Button */}
        <button
          type="button"
          onClick={handleToggleReadAloud}
          className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            isPlayingTTS
              ? 'border-munshi-accent bg-munshi-accent-soft text-munshi-accent-strong animate-pulse'
              : 'border-munshi-border bg-munshi-surface text-munshi-foreground hover:bg-munshi-surface-subtle'
          }`}
          title="Read document aloud"
        >
          {isPlayingTTS ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" />
              <span className="hidden sm:inline">Stop</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-munshi-muted" />
              <span className="hidden sm:inline">Listen</span>
            </>
          )}
        </button>

        {/* Copy Button */}
        <IconButton
          label="Copy full text"
          size="sm"
          variant="secondary"
          onClick={handleCopyText}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-munshi-success" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-munshi-muted" />
          )}
        </IconButton>

        {/* PDF Export / Print */}
        <IconButton
          label="Export as PDF"
          size="sm"
          variant="secondary"
          onClick={handleExportPdf}
        >
          <Printer className="h-3.5 w-3.5 text-munshi-muted" />
        </IconButton>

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
