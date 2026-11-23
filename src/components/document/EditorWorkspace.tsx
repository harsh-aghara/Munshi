'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { DocumentCanvas } from './DocumentCanvas';
import { PreDraftConsultation } from './PreDraftConsultation';
import { FloatingCorrectionBar } from './FloatingCorrectionBar';
import { SideBySideEditor } from './SideBySideEditor';
import { VerifyTranslationDrawer } from './VerifyTranslationDrawer';
import { getDocTypeById } from '@/config/doctypes';
import { languages, getLanguageByCode } from '@/config/languages';
import { getTonesForCategory, isToneAllowedForType } from '@/config/tones';
import { MunshiApiClient } from '@/lib/api-client';
import { globalAudioPlayer } from '@/lib/audio';
import { t } from '@/lib/i18n';
import {
  ArrowLeft,
  Volume2,
  Square,
  Copy,
  Check,
  Download,
  Printer,
  Languages,
  UserCheck,
  UserX,
  PenTool,
  AlertCircle,
  Bookmark,
  X,
  PenLine,
  FileText,
  Clock,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { getSavedDocuments, type SavedDocument } from '@/lib/documents-storage';
import { IconButton } from '@/components/ui/IconButton';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import { HeaderControls } from '@/components/common/HeaderControls';

const EditorEmptyState: React.FC = () => {
  const { prefs, resetNewCase, setActiveView, openSavedDraft } = useMunshiStore();
  const [savedDocs, setSavedDocs] = useState<SavedDocument[]>([]);

  useEffect(() => {
    setSavedDocs(getSavedDocuments());
  }, []);

  return (
    <div className="w-full max-w-xl mx-auto min-h-[75vh] flex flex-col items-center justify-center text-center px-4 py-12 animate-in fade-in duration-200">
      {/* Desk illustration / icon badge */}
      <div className="w-14 h-14 rounded-2xl bg-munshi-surface border border-munshi-border shadow-xs flex items-center justify-center text-munshi-accent mb-5">
        <PenTool className="w-6 h-6 stroke-[1.6]" />
      </div>

      <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-munshi-foreground mb-2.5 tracking-tight">
        Your writing desk is clear
      </h2>

      <p className="text-xs sm:text-sm text-munshi-muted max-w-md mx-auto leading-relaxed mb-6 font-sans">
        There is no active document on your desk right now. Dictate your thoughts or type in the studio to craft an authentic, structured draft, or resume a recent draft below.
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            resetNewCase();
            setActiveView('home');
          }}
          className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-munshi-accent text-white font-medium text-xs sm:text-sm hover:bg-munshi-accent-strong transition-all cursor-pointer shadow-xs active:scale-[0.98]"
        >
          <PenLine className="w-4 h-4" />
          <span>Start a New Draft</span>
        </button>
      </div>

      {/* Quick Access to Recent Drafts */}
      {savedDocs.length > 0 && (
        <div className="w-full mt-10 pt-6 border-t border-munshi-border/80 text-left">
          <div className="flex items-center justify-between mb-3 px-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-munshi-muted flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Pick up a recent draft</span>
            </span>
            <span className="text-[11px] text-munshi-muted font-mono">
              {savedDocs.length} saved
            </span>
          </div>

          <div className="space-y-2">
            {savedDocs.slice(0, 3).map((doc) => {
              const docTypeDef = getDocTypeById(doc.docType);
              return (
                <div
                  key={doc.id}
                  onClick={() => openSavedDraft(doc)}
                  className="flex items-center justify-between p-3 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle transition-all cursor-pointer group shadow-2xs hover:border-munshi-accent/40"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-munshi-surface-subtle border border-munshi-border flex items-center justify-center text-munshi-muted group-hover:text-munshi-accent group-hover:border-munshi-accent/30 transition-colors shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-munshi-foreground truncate group-hover:text-munshi-accent transition-colors">
                        {doc.title || 'Untitled Draft'}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-munshi-muted mt-0.5">
                        <span>{docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : doc.docType}</span>
                        <span>•</span>
                        <span className="uppercase">{doc.lang?.split('-')[0]}</span>
                        <span>•</span>
                        <span>{new Date(doc.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 pl-3 shrink-0">
                    <span className="text-xs font-medium text-munshi-accent opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      Open <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const EditorWorkspace: React.FC = () => {
  const {
    draft,
    setDraft,
    caseState,
    draftHistory,
    draftHistoryIndex,
    prefs,
    setPrefs,
    isLoading,
    loadingMessage,
    statusNotification,
    setLoading,
    notifySuccess,
    setError,
    setActiveView,
    editorViewMode,
    isPlayingTTS,
    setIsPlayingTTS,
    userProfile,
    updateDraftBlock,
    commitDraftBlockEdit,
    setShowProfileModal,
    saveCurrentDraft,
    closeActiveDraft,
    openSavedDraft,
    resetNewCase,
  } = useMunshiStore();

  const [copied, setCopied] = useState(false);
  const [savedRecently, setSavedRecently] = useState(false);
  const [verifyDrawerOpen, setVerifyDrawerOpen] = useState(false);
  const [senderMode, setSenderMode] = useState<'profile' | 'custom' | null>(null);
  const [confirmAction, setConfirmAction] = useState<'print' | 'download' | null>(null);

  // Keyboard shortcut Ctrl+S / Cmd+S to save draft
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (draft) {
          handleSaveDraft();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [draft]);

  const handleSaveDraft = () => {
    if (!draft) return;
    saveCurrentDraft();
    setSavedRecently(true);
    notifySuccess('Saved to studio');
    setTimeout(() => setSavedRecently(false), 2000);
  };

  const handleCloseDraft = () => {
    if (draft) {
      saveCurrentDraft();
    }
    closeActiveDraft();
  };

  const activeDocTypeId = draft?.docType || caseState?.docType || prefs.lastDocType || 'grievance';
  const docTypeDef = getDocTypeById(activeDocTypeId);
  const categoryId = docTypeDef?.category || 'complaints';
  const allowedTones = docTypeDef?.allowedTones || 'all';
  const availableTones = getTonesForCategory(categoryId).filter((tone) =>
    isToneAllowedForType(tone.id, allowedTones, categoryId)
  );

  const previousDraft =
    draftHistoryIndex > 0 ? draftHistory[draftHistoryIndex - 1] : null;

  // Determine input/spoken language vs output document language
  const inputLangCode =
    caseState?.inputLang ||
    (prefs.dictationLang !== 'auto' ? prefs.dictationLang : null);
  const outputLangCode = draft?.lang || 'en-IN';
  const showVerifyButton = Boolean(
    inputLangCode && outputLangCode && inputLangCode !== outputLangCode
  );
  const inputLangDef = inputLangCode ? getLanguageByCode(inputLangCode) : null;

  // Derive chat name / document title (clean subject or docType)
  const getChatTitle = () => {
    if (draft?.blocks) {
      const subjectBlock = draft.blocks.find(
        (b) => b.role === 'subject' && b.text.trim().length > 0
      );
      if (subjectBlock) {
        const cleanSubject = subjectBlock.text
          .replace(/^(subject|विषय|વિષય)\s*[:\-—]\s*/i, '')
          .trim();
        if (cleanSubject.length > 0) {
          return cleanSubject.length > 40 ? `${cleanSubject.slice(0, 40)}...` : cleanSubject;
        }
      }

      const titleBlock = draft.blocks.find(
        (b) => b.role === 'title' && b.text.trim().length > 0
      );
      if (titleBlock && titleBlock.text.trim().length > 0) {
        const cleanTitle = titleBlock.text.trim();
        return cleanTitle.length > 40 ? `${cleanTitle.slice(0, 40)}...` : cleanTitle;
      }
    }

    if (docTypeDef && draft) {
      return t(docTypeDef.labelKey, prefs.uiLang);
    }

    return t('nav.active_editor', prefs.uiLang) || 'Active Editor';
  };

  // Bulbul TTS Read-Aloud
  const handleToggleReadAloud = async () => {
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

  // Copy full document text
  const handleCopyText = async () => {
    if (!draft) return;
    const fullText = draft.blocks.map((b) => b.text).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Copy failed', e);
    }
  };

  // Download text file
  const executeDownload = () => {
    if (!draft || typeof window === 'undefined') return;
    const fullText = draft.blocks.map((b) => b.text).join('\n\n');
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const cleanSubject =
      draft.blocks.find((b) => b.role === 'subject')?.text || 'Munshi_Document';
    const cleanTitle = cleanSubject
      .replace(/^(subject|विषय|વિષય)\s*[:\-—]\s*/i, '')
      .replace(/[^a-zA-Z0-9_\-\u0900-\u0D7F]/g, '_')
      .slice(0, 36) || 'Munshi_Document';
    a.download = `${cleanTitle}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Direct print
  const executePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  // Check if draft contains unfilled placeholder slots
  const hasUnfilledBlankSlots = () => {
    if (!draft) return false;
    const slotRegex = /\[[^\]]+\]/;
    return draft.blocks.some((b) => slotRegex.test(b.text));
  };

  const handleInitiateDownload = () => {
    if (hasUnfilledBlankSlots()) {
      setConfirmAction('download');
    } else {
      executeDownload();
    }
  };

  const handleInitiatePrint = () => {
    if (hasUnfilledBlankSlots()) {
      setConfirmAction('print');
    } else {
      executePrint();
    }
  };

  // Sender Profile Handlers
  const handleUseMyProfile = () => {
    if (!draft) return;
    const sender = draft.blocks.find((b) => b.role === 'sender');
    if (!userProfile.fullName) {
      setShowProfileModal(true);
      return;
    }

    const formattedProfile = [
      userProfile.fullName,
      userProfile.designation,
      userProfile.organization,
      userProfile.address,
      userProfile.phone ? `Phone: ${userProfile.phone}` : null,
      userProfile.email ? `Email: ${userProfile.email}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    setSenderMode('profile');
    if (sender) {
      updateDraftBlock(sender.id, formattedProfile);
      commitDraftBlockEdit(sender.id, formattedProfile);
    }
  };

  const handleSwitchToCustom = () => {
    setSenderMode('custom');
  };

  // Tone switch
  const handleSelectTone = async (toneId: string) => {
    if (!caseState) {
      setPrefs({ tone: { id: toneId } });
      return;
    }

    try {
      setLoading(true, `Refining tone to ${toneId}...`);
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
          currentDraft: draft || undefined,
        },
        () => {}
      );

      setDraft(newDraft, true);
      notifySuccess(`Refined tone to ${toneId} · v${newDraft.version}`);
    } catch (err: any) {
      setError(err);
      setLoading(false);
    }
  };

  return (
    <div
      id="editor-workspace"
      className="relative flex flex-col h-full w-full overflow-hidden bg-munshi-bg transition-colors"
    >
      {/* 1. Single-Sheet Header Bar: Distraction-free, left title + right primary actions */}
      <header className="relative py-2.5 px-4 sm:px-6 flex items-center justify-between border-b border-munshi-border bg-munshi-surface/95 backdrop-blur-md shrink-0 z-20 select-none">
        {/* Left Side: Back button + Document Title + Version Tag (strictly hidden when v1) */}
        <div className="flex items-center gap-2.5 min-w-0 max-w-[45%] sm:max-w-[50%]">
          <IconButton
            label="Back to Studio (Ctrl+1)"
            size="sm"
            variant="ghost"
            onClick={() => setActiveView('home')}
            className="text-munshi-muted hover:text-munshi-foreground shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </IconButton>

          <div className="flex items-center gap-2 min-w-0 overflow-hidden">
            <h1
              title={getChatTitle()}
              className="font-editorial text-base sm:text-lg font-semibold text-munshi-foreground truncate shrink min-w-0"
            >
              {getChatTitle()}
            </h1>

            {/* Version indicator: Hide the version pill completely when only v1 exists */}
            {draft && draft.version > 1 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-munshi-accent-soft text-munshi-accent-strong shrink-0">
                v{draft.version}
              </span>
            )}

            {/* Non-disruptive Inline Live Status Pill (Zero Layout Shift) */}
            {isLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-munshi-accent-soft text-munshi-accent-strong border border-munshi-accent/30 text-xs font-medium animate-in fade-in duration-150 shrink-0 select-none shadow-2xs"
                title={loadingMessage || 'Working...'}
              >
                <Loader2 className="h-3 w-3 animate-spin text-munshi-accent shrink-0" />
                <span className="truncate max-w-[130px] sm:max-w-[200px] md:max-w-xs text-[11px] font-medium">
                  {loadingMessage || 'Updating...'}
                </span>
              </div>
            ) : statusNotification ? (
              <div
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-munshi-success-soft text-munshi-success border border-munshi-success/30 text-xs font-medium animate-in fade-in duration-150 shrink-0 select-none shadow-2xs"
                title={statusNotification.message}
              >
                <Check className="h-3 w-3 text-munshi-success shrink-0" />
                <span className="truncate max-w-[130px] sm:max-w-[200px] md:max-w-xs text-[11px] font-semibold">
                  {statusNotification.message}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Side: On-Demand Verify Drawer button + Clearly labelled primary actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* 2. On-Demand Verify Drawer Button (ONLY when inputLang differs from outputLang) */}
          {draft && showVerifyButton && (
            <button
              type="button"
              onClick={() => setVerifyDrawerOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
              title={`Verify translation against spoken ${inputLangDef?.nativeLabel || 'input language'}`}
            >
              <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
              <span>Verify in {inputLangDef?.nativeLabel || inputLangDef?.label || 'Input Language'}</span>
            </button>
          )}

          {draft && draft.blocks.length > 0 && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Primary Action 1: [Listen] (Accent styling ONLY while TTS is actively playing) */}
              <button
                type="button"
                onClick={handleToggleReadAloud}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer shadow-2xs whitespace-nowrap ${
                  isPlayingTTS
                    ? 'border-munshi-accent bg-munshi-accent text-white font-semibold animate-pulse'
                    : 'border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground'
                }`}
                title="Read document aloud"
              >
                {isPlayingTTS ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-munshi-muted" />
                    <span>Listen</span>
                  </>
                )}
              </button>

              {/* Primary Action 2: [Copy] */}
              <button
                type="button"
                onClick={handleCopyText}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                title="Copy full text to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-munshi-success" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-munshi-muted" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              {/* Primary Action 3: [Download] */}
              <button
                type="button"
                onClick={handleInitiateDownload}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                title="Download document (.txt)"
              >
                <Download className="w-3.5 h-3.5 text-munshi-muted" />
                <span>Download</span>
              </button>

              {/* Primary Action 4: [Print] */}
              <button
                type="button"
                onClick={handleInitiatePrint}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                title="Print document"
              >
                <Printer className="w-3.5 h-3.5 text-munshi-muted" />
                <span>Print</span>
              </button>

              {/* Primary Action 5: [Save] */}
              <button
                type="button"
                onClick={handleSaveDraft}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                title="Save draft to documents (Ctrl+S)"
              >
                {savedRecently ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-munshi-success" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5 text-munshi-muted" />
                    <span>Save</span>
                  </>
                )}
              </button>

              {/* Action 6: [Close] */}
              <button
                type="button"
                onClick={handleCloseDraft}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                title="Close draft and return to studio"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
          )}

          {/* Theme & UI Language header controls */}
          <div className="border-l border-munshi-border pl-2 ml-1">
            <HeaderControls />
          </div>
        </div>
      </header>

      {/* 2. Main Content Area */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-4 py-4 relative">
        {caseState && (!draft || draft.blocks.length === 0) && (caseState.missing?.length ?? 0) > 0 ? (
          /* Pre-Drafting Follow-up Questions Consultation */
          <PreDraftConsultation
            onDraftGenerated={(newDraft) => setDraft(newDraft, true)}
          />
        ) : !draft || draft.blocks.length === 0 ? (
          /* Graceful, human-touch empty state */
          <EditorEmptyState />
        ) : (
          /* Active Document Studio: Default to ONE focused, distraction-free A4 sheet */
          <div className="w-full max-w-[860px] mx-auto min-h-full flex flex-col items-center justify-start pb-24">
            {editorViewMode === 'side-by-side' ? (
              /* Revision history diff view */
              <div className="w-full">
                <SideBySideEditor
                  currentDraft={draft}
                  previousDraft={previousDraft}
                />
              </div>
            ) : (
              <div className="w-full flex flex-col items-center justify-start">
                {/* 3. Slim Utility Desk Strip ABOVE the paper sheet (Separate Chrome from Paper) */}
                <div className="w-full max-w-[820px] mb-3 px-1 flex flex-wrap items-center justify-between gap-2 text-xs no-print select-none">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-munshi-muted flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-munshi-accent" />
                      <span>Sender Profile</span>
                    </span>
                    <span className="text-munshi-border text-xs">•</span>
                    <button
                      type="button"
                      onClick={handleUseMyProfile}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                        senderMode === 'profile'
                          ? 'bg-munshi-accent text-white border-munshi-accent font-semibold shadow-2xs'
                          : 'bg-munshi-surface border-munshi-border text-munshi-foreground hover:bg-munshi-surface-subtle'
                      }`}
                      title="Fill sender details from your stored profile"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>
                        {userProfile.fullName
                          ? `Use Profile (${userProfile.fullName.split(' ')[0]})`
                          : 'Set Up Profile'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchToCustom}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                        senderMode === 'custom'
                          ? 'bg-munshi-foreground text-munshi-surface border-munshi-foreground font-semibold shadow-2xs'
                          : 'bg-munshi-surface border-munshi-border text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle'
                      }`}
                      title="Write on behalf of someone else (e.g. client, friend, family)"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      <span>On behalf of someone else</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Writing Tone Selector in Utility Strip */}
                    <SelectDropdown
                      value={prefs.tone && 'id' in prefs.tone ? prefs.tone.id : 'formal'}
                      options={availableTones.map((tDef) => ({
                        value: tDef.id,
                        label: t(`tone.${tDef.id}`, prefs.uiLang) || tDef.id,
                      }))}
                      onChange={handleSelectTone}
                      icon={<PenTool className="h-3 w-3 text-munshi-accent" />}
                      title="Writing Tone"
                      headerTitle="Writing Tone"
                      menuClassName="w-48"
                      buttonClassName="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs capitalize"
                    />
                  </div>
                </div>

                {/* 4. Genuine Crisp A4 Paper Sheet (Archival stationery resting on desk) */}
                <DocumentCanvas draft={draft} />
              </div>
            )}
          </div>
        )}

        {/* 5. Bottom Refinement Bar (ZERO sparkle icons, 2-3 one-click chips) */}
        {draft && draft.blocks.length > 0 && <FloatingCorrectionBar />}
      </div>

      {/* 2. On-Demand Verify Drawer beside the A4 sheet */}
      {draft && inputLangCode && (
        <VerifyTranslationDrawer
          isOpen={verifyDrawerOpen}
          onClose={() => setVerifyDrawerOpen(false)}
          draft={draft}
          inputLangCode={inputLangCode}
        />
      )}

      {/* 4. Gentle Pre-Print / Pre-Download confirmation prompt for unfilled blank slots */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-munshi-border bg-munshi-surface p-6 shadow-modal space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-2.5 text-amber-700 dark:text-amber-400">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-munshi-foreground">
                  Unfilled Placeholders Remaining
                </h3>
                <p className="text-xs text-munshi-muted leading-relaxed">
                  Your document still contains placeholder slots (e.g.{' '}
                  <span className="font-mono bg-munshi-surface-subtle px-1 py-0.5 rounded text-[11px]">
                    [ ... ]
                  </span>
                  ). You can return to fill them in, or proceed with your{' '}
                  {confirmAction} now.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-munshi-border">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-3.5 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-foreground transition-colors cursor-pointer"
              >
                Review Document
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = confirmAction;
                  setConfirmAction(null);
                  if (action === 'print') {
                    executePrint();
                  } else {
                    executeDownload();
                  }
                }}
                className="px-3.5 py-1.5 rounded-lg bg-munshi-foreground text-munshi-surface hover:opacity-90 text-xs font-semibold transition-opacity cursor-pointer shadow-xs"
              >
                {confirmAction === 'print' ? 'Print Anyway' : 'Download Anyway'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
