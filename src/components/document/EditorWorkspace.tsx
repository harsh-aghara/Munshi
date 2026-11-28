'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { DocumentCanvas } from './DocumentCanvas';
import { PreDraftConsultation } from './PreDraftConsultation';
import { FloatingCorrectionBar } from './FloatingCorrectionBar';
import { SideBySideEditor } from './SideBySideEditor';
import { VerifyTranslationDrawer } from './VerifyTranslationDrawer';
import { CaseEvidenceDrawer } from './CaseEvidenceDrawer';
import { UnfilledSlotsModal, type ExportActionType } from './UnfilledSlotsModal';
import { getDocTypeById } from '@/config/doctypes';
import { languages, getLanguageByCode } from '@/config/languages';
import { getTonesForCategory, isToneAllowedForType } from '@/config/tones';
import { MunshiApiClient } from '@/lib/api-client';
import { globalAudioPlayer } from '@/lib/audio';
import { isAbortError, runDraftStreamWithActivity } from '@/lib/draft-stream-activity';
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
  Bookmark,
  Send,
  Layers,
  Globe,
  X,
  PenLine,
  FileText,
  Clock,
  ArrowRight,
  Columns2,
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
    <div className="w-full max-w-xl mx-auto flex-1 flex flex-col items-center justify-center text-center px-4 py-2 animate-in fade-in duration-200">
      {/* Desk illustration / icon badge */}
      <div className="w-12 h-12 rounded-2xl bg-munshi-surface border border-munshi-border shadow-xs flex items-center justify-center text-munshi-accent mb-4">
        <PenTool className="w-5 h-5 stroke-[1.6]" />
      </div>

      <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-munshi-foreground mb-2 tracking-tight">
        Your writing desk is clear
      </h2>

      <p className="text-xs sm:text-sm text-munshi-muted max-w-md mx-auto leading-relaxed mb-5 font-sans">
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
        <div className="w-full mt-6 pt-5 border-t border-munshi-border/80 text-left">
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
    statusNotification,
    setEditorActivity,
    notifySuccess,
    setError,
    setActiveView,
    editorViewMode,
    setEditorViewMode,
    isPlayingTTS,
    setIsPlayingTTS,
    userProfile,
    focusedEvidenceId,
    updateDraftBlock,
    commitDraftBlockEdit,
    setShowProfileModal,
    setShowSendModal,
    setShowLangChangeDialog,
    saveCurrentDraft,
    closeActiveDraft,
    openSavedDraft,
    resetNewCase,
    undoDraft,
    redoDraft,
  } = useMunshiStore();

  const [copied, setCopied] = useState(false);
  const [savedRecently, setSavedRecently] = useState(false);
  const [verifyDrawerOpen, setVerifyDrawerOpen] = useState(false);
  const [evidenceDrawerOpen, setEvidenceDrawerOpen] = useState(false);
  const [sidePanelWidth, setSidePanelWidth] = useState(420);
  const [isResizingPanel, setIsResizingPanel] = useState(false);
  const [senderMode, setSenderMode] = useState<'profile' | 'custom' | null>(null);
  const [confirmAction, setConfirmAction] = useState<ExportActionType | null>(null);
  const [utilityFade, setUtilityFade] = useState({ left: false, right: false });
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const utilityStripRef = useRef<HTMLDivElement>(null);

  const updateUtilityFade = () => {
    const el = utilityStripRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setUtilityFade((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  };

  useEffect(() => {
    const el = utilityStripRef.current;
    if (!el) return;
    updateUtilityFade();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateUtilityFade)
        : null;
    ro?.observe(el);
    window.addEventListener('resize', updateUtilityFade);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateUtilityFade);
    };
  }, [draft?.version, draft?.lang, evidenceDrawerOpen, verifyDrawerOpen, sidePanelWidth, editorViewMode]);

  // Scroll to top when transitioning from consultation/artifacts into a generated document
  const hasDraftBlocks = Boolean(draft && draft.blocks.length > 0);
  useEffect(() => {
    if (hasDraftBlocks && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [hasDraftBlocks, draft?.caseId]);

  // Side panel drag-to-resize handler (desktop md+)
  useEffect(() => {
    if (!isResizingPanel) return;

    const handleMouseMove = (e: MouseEvent) => {
      const nextWidth = Math.min(680, Math.max(320, window.innerWidth - e.clientX));
      setSidePanelWidth(nextWidth);
    };

    const handleMouseUp = () => {
      setIsResizingPanel(false);
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingPanel]);

  // Open CaseEvidenceDrawer when a citation chip is clicked in EditableBlock
  useEffect(() => {
    if (focusedEvidenceId) {
      setVerifyDrawerOpen(false);
      setEvidenceDrawerOpen(true);
    }
  }, [focusedEvidenceId]);

  // Editor Keyboard Shortcuts: Save (Ctrl+S), Print (Ctrl+P), Undo/Redo (Ctrl+Z / Ctrl+Shift+Z), Drawers (Ctrl+Shift+E / Ctrl+Shift+V)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!draft) return;
      const activeEl = document.activeElement;
      const isInput =
        activeEl?.tagName === 'INPUT' ||
        activeEl?.tagName === 'TEXTAREA' ||
        (activeEl as HTMLElement)?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveDraft();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handleInitiatePrint();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setVerifyDrawerOpen(false);
        setEvidenceDrawerOpen((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'v') {
        if (showVerifyButton) {
          e.preventDefault();
          setEvidenceDrawerOpen(false);
          setVerifyDrawerOpen((prev) => !prev);
        }
        return;
      }

      if (!isInput && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redoDraft();
        } else {
          undoDraft();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [draft, undoDraft, redoDraft]);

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

  // Extract unique unfilled placeholder slots [ ... ]
  const getUnfilledBlankSlots = (): string[] => {
    if (!draft) return [];
    const slotRegex = /\[[^\]]+\]/g;
    const found = new Set<string>();
    for (const block of draft.blocks) {
      const matches = block.text.match(slotRegex);
      if (matches) {
        for (const m of matches) {
          found.add(m);
        }
      }
    }
    return Array.from(found);
  };

  const handleInitiateDownload = () => {
    if (getUnfilledBlankSlots().length > 0) {
      setConfirmAction('download');
    } else {
      executeDownload();
    }
  };

  const handleInitiatePrint = () => {
    if (getUnfilledBlankSlots().length > 0) {
      setConfirmAction('print');
    } else {
      executePrint();
    }
  };

  const handleInitiateSend = () => {
    if (getUnfilledBlankSlots().length > 0) {
      setConfirmAction('send');
    } else {
      setShowSendModal(true);
    }
  };

  // Sender Profile Handlers
  const buildFormattedProfile = () =>
    [
      userProfile.fullName,
      userProfile.designation,
      userProfile.organization,
      userProfile.address,
      userProfile.phone ? `Phone: ${userProfile.phone}` : null,
      userProfile.email ? `Email: ${userProfile.email}` : null,
    ]
      .filter(Boolean)
      .join('\n');

  const handleUseMyProfile = () => {
    if (!draft) return;
    const sender = draft.blocks.find((b) => b.role === 'sender');
    if (!userProfile.fullName) {
      setShowProfileModal(true);
      return;
    }

    const formattedProfile = buildFormattedProfile();

    setSenderMode('profile');
    if (sender) {
      updateDraftBlock(sender.id, formattedProfile);
      commitDraftBlockEdit(sender.id, formattedProfile);
    }
  };

  const handleSwitchToCustom = () => {
    setSenderMode('custom');
    if (!draft) return;
    const sender = draft.blocks.find((b) => b.role === 'sender');
    if (sender && sender.text.trim() === buildFormattedProfile().trim()) {
      const placeholderSender =
        '[Full Name of Applicant]\n[Postal Address]\n[Phone / Email]';
      updateDraftBlock(sender.id, placeholderSender);
      commitDraftBlockEdit(sender.id, placeholderSender);
    }
  };

  // Tone switch
  const handleSelectTone = async (toneId: string) => {
    if (!caseState) {
      setPrefs({ tone: { id: toneId } });
      return;
    }

    const controller = new AbortController();
    const snapshot = draft;

    try {
      setPrefs({ tone: { id: toneId } });

      const targetLang =
        prefs.letterLang === 'same'
          ? caseState.inputLang || 'en-IN'
          : prefs.letterLang;

      const { draft: newDraft, aborted } = await runDraftStreamWithActivity({
        payload: {
          case: caseState,
          letterLang: targetLang,
          tone: { id: toneId },
          params: caseState.params || {},
          today: new Date().toISOString().split('T')[0],
          toneChange: { id: toneId },
          currentDraft: snapshot || undefined,
        },
        snapshotDraft: snapshot,
        initialOrbState: 'solving',
        initialText: `Adjusting tone to ${toneId}...`,
        controller,
        setDraft,
        setEditorActivity,
      });

      if (aborted || !newDraft) {
        setEditorActivity(null);
        return;
      }

      setDraft(newDraft, true);
      notifySuccess(`Refined tone to ${toneId} · v${newDraft.version}`);
    } catch (err: unknown) {
      setEditorActivity(null);
      if (!isAbortError(err)) {
        setError(err as any, () => handleSelectTone(toneId));
      }
    }
  };

  const isEmptyLanding =
    (!draft || draft.blocks.length === 0) &&
    !(caseState && (caseState.missing?.length ?? 0) > 0);

  const isSidePanelOpen =
    evidenceDrawerOpen || (verifyDrawerOpen && Boolean(draft && inputLangCode));

  return (
    <div
      id="editor-workspace"
      className="relative flex flex-row h-full w-full overflow-hidden bg-munshi-bg transition-colors"
    >
      {/* 1. Main Canvas Area (Smoothly flexes side-by-side when Evidence or Verify panel opens on desktop) */}
      <div className="flex-1 min-w-0 relative flex flex-col h-full overflow-hidden transition-all duration-200 ease-out">
        {/* Top Row: Pinned calmly above the scroll fade joint */}
        <div className="w-full flex items-center justify-between gap-3 shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-2.5 bg-munshi-bg z-20 select-none no-print">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                if (draft) {
                  saveCurrentDraft();
                }
                setActiveView('home');
              }}
              className="flex items-center justify-center h-8 w-8 rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shrink-0"
              title="Back to Studio (Ctrl+1)"
              aria-label="Back to Studio (Ctrl+1)"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
            </button>

            <div className="flex items-center gap-2 min-w-0 overflow-hidden flex-1">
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
              {statusNotification && (
                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-munshi-success-soft text-munshi-success border border-munshi-success/30 text-xs font-medium animate-in fade-in duration-150 shrink-0 select-none shadow-2xs"
                  title={statusNotification.message}
                >
                  <Check className="h-3 w-3 text-munshi-success shrink-0" />
                  <span className="truncate max-w-[110px] sm:max-w-[200px] md:max-w-xs text-[11px] font-semibold">
                    {statusNotification.message}
                  </span>
                </div>
              )}
            </div>
          </div>

          <HeaderControls className="shrink-0" />
        </div>

        {/* Scrollable Workspace Viewport with Subtle Top & Bottom Joint Fades */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          {!isEmptyLanding && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-munshi-bg/90 to-transparent z-10 no-print"
            />
          )}

          <div
            ref={scrollContainerRef}
            className={`flex-1 min-h-0 px-4 sm:px-6 pt-1.5 pb-5 relative flex flex-col ${
              isEmptyLanding ? 'overflow-hidden' : 'overflow-y-auto'
            }`}
          >
            {caseState && (!draft || draft.blocks.length === 0) && (caseState.missing?.length ?? 0) > 0 ? (
              /* Pre-Drafting Follow-up Questions Consultation */
              <div className="w-full animate-in fade-in slide-in-from-bottom-2 duration-300">
                <PreDraftConsultation
                  onDraftGenerated={(newDraft) => {
                    setDraft(newDraft, true);
                    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                />
              </div>
            ) : !draft || draft.blocks.length === 0 ? (
              /* Graceful, human-touch empty state */
              <EditorEmptyState />
            ) : (
              /* Active Document Studio: Default to ONE focused, distraction-free A4 sheet */
              <div className="w-full max-w-[860px] mx-auto flex flex-col items-center justify-start pb-6 sm:pb-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {editorViewMode === 'side-by-side' ? (
              /* Revision history diff view */
              <div className="w-full space-y-4">
                <div className="w-full max-w-[820px] mx-auto flex items-center justify-end no-print">
                  <button
                    type="button"
                    onClick={() => setEditorViewMode('single')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-xs font-medium text-munshi-foreground transition-colors cursor-pointer shadow-2xs"
                  >
                    <Columns2 className="w-3.5 h-3.5 text-munshi-accent" />
                    <span>Back to Single Sheet</span>
                  </button>
                </div>
                <SideBySideEditor
                  currentDraft={draft}
                  previousDraft={previousDraft}
                />
              </div>
            ) : (
              <div className="w-full flex flex-col items-center justify-start">
                {/* 2. Slim Utility Desk Strip ABOVE the paper sheet (Single line with subtle overflow edge fades) */}
                <div className="relative w-full max-w-[820px] mb-3 no-print select-none z-10">
                  {utilityFade.left && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-munshi-bg/85 to-transparent z-10"
                    />
                  )}
                  <div
                    ref={utilityStripRef}
                    onScroll={updateUtilityFade}
                    className="w-full px-0.5 flex flex-nowrap items-center justify-between gap-2 text-xs overflow-x-auto no-scrollbar"
                  >
                  <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleUseMyProfile}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap ${
                        senderMode === 'profile'
                          ? 'bg-munshi-accent text-white border-munshi-accent font-semibold shadow-2xs'
                          : 'bg-munshi-surface border-munshi-border text-munshi-foreground hover:bg-munshi-surface-subtle'
                      }`}
                      title="Fill sender details from your stored profile"
                    >
                      <UserCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {userProfile.fullName
                          ? `Use Profile (${userProfile.fullName.split(' ')[0]})`
                          : 'Set Up Profile'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchToCustom}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap ${
                        senderMode === 'custom'
                          ? 'bg-munshi-foreground text-munshi-surface border-munshi-foreground font-semibold shadow-2xs'
                          : 'bg-munshi-surface border-munshi-border text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle'
                      }`}
                      title="Write on behalf of someone else (e.g. client, friend, family)"
                    >
                      <UserX className="h-3.5 w-3.5 shrink-0" />
                      <span>On behalf of someone else</span>
                    </button>
                  </div>

                  <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
                    {/* Writing Tone Selector */}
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
                      buttonClassName="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs capitalize whitespace-nowrap"
                    />

                    {/* Document Language Translator */}
                    <SelectDropdown
                      value={draft.lang}
                      options={languages.map((langDef) => ({
                        value: langDef.code,
                        label: langDef.nativeLabel,
                        secondaryLabel: langDef.label,
                      }))}
                      onChange={(targetLang) => {
                        if (targetLang && targetLang !== draft.lang) {
                          setShowLangChangeDialog({ targetLang });
                        }
                      }}
                      icon={<Globe className="h-3 w-3 text-munshi-accent" />}
                      title="Document Language"
                      headerTitle="Translate Document"
                      menuAlign="right"
                      menuClassName="w-56"
                      buttonClassName="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                    />

                    {/* Verify in Input Language (Conditional) */}
                    {showVerifyButton && (
                      <button
                        type="button"
                        onClick={() => {
                          setEvidenceDrawerOpen(false);
                          setVerifyDrawerOpen(true);
                        }}
                        className="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                        title={`Verify translation against spoken ${inputLangDef?.nativeLabel || 'input language'} (Ctrl+Shift+V)`}
                      >
                        <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                        <span>Verify in {inputLangDef?.nativeLabel || inputLangDef?.label || 'Input'}</span>
                      </button>
                    )}

                    {/* Compare Diff Toggle (when revision history exists) */}
                    {previousDraft && (
                      <button
                        type="button"
                        onClick={() => setEditorViewMode('side-by-side')}
                        className="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                        title="Compare with previous version (Ctrl+Shift+S)"
                      >
                        <Columns2 className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                        <span>Compare</span>
                      </button>
                    )}

                    {/* Case Evidence & Notes Drawer Toggle */}
                    {(() => {
                      const evidenceCount =
                        (caseState?.docs?.length || 0) +
                        (caseState?.segments?.length || 0);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setVerifyDrawerOpen(false);
                            setEvidenceDrawerOpen((prev) => !prev);
                          }}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer shadow-2xs whitespace-nowrap ${
                            evidenceDrawerOpen
                              ? 'border-munshi-accent bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                              : 'border-munshi-border bg-munshi-surface text-munshi-foreground hover:bg-munshi-surface-subtle'
                          }`}
                          title="Inspect attached bills, OCR facts, and audio transcript (Ctrl+Shift+E)"
                        >
                          <Layers className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                          <span>
                            {evidenceCount > 0 ? `Evidence (${evidenceCount})` : 'Evidence'}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                  </div>
                  {utilityFade.right && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-munshi-bg/85 to-transparent z-10"
                    />
                  )}
                </div>

                {/* 4. Genuine Crisp A4 Paper Sheet (Archival stationery resting on desk) */}
                <DocumentCanvas draft={draft} />

                {/* 5. Icon-Only Document Action Bar: Centrally placed directly below the document */}
                <div
                  role="toolbar"
                  aria-label="Document actions"
                  className="mt-5 flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl border border-munshi-border bg-munshi-surface shadow-paper no-print select-none relative z-10"
                >
                  <button
                    type="button"
                    onClick={handleToggleReadAloud}
                    aria-label={isPlayingTTS ? 'Stop reading aloud' : 'Listen to document'}
                    title={isPlayingTTS ? 'Stop reading aloud' : 'Listen'}
                    className={`flex items-center justify-center h-9 w-9 rounded-lg border transition-colors cursor-pointer ${
                      isPlayingTTS
                        ? 'border-munshi-accent bg-munshi-accent text-white animate-pulse'
                        : 'border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground'
                    }`}
                  >
                    {isPlayingTTS ? (
                      <Square className="w-4 h-4 fill-current" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyText}
                    aria-label={copied ? 'Copied to clipboard' : 'Copy document text'}
                    title={copied ? 'Copied' : 'Copy'}
                    className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-munshi-success" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleInitiateDownload}
                    aria-label="Download document"
                    title="Download (.txt)"
                    className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleInitiatePrint}
                    aria-label="Print document"
                    title="Print (Ctrl+P)"
                    className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    aria-label={savedRecently ? 'Saved to studio' : 'Save draft'}
                    title={savedRecently ? 'Saved' : 'Save (Ctrl+S)'}
                    className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
                  >
                    {savedRecently ? (
                      <Check className="w-4 h-4 text-munshi-success" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                  </button>

                  <div className="h-5 w-px bg-munshi-border mx-0.5" />

                  <button
                    type="button"
                    onClick={handleInitiateSend}
                    aria-label="Send document"
                    title="Send"
                    className="flex items-center justify-center h-9 w-9 rounded-lg bg-munshi-primary text-munshi-primary-foreground hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
            )}
          </div>

          {draft && draft.blocks.length > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-munshi-bg/90 to-transparent z-10 no-print"
            />
          )}
        </div>

        {/* 6. Docked Bottom Refinement Pill (Separate desk strip outside scroll area — zero paper overlap) */}
        {draft && draft.blocks.length > 0 && (
          <div className="shrink-0 px-4 sm:px-6 pt-1 pb-3 sm:pb-4 bg-munshi-bg z-20 no-print">
            <FloatingCorrectionBar />
          </div>
        )}
      </div>

      {/* 2. Side-by-Side Resizable Panel (Desktop md+: sits beside editor; Mobile <md: clean overlay) */}
      <div
        style={{ '--panel-w': `${sidePanelWidth}px` } as React.CSSProperties}
        className={`no-print overflow-hidden bg-munshi-surface shrink-0 ${
          isResizingPanel ? '' : 'transition-[width,opacity] duration-200 ease-out'
        } ${
          isSidePanelOpen
            ? 'fixed inset-y-0 right-0 z-[45] w-full max-w-[440px] shadow-modal md:static md:inset-auto md:z-auto md:shadow-none md:max-w-none md:w-[var(--panel-w)] md:border-l md:border-munshi-border opacity-100 flex flex-row h-full'
            : 'w-0 opacity-0 pointer-events-none h-full'
        }`}
      >
        {isSidePanelOpen && (
          <>
            {/* Drag-to-Resize Handle (Desktop md+) */}
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize side panel"
              aria-valuenow={sidePanelWidth}
              aria-valuemin={320}
              aria-valuemax={680}
              tabIndex={0}
              onMouseDown={(e) => {
                e.preventDefault();
                setIsResizingPanel(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setSidePanelWidth((w) => Math.min(680, w + 24));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setSidePanelWidth((w) => Math.max(320, w - 24));
                }
              }}
              title="Drag to resize panel (or use Left/Right arrows)"
              className="hidden md:flex w-1.5 h-full cursor-col-resize items-center justify-center bg-transparent hover:bg-munshi-accent/30 active:bg-munshi-accent/50 transition-colors shrink-0 group focus:outline-none focus-visible:bg-munshi-accent/40"
            >
              <div className="h-8 w-0.5 rounded-full bg-munshi-border group-hover:bg-munshi-accent transition-colors" />
            </div>

            <div className="flex-1 min-w-0 h-full flex flex-col">
              {draft && inputLangCode && verifyDrawerOpen && (
                <VerifyTranslationDrawer
                  isOpen={verifyDrawerOpen}
                  onClose={() => setVerifyDrawerOpen(false)}
                  draft={draft}
                  inputLangCode={inputLangCode}
                />
              )}

              {evidenceDrawerOpen && (
                <CaseEvidenceDrawer
                  isOpen={evidenceDrawerOpen}
                  onClose={() => setEvidenceDrawerOpen(false)}
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* 4. Gentle Pre-Print / Pre-Download / Pre-Send confirmation prompt for unfilled blank slots */}
      <UnfilledSlotsModal
        action={confirmAction}
        slots={getUnfilledBlankSlots()}
        onCancel={() => setConfirmAction(null)}
        onConfirm={(action) => {
          setConfirmAction(null);
          if (action === 'print') {
            executePrint();
          } else if (action === 'download') {
            executeDownload();
          } else if (action === 'send') {
            setShowSendModal(true);
          }
        }}
      />
    </div>
  );
};
