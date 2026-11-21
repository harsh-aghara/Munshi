'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getDocTypeById } from '@/config/doctypes';
import { languages, getLanguageByCode } from '@/config/languages';
import { t } from '@/lib/i18n';
import { exportToPdf } from '@/lib/pdf';
import { globalAudioPlayer } from '@/lib/audio';
import { MunshiApiClient } from '@/lib/api-client';
import { LanguagePairSelector } from '@/components/common/LanguagePairSelector';
import { SaveStatus } from '@/components/document/SaveStatus';
import {
  RotateCcw,
  Sparkles,
  Globe,
  PenTool,
  Plus,
  ArrowLeft,
  Undo2,
  Redo2,
  Volume2,
  Square,
  Copy,
  Check,
  Printer,
  Send,
  Sun,
  Moon,
  Keyboard,
  User,
  Split,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';

export const TopBar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    draft,
    caseState,
    draftHistory,
    draftHistoryIndex,
    undoDraft,
    redoDraft,
    prefs,
    setPrefs,
    theme,
    setTheme,
    userProfile,
    setShowProfileModal,
    setShowShortcutsModal,
    setShowNewCaseModal,
    setShowSendModal,
    isPlayingTTS,
    setIsPlayingTTS,
    editorViewMode,
    setEditorViewMode,
  } = useMunshiStore();

  const [copied, setCopied] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const activeDocTypeId = draft?.docType || caseState?.docType || prefs.lastDocType || 'grievance';
  const docTypeDef = getDocTypeById(activeDocTypeId);
  const currentLang = getLanguageByCode(prefs.uiLang);

  // Compute document stats
  const fullText = draft ? draft.blocks.map((b) => b.text).join(' ') : '';
  const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

  const handleCopyText = async () => {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.blocks.map((b) => b.text).join('\n\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Copy failed', e);
    }
  };

  const handleExportPdf = () => {
    if (!draft) return;
    exportToPdf(draft.layout, draft.lang);
  };

  const handleToggleReadAloud = async () => {
    if (!draft) return;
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

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  };

  const handleSelectUiLang = (code: string) => {
    setPrefs({ uiLang: code });
    setLangMenuOpen(false);
  };

  const getTitle = () => {
    switch (activeView) {
      case 'home':
        return 'Munshi Studio';
      case 'editor':
        return docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : 'Document Editor';
      case 'documents':
        return 'Documents Library';
      case 'templates':
        return 'Writing Templates';
      case 'settings':
        return 'Preferences & Settings';
      default:
        return 'Munshi';
    }
  };

  return (
    <header
      id="app-topbar"
      className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-munshi-border bg-munshi-surface/95 backdrop-blur-md px-3 sm:px-5 select-none transition-colors"
    >
      {/* ======================= VIEW: EDITOR ======================= */}
      {activeView === 'editor' && draft ? (
        <div className="flex items-center justify-between w-full gap-2 sm:gap-4 min-w-0">
          {/* Left: Back button + Doc Title + Version + Word Count */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <IconButton
              label="Back to Studio (Ctrl+1)"
              size="sm"
              variant="ghost"
              onClick={() => setActiveView('home')}
              className="text-munshi-muted hover:text-munshi-foreground shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </IconButton>

            <div className="flex items-center gap-2 min-w-0">
              <span className="font-editorial text-base sm:text-lg font-semibold text-munshi-foreground truncate">
                {getTitle()}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-munshi-accent-soft text-munshi-accent-strong shrink-0">
                v{draft.version}
              </span>
            </div>

            {/* Document Metrics */}
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-munshi-muted border-l border-munshi-border pl-3">
              <span>{wordCount} words</span>
              <span>·</span>
              <span>~{readMinutes} min read</span>
            </div>
          </div>

          {/* Center: Language Pair & Save Status */}
          <div className="hidden md:flex items-center gap-3">
            <LanguagePairSelector compact />
            <SaveStatus />
          </div>

          {/* Right: Actions, Split View, Listen, PDF, Send, Theme */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Undo / Redo */}
            <div className="hidden sm:flex items-center border-r border-munshi-border pr-1 mr-0.5">
              <IconButton
                label="Undo (Ctrl+Z)"
                size="sm"
                variant="ghost"
                disabled={draftHistoryIndex <= 0}
                onClick={undoDraft}
                className="text-munshi-muted hover:text-munshi-foreground disabled:opacity-30"
              >
                <Undo2 className="h-4 w-4" />
              </IconButton>
              <IconButton
                label="Redo (Ctrl+Shift+Z)"
                size="sm"
                variant="ghost"
                disabled={draftHistoryIndex >= draftHistory.length - 1}
                onClick={redoDraft}
                className="text-munshi-muted hover:text-munshi-foreground disabled:opacity-30"
              >
                <Redo2 className="h-4 w-4" />
              </IconButton>
            </div>

            {/* Split View Toggle */}
            <button
              type="button"
              onClick={() =>
                setEditorViewMode(editorViewMode === 'side-by-side' ? 'single' : 'side-by-side')
              }
              title="Toggle Side-by-Side View (Ctrl+Shift+S)"
              className={`hidden sm:flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                editorViewMode === 'side-by-side'
                  ? 'bg-munshi-accent-soft text-munshi-accent-strong border-munshi-accent/40 font-semibold'
                  : 'bg-munshi-surface text-munshi-foreground border-munshi-border hover:bg-munshi-surface-subtle'
              }`}
            >
              <Split className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Split</span>
            </button>

            {/* Bulbul Listen */}
            <button
              type="button"
              onClick={handleToggleReadAloud}
              title={isPlayingTTS ? 'Stop Bulbul TTS' : 'Listen with Sarvam Bulbul TTS'}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                isPlayingTTS
                  ? 'bg-munshi-accent text-white border-munshi-accent animate-pulse font-semibold'
                  : 'bg-munshi-surface text-munshi-foreground border-munshi-border hover:bg-munshi-surface-subtle'
              }`}
            >
              {isPlayingTTS ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-munshi-accent" />
              )}
              <span className="hidden sm:inline">{isPlayingTTS ? 'Stop' : 'Listen'}</span>
            </button>

            {/* Copy */}
            <IconButton
              label={copied ? 'Copied to clipboard' : 'Copy document text'}
              size="sm"
              variant="outline"
              onClick={handleCopyText}
              className="text-munshi-foreground hover:bg-munshi-surface-subtle"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-munshi-success" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </IconButton>

            {/* Print / PDF */}
            <IconButton
              label="Print or Download PDF (Ctrl+P)"
              size="sm"
              variant="outline"
              onClick={handleExportPdf}
              className="text-munshi-foreground hover:bg-munshi-surface-subtle hidden sm:inline-flex"
            >
              <Printer className="h-3.5 w-3.5" />
            </IconButton>

            {/* Send */}
            <Button
              size="xs"
              variant="primary"
              icon={<Send className="h-3 w-3" />}
              onClick={() => setShowSendModal(true)}
              className="px-3"
            >
              <span>Send</span>
            </Button>

            {/* Theme Toggle */}
            <IconButton
              label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode (Ctrl+Shift+D)`}
              size="sm"
              variant="ghost"
              onClick={toggleTheme}
              className="text-munshi-muted hover:text-munshi-foreground"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </IconButton>
          </div>
        </div>
      ) : (
        /* ======================= VIEW: HOME / GENERAL ======================= */
        <div className="flex items-center justify-between w-full">
          {/* Left: Brand / Title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg bg-munshi-foreground text-munshi-surface font-serif text-sm font-bold"
            >
              मु
            </button>
            <div className="flex items-center gap-2">
              <span className="font-editorial text-lg font-semibold text-munshi-foreground">
                {getTitle()}
              </span>
            </div>
          </div>

          {/* Right: Actions, Language Switcher, Theme, Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* UI Language Switcher Dropdown (All Indian Languages) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen(!langMenuOpen)}
                title="Switch interface language"
                className="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 text-munshi-accent" />
                <span>{currentLang?.nativeLabel || 'English'}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>

              {langMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setLangMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-48 rounded-2xl border border-munshi-border bg-munshi-surface py-1.5 shadow-modal z-50 animate-in fade-in zoom-in-95 duration-100 max-h-72 overflow-y-auto">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border">
                      Interface Language
                    </div>
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => handleSelectUiLang(l.code)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                          prefs.uiLang === l.code
                            ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                            : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
                        }`}
                      >
                        <span>{l.nativeLabel}</span>
                        <span className="text-[11px] text-munshi-muted font-normal">
                          {l.label.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Dark / Light Theme Toggle */}
            <IconButton
              label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode (Ctrl+Shift+D)`}
              size="sm"
              variant="ghost"
              onClick={toggleTheme}
              className="text-munshi-muted hover:text-munshi-foreground"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </IconButton>

            {/* Keyboard Shortcuts (?) */}
            <IconButton
              label="Keyboard shortcuts (?)"
              size="sm"
              variant="ghost"
              onClick={() => setShowShortcutsModal(true)}
              className="text-munshi-muted hover:text-munshi-foreground hidden sm:inline-flex"
            >
              <Keyboard className="h-4 w-4" />
            </IconButton>

            {/* Sender Profile Button */}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              title={userProfile.fullName ? `Sender: ${userProfile.fullName}` : 'Set sender details'}
              className="flex items-center gap-1.5 px-2 py-1 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle transition-colors cursor-pointer text-xs"
            >
              <div className="h-5 w-5 rounded-md bg-munshi-accent-soft text-munshi-accent-strong flex items-center justify-center font-bold text-[10px]">
                {userProfile.fullName ? userProfile.fullName.charAt(0).toUpperCase() : <User className="h-3 w-3" />}
              </div>
              <span className="hidden sm:inline font-medium text-munshi-foreground max-w-24 truncate">
                {userProfile.fullName ? userProfile.fullName.split(' ')[0] : 'Profile'}
              </span>
            </button>

            {/* New Case Button if caseState or draft exists */}
            {(caseState || draft) && (
              <Button
                size="xs"
                variant="secondary"
                icon={<RotateCcw className="h-3 w-3 text-munshi-muted" />}
                onClick={() => setShowNewCaseModal(true)}
                title="Start a new blank draft"
              >
                <span className="hidden sm:inline">New Case</span>
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
