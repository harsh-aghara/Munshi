'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { DocumentCanvas } from './DocumentCanvas';
import { InputLanguageCompanionPage } from './InputLanguageCompanionPage';
import { SideBySideEditor } from './SideBySideEditor';
import { PreDraftConsultation } from './PreDraftConsultation';
import { FloatingCorrectionBar } from './FloatingCorrectionBar';
import { UnderstandingReview } from '@/components/capture/UnderstandingReview';
import { FieldChips } from '@/components/capture/FieldChips';
import { FollowUpCard } from '@/components/capture/FollowUpCard';
import { RawTranscript } from '@/components/capture/RawTranscript';
import { DocumentUpload } from '@/components/capture/DocumentUpload';
import { getDocTypeById } from '@/config/doctypes';
import { languages, getLanguageByCode } from '@/config/languages';
import { MunshiApiClient } from '@/lib/api-client';
import { t } from '@/lib/i18n';
import {
  FileText,
  X,
  Layers,
  ArrowLeft,
  Languages,
  Columns2,
  ChevronDown,
} from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { HeaderControls } from '@/components/common/HeaderControls';
import type { CaseDoc, Contact, Fact } from '@/contracts';

export const EditorWorkspace: React.FC = () => {
  const {
    draft,
    setDraft,
    caseState,
    setCaseState,
    draftHistory,
    draftHistoryIndex,
    prefs,
    setPrefs,
    setLoading,
    setError,
    setActiveView,
    editorViewMode,
  } = useMunshiStore();

  const [showFactsDrawer, setShowFactsDrawer] = useState(false);
  const [focusMode, setFocusMode] = useState<'both' | 'spoken' | 'output'>('both');
  const [outputLangMenuOpen, setOutputLangMenuOpen] = useState(false);
  const [companionLangMenuOpen, setCompanionLangMenuOpen] = useState(false);

  const activeDocTypeId = draft?.docType || caseState?.docType || prefs.lastDocType || 'grievance';
  const docTypeDef = getDocTypeById(activeDocTypeId);

  const previousDraft =
    draftHistoryIndex > 0 ? draftHistory[draftHistoryIndex - 1] : null;

  // Determine initial companion language
  const defaultCompanionCode = (() => {
    const rawInputLang = caseState?.inputLang || (prefs.dictationLang !== 'auto' ? prefs.dictationLang : null);
    if (rawInputLang && rawInputLang !== draft?.lang) {
      return rawInputLang;
    }
    return draft?.lang === 'en-IN' ? 'hi-IN' : 'en-IN';
  })();

  const [companionLangCode, setCompanionLangCode] = useState(defaultCompanionCode);
  const companionLangDef = getLanguageByCode(companionLangCode) || languages[1];
  const outputLangDef = draft ? getLanguageByCode(draft.lang) : getLanguageByCode('en-IN');

  // Derive chat name / document title (clean subject or docType; never misleading raw voice STT)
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
          return cleanSubject.length > 36 ? `${cleanSubject.slice(0, 36)}...` : cleanSubject;
        }
      }

      const titleBlock = draft.blocks.find(
        (b) => b.role === 'title' && b.text.trim().length > 0
      );
      if (titleBlock && titleBlock.text.trim().length > 0) {
        const cleanTitle = titleBlock.text.trim();
        return cleanTitle.length > 36 ? `${cleanTitle.slice(0, 36)}...` : cleanTitle;
      }
    }

    if (docTypeDef) {
      return t(docTypeDef.labelKey, prefs.uiLang);
    }

    return 'Document';
  };

  // Switch output document language
  const handleSelectOutputLang = async (code: string) => {
    setOutputLangMenuOpen(false);
    if (!draft || draft.lang === code) return;
    try {
      setLoading(true, `Translating document into ${getLanguageByCode(code)?.nativeLabel || code}...`);
      const translated = await MunshiApiClient.translateDraft(draft, code);
      setDraft(translated, true);
      setPrefs({ letterLang: code });
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  // Handle OCR upload inside editor if needed
  const handleDocumentProcessed = async (
    newDoc: CaseDoc,
    extractedFields?: Fact[],
    extractedContacts?: Contact[]
  ) => {
    const existingDocs = caseState?.docs || [];
    const allDocs = [...existingDocs, newDoc];

    try {
      setLoading(true, t('capture.reading_doc', prefs.uiLang));

      const updatedCaseState = await MunshiApiClient.understand({
        docTypeId: activeDocTypeId,
        customBrief: caseState?.customBrief,
        params: caseState?.params || {},
        segments: caseState?.segments || [],
        docs: allDocs,
        inputLang: caseState?.inputLang || 'en-IN',
        previousCase: caseState || undefined,
      });

      if (extractedContacts && extractedContacts.length > 0) {
        const existingContacts = updatedCaseState.contacts || [];
        const contactMap = new Map(existingContacts.map((c) => [c.email, c]));
        extractedContacts.forEach((c) => contactMap.set(c.email, c));
        updatedCaseState.contacts = Array.from(contactMap.values());
      }

      setCaseState(updatedCaseState);
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="editor-workspace" className="relative flex flex-col h-screen overflow-hidden bg-munshi-bg transition-colors">
      {/* 1. Top Bar: Leftmost Chat Heading, Centered Focus Switcher */}
      <div className="relative py-2.5 px-4 sm:px-6 flex items-center justify-between shrink-0 z-20 select-none">
        {/* Leftmost: Back Button + Chat Heading + Version Tag (strictly stops before center toggle) */}
        <div className="flex items-center gap-2.5 z-10 min-w-0 max-w-[calc(50%-200px)] sm:max-w-[calc(50%-230px)] lg:max-w-[calc(50%-250px)]">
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
              className="font-editorial text-sm sm:text-base md:text-lg font-semibold text-munshi-foreground truncate shrink min-w-0"
            >
              {getChatTitle()}
            </h1>
            {draft && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-munshi-accent-soft text-munshi-accent-strong shrink-0">
                v{draft.version}
              </span>
            )}
          </div>
        </div>

        {/* Center: Focus Segmented Control (Spoken Language | Both | Output Document) - Perfectly Centered */}
        {draft && draft.blocks.length > 0 && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center p-0.5 sm:p-1 rounded-xl bg-munshi-surface border border-munshi-border shadow-2xs z-10">
            <button
              type="button"
              onClick={() => setFocusMode('spoken')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                focusMode === 'spoken'
                  ? 'bg-munshi-accent text-white shadow-xs font-semibold'
                  : 'text-munshi-muted hover:text-munshi-foreground'
              }`}
              title="Focus on Spoken Language Document"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>Spoken ({companionLangDef?.nativeLabel || 'Spoken'})</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusMode('both')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                focusMode === 'both'
                  ? 'bg-munshi-accent text-white shadow-xs font-semibold'
                  : 'text-munshi-muted hover:text-munshi-foreground'
              }`}
              title="Show Both Documents Side-by-Side"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Both Documents</span>
              <span className="sm:hidden">Both</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusMode('output')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                focusMode === 'output'
                  ? 'bg-munshi-accent text-white shadow-xs font-semibold'
                  : 'text-munshi-muted hover:text-munshi-foreground'
              }`}
              title="Focus on Output Document"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Output ({outputLangDef?.nativeLabel || 'Output'})</span>
            </button>
          </div>
        )}

        {/* Right side controls: Theme + Interface Language (Consistent across all pages) */}
        <div className="flex items-center gap-2 z-20 shrink-0">
          <HeaderControls />
        </div>
      </div>

      {/* 2. Main Content Area */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-4 py-2 sm:py-4 relative">
        {!draft || draft.blocks.length === 0 ? (
          /* Pre-Drafting Follow-up Questions Consultation */
          <PreDraftConsultation
            onDraftGenerated={(newDraft) => setDraft(newDraft, true)}
          />
        ) : (
          /* Active Document Studio: Spoken Document on Left, Output Document on Right, Centered with Focus Mode */
          <div className="w-full max-w-[1520px] mx-auto min-h-full flex flex-col items-center justify-start pb-20">
            {editorViewMode === 'side-by-side' ? (
              /* Revision history diff view */
              <div className="w-full max-w-[1100px] mx-auto">
                <SideBySideEditor currentDraft={draft} previousDraft={previousDraft} />
              </div>
            ) : (
              /* Twin Document Studio with Center Focus Mode */
              <div className="w-full flex flex-col items-center justify-start">
                {/* Mode A: Focused Spoken Language Document in the Center */}
                {focusMode === 'spoken' && (
                  <div className="w-full max-w-[620px] mx-auto flex flex-col items-center animate-in fade-in duration-150">
                    {/* Header Row: Label + Dropdown strictly on the same line */}
                    <div className="w-full mb-2 flex items-center justify-between gap-2 px-2 text-xs text-munshi-muted">
                      <span className="font-semibold uppercase tracking-wider text-[11px] text-munshi-foreground flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                        <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                        <span>Spoken Language Document</span>
                      </span>

                      {/* Companion Language Dropdown */}
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => setCompanionLangMenuOpen(!companionLangMenuOpen)}
                          className="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                          title="Change spoken/companion language"
                        >
                          <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                          <span className="font-semibold">{companionLangDef?.nativeLabel}</span>
                          <span className="text-[10px] text-munshi-muted">({companionLangDef?.label.split(' ')[0]})</span>
                          <ChevronDown className="w-3 h-3 text-munshi-muted ml-0.5 shrink-0" />
                        </button>

                        {companionLangMenuOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setCompanionLangMenuOpen(false)}
                            />
                            <div className="absolute right-0 mt-1.5 w-52 rounded-2xl border border-munshi-border bg-munshi-surface py-1.5 shadow-modal z-50 animate-in fade-in zoom-in-95 duration-100 max-h-72 overflow-y-auto">
                              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border">
                                Choose Spoken Language
                              </div>
                              {languages.map((l) => (
                                <button
                                  key={l.code}
                                  type="button"
                                  onClick={() => {
                                    setCompanionLangCode(l.code);
                                    setCompanionLangMenuOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                                    companionLangCode === l.code
                                      ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                                      : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
                                  }`}
                                >
                                  <span>{l.nativeLabel}</span>
                                  <span className="text-[11px] text-munshi-muted">{l.label.split(' ')[0]}</span>
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <InputLanguageCompanionPage
                      primaryDraft={draft}
                      targetLangCode={companionLangCode}
                    />
                  </div>
                )}

                {/* Mode B: Focused Output Document in the Center */}
                {focusMode === 'output' && (
                  <div className="w-full max-w-[620px] mx-auto flex flex-col items-center animate-in fade-in duration-150">
                    {/* Header Row: Label + Dropdown strictly on the same line */}
                    <div className="w-full mb-2 flex items-center justify-between gap-2 px-2 text-xs text-munshi-muted">
                      <span className="font-semibold uppercase tracking-wider text-[11px] text-munshi-foreground flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                        <FileText className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                        <span>Output Document</span>
                      </span>

                      {/* Persistent Language Selector Dropdown for Output Document */}
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => setOutputLangMenuOpen(!outputLangMenuOpen)}
                          className="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                          title="Change output document language"
                        >
                          <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                          <span className="font-semibold">{outputLangDef?.nativeLabel || 'English'}</span>
                          <span className="text-[10px] text-munshi-muted">({outputLangDef?.label.split(' ')[0] || 'English'})</span>
                          <ChevronDown className="w-3 h-3 text-munshi-muted ml-0.5 shrink-0" />
                        </button>

                        {outputLangMenuOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setOutputLangMenuOpen(false)}
                            />
                            <div className="absolute right-0 mt-1.5 w-52 rounded-2xl border border-munshi-border bg-munshi-surface py-1.5 shadow-modal z-50 animate-in fade-in zoom-in-95 duration-100 max-h-72 overflow-y-auto">
                              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border">
                                Choose Output Language
                              </div>
                              {languages.map((l) => (
                                <button
                                  key={l.code}
                                  type="button"
                                  onClick={() => handleSelectOutputLang(l.code)}
                                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                                    draft.lang === l.code
                                      ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                                      : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
                                  }`}
                                >
                                  <span>{l.nativeLabel}</span>
                                  <span className="text-[11px] text-munshi-muted">{l.label.split(' ')[0]}</span>
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <DocumentCanvas draft={draft} />
                  </div>
                )}

                {/* Mode C: Both Documents (Spoken on Left, Output on Right) */}
                {focusMode === 'both' && (
                  <div className="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5 xl:gap-8 animate-in fade-in duration-150">
                    {/* LEFT: Spoken Language Generated Document */}
                    <div className="w-full max-w-[540px] xl:max-w-[580px] flex flex-col items-center">
                      {/* Header Row: Label + Dropdown strictly on the same line */}
                      <div className="w-full mb-2 flex items-center justify-between gap-2 px-2 text-xs text-munshi-muted">
                        <span className="font-semibold uppercase tracking-wider text-[11px] text-munshi-foreground flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                          <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                          <span>Spoken Language Document</span>
                        </span>

                        {/* Companion Language Dropdown */}
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => setCompanionLangMenuOpen(!companionLangMenuOpen)}
                            className="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                            title="Change spoken/companion language"
                          >
                            <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                            <span className="font-semibold">{companionLangDef?.nativeLabel}</span>
                            <span className="text-[10px] text-munshi-muted">({companionLangDef?.label.split(' ')[0]})</span>
                            <ChevronDown className="w-3 h-3 text-munshi-muted ml-0.5 shrink-0" />
                          </button>

                          {companionLangMenuOpen && (
                            <>
                              <div
                                className="fixed inset-0 z-40"
                                onClick={() => setCompanionLangMenuOpen(false)}
                              />
                              <div className="absolute right-0 mt-1.5 w-52 rounded-2xl border border-munshi-border bg-munshi-surface py-1.5 shadow-modal z-50 animate-in fade-in zoom-in-95 duration-100 max-h-72 overflow-y-auto">
                                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border">
                                  Choose Spoken Language
                                </div>
                                {languages.map((l) => (
                                  <button
                                    key={l.code}
                                    type="button"
                                    onClick={() => {
                                      setCompanionLangCode(l.code);
                                      setCompanionLangMenuOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                                      companionLangCode === l.code
                                        ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                                        : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
                                    }`}
                                  >
                                    <span>{l.nativeLabel}</span>
                                    <span className="text-[11px] text-munshi-muted">{l.label.split(' ')[0]}</span>
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      <InputLanguageCompanionPage
                        primaryDraft={draft}
                        targetLangCode={companionLangCode}
                      />
                    </div>

                    {/* RIGHT: Output Document */}
                    <div className="w-full max-w-[540px] xl:max-w-[580px] flex flex-col items-center">
                      {/* Header Row: Label + Dropdown strictly on the same line */}
                      <div className="w-full mb-2 flex items-center justify-between gap-2 px-2 text-xs text-munshi-muted">
                        <span className="font-semibold uppercase tracking-wider text-[11px] text-munshi-foreground flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                          <FileText className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                          <span>Output Document</span>
                        </span>

                        {/* Persistent Language Selector Dropdown for Output Document */}
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => setOutputLangMenuOpen(!outputLangMenuOpen)}
                            className="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                            title="Change output document language"
                          >
                            <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
                            <span className="font-semibold">{outputLangDef?.nativeLabel || 'English'}</span>
                            <span className="text-[10px] text-munshi-muted">({outputLangDef?.label.split(' ')[0] || 'English'})</span>
                            <ChevronDown className="w-3 h-3 text-munshi-muted ml-0.5 shrink-0" />
                          </button>

                          {outputLangMenuOpen && (
                            <>
                              <div
                                className="fixed inset-0 z-40"
                                onClick={() => setOutputLangMenuOpen(false)}
                              />
                              <div className="absolute right-0 mt-1.5 w-52 rounded-2xl border border-munshi-border bg-munshi-surface py-1.5 shadow-modal z-50 animate-in fade-in zoom-in-95 duration-100 max-h-72 overflow-y-auto">
                                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border">
                                  Choose Output Language
                                </div>
                                {languages.map((l) => (
                                  <button
                                    key={l.code}
                                    type="button"
                                    onClick={() => handleSelectOutputLang(l.code)}
                                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                                      draft.lang === l.code
                                        ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                                        : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
                                    }`}
                                  >
                                    <span>{l.nativeLabel}</span>
                                    <span className="text-[11px] text-munshi-muted">{l.label.split(' ')[0]}</span>
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      <DocumentCanvas draft={draft} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. Floating Improvement/Correction Chat Bar in the Below */}
        {draft && draft.blocks.length > 0 && <FloatingCorrectionBar />}
      </div>

      {/* Facts & Grounding Slide-Over Drawer */}
      {showFactsDrawer && caseState && (
        <aside
          role="complementary"
          aria-label="Case Facts and Evidence"
          className="fixed top-14 bottom-0 right-0 w-full sm:w-[420px] bg-[#FFFFFF] border-l border-[#E7E3DC] shadow-modal z-40 flex flex-col animate-in slide-in-from-right duration-200"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-[#E7E3DC] p-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#B66B45]" />
              <h3 className="text-sm font-semibold text-[#25231F]">
                Case Facts & Supporting Data
              </h3>
            </div>
            <IconButton
              label="Close drawer"
              size="sm"
              variant="ghost"
              onClick={() => setShowFactsDrawer(false)}
            >
              <X className="h-4 w-4" />
            </IconButton>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <FollowUpCard />
            <UnderstandingReview />
            <FieldChips />
            {caseState.segments.length > 0 && (
              <RawTranscript segments={caseState.segments} />
            )}
            <DocumentUpload
              uploadMode={docTypeDef?.documentUpload || 'optional'}
              onDocumentProcessed={handleDocumentProcessed}
            />
          </div>
        </aside>
      )}
    </div>
  );
};
