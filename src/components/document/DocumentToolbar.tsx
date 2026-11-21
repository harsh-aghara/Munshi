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
      className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E7E3DC] bg-[#FFFFFF]/95 backdrop-blur-md px-4 sm:px-6 py-2.5 select-none"
    >
      {/* Left controls: Back, Title / DocType, SaveStatus, Undo/Redo */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <IconButton
          label="Back to New Draft"
          size="sm"
          variant="ghost"
          onClick={() => setActiveView('home')}
          className="text-[#77736D] hover:text-[#25231F]"
        >
          <ArrowLeft className="h-4 w-4" />
        </IconButton>

        {/* Save Status indicator */}
        <SaveStatus lastSaved={new Date()} />

        {/* Undo / Redo & Version */}
        <div className="flex items-center gap-1 border-l border-[#E7E3DC] pl-2 sm:pl-3">
          <IconButton
            label="Undo (Ctrl+Z)"
            size="xs"
            variant="ghost"
            disabled={draftHistoryIndex <= 0}
            onClick={undoDraft}
            className="text-[#77736D] hover:text-[#25231F]"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Redo (Ctrl+Y)"
            size="xs"
            variant="ghost"
            disabled={draftHistoryIndex >= draftHistory.length - 1}
            onClick={redoDraft}
            className="text-[#77736D] hover:text-[#25231F]"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </IconButton>
          <span className="font-mono text-[11px] text-[#77736D] ml-1">
            v{draftHistoryIndex + 1}
          </span>
        </div>

        {/* Diff Toggle */}
        {previousDraft && (
          <button
            type="button"
            onClick={onToggleDiff}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              showDiff
                ? 'bg-[#F3E8E0] text-[#8B4F35] border-[#E0D0C5]'
                : 'bg-[#FFFFFF] text-[#77736D] border-[#E7E3DC] hover:bg-[#F7F6F2]'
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
            className="flex items-center gap-1.5 rounded-lg border border-[#E7E3DC] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#25231F] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            <PenTool className="h-3 w-3 text-[#B66B45]" />
            <span className="capitalize">
              {prefs.tone && 'id' in prefs.tone ? prefs.tone.id : 'Formal'}
            </span>
            <ChevronDown className="h-3 w-3 text-[#77736D]" />
          </button>

          {toneDropdownOpen && (
            <div className="absolute left-0 sm:right-0 sm:left-auto mt-1 w-44 rounded-xl border border-[#E7E3DC] bg-[#FFFFFF] p-1.5 shadow-flyout z-50">
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#77736D]">
                Writing Tone
              </div>
              {availableTones.map((tDef) => (
                <button
                  key={tDef.id}
                  type="button"
                  onClick={() => handleSelectTone(tDef.id)}
                  className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-medium capitalize flex items-center justify-between ${
                    prefs.tone && 'id' in prefs.tone && prefs.tone.id === tDef.id
                      ? 'bg-[#F3E8E0] text-[#8B4F35]'
                      : 'text-[#25231F] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span>{tDef.id}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Language Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setLangDropdownOpen(!langDropdownOpen)}
            className="flex items-center gap-1.5 rounded-lg border border-[#E7E3DC] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#25231F] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            <Languages className="h-3 w-3 text-[#77736D]" />
            <span className="uppercase font-mono text-[11px]">{draft.lang}</span>
            <ChevronDown className="h-3 w-3 text-[#77736D]" />
          </button>

          {langDropdownOpen && (
            <div className="absolute right-0 mt-1 w-52 max-h-64 overflow-y-auto rounded-xl border border-[#E7E3DC] bg-[#FFFFFF] p-1.5 shadow-flyout z-50">
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#77736D]">
                Translate Document
              </div>
              {getDocumentLanguages().map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setLangDropdownOpen(false);
                    setShowLangChangeDialog({ targetLang: lang.code as any });
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center justify-between ${
                    draft.lang === lang.code
                      ? 'bg-[#F3E8E0] font-medium text-[#8B4F35]'
                      : 'text-[#25231F] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <span>{lang.label}</span>
                  <span className="text-[10px] text-[#77736D]">{lang.script}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Read Aloud Button */}
        <button
          type="button"
          onClick={handleToggleReadAloud}
          className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            isPlayingTTS
              ? 'border-[#B66B45] bg-[#F3E8E0] text-[#8B4F35] animate-pulse'
              : 'border-[#E7E3DC] bg-[#FFFFFF] text-[#25231F] hover:bg-[#F7F6F2]'
          }`}
          title="Read document aloud (Bulbul TTS)"
        >
          {isPlayingTTS ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" />
              <span className="hidden sm:inline">Stop</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[#77736D]" />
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
            <Check className="h-3.5 w-3.5 text-[#397A59]" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#77736D]" />
          )}
        </IconButton>

        {/* PDF Export / Print */}
        <IconButton
          label="Export as PDF"
          size="sm"
          variant="secondary"
          onClick={handleExportPdf}
        >
          <Printer className="h-3.5 w-3.5 text-[#77736D]" />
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
