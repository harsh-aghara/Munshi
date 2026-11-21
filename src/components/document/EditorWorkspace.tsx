'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { DocumentCanvas } from './DocumentCanvas';
import { ContextualAI } from './ContextualAI';
import { DiffViewer } from './DiffViewer';
import { QuickImprovementsRail } from './QuickImprovementsRail';
import { SideBySideEditor } from './SideBySideEditor';
import { UnderstandingReview } from '@/components/capture/UnderstandingReview';
import { FieldChips } from '@/components/capture/FieldChips';
import { FollowUpCard } from '@/components/capture/FollowUpCard';
import { RawTranscript } from '@/components/capture/RawTranscript';
import { DocumentUpload } from '@/components/capture/DocumentUpload';
import { TypeOptionsForm } from '@/components/TypeOptionsForm';
import { getDocTypeById } from '@/config/doctypes';
import { MunshiApiClient } from '@/lib/api-client';
import { t } from '@/lib/i18n';
import {
  FileText,
  X,
  Layers,
  Sparkles,
  ArrowRight,
  PenLine,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import type { CaseDoc, Contact, Fact, Draft } from '@/contracts';

export const EditorWorkspace: React.FC = () => {
  const {
    draft,
    setDraft,
    caseState,
    setCaseState,
    draftHistory,
    draftHistoryIndex,
    prefs,
    setLoading,
    setError,
    setActiveView,
  } = useMunshiStore();

  const [showDiff, setShowDiff] = useState(false);
  const [showFactsDrawer, setShowFactsDrawer] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);

  const activeDocTypeId = draft?.docType || caseState?.docType || prefs.lastDocType || 'grievance';
  const docTypeDef = getDocTypeById(activeDocTypeId);

  const previousDraft =
    draftHistoryIndex > 0 ? draftHistory[draftHistoryIndex - 1] : null;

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

  // Generate draft if user came with raw inputs but no draft yet
  const handleGenerateDraft = async () => {
    if (!caseState) return;

    try {
      setIsDrafting(true);
      setLoading(true, t('document.drafting', prefs.uiLang, { type: activeDocTypeId }));

      const letterLang =
        prefs.letterLang === 'same'
          ? caseState.inputLang || 'en-IN'
          : prefs.letterLang;

      const initialDraft: Draft = {
        caseId: caseState.caseId,
        version: 1,
        lang: letterLang,
        docType: activeDocTypeId,
        layout: docTypeDef?.layout || 'letter',
        tone: prefs.tone || { id: 'formal' },
        blocks: [],
      };
      setDraft(initialDraft, false);

      const finalDraft = await MunshiApiClient.streamDraft(
        {
          case: caseState,
          letterLang,
          tone: prefs.tone || { id: 'formal' },
          params: caseState.params || {},
          today: new Date().toISOString().split('T')[0],
        },
        (event) => {
          if (event.type === 'block') {
            setDraft({
              ...initialDraft,
              blocks: [
                ...initialDraft.blocks.filter((b) => b.id !== event.block.id),
                event.block,
              ],
            });
          }
        }
      );

      setDraft(finalDraft, true);
    } catch (err: any) {
      setError(err);
    } finally {
      setIsDrafting(false);
      setLoading(false);
    }
  };

  const { editorViewMode } = useMunshiStore();

  return (
    <div id="editor-workspace" className="relative flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-munshi-bg transition-colors">
      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-6">
        {!draft || draft.blocks.length === 0 ? (
          /* Case without draft yet (e.g. reviewing facts & followups before drafting) */
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="rounded-2xl border border-munshi-border bg-munshi-surface p-6 shadow-paper text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-munshi-accent-soft text-munshi-accent-strong flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="font-editorial text-2xl font-semibold text-munshi-foreground">
                {caseState
                  ? `Reviewing facts for ${docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : 'document'}`
                  : 'Start a new document'}
              </h2>
              <p className="text-xs sm:text-sm text-munshi-muted max-w-md mx-auto">
                {caseState
                  ? 'Verify extracted facts below or answer any missing details before Munshi drafts your document.'
                  : 'Describe what you need on the home screen or start with a blank document.'}
              </p>

              {caseState && (
                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    isLoading={isDrafting}
                    icon={<Sparkles className="w-4 h-4" />}
                    onClick={handleGenerateDraft}
                  >
                    <span>Draft Document with Munshi</span>
                  </Button>
                </div>
              )}
            </div>

            {/* Case review elements if caseState exists */}
            {caseState && (
              <div className="space-y-4">
                <TypeOptionsForm />
                <FollowUpCard />
                <UnderstandingReview />
                <FieldChips />
                {caseState.segments.length > 0 && (
                  <RawTranscript segments={caseState.segments} />
                )}
              </div>
            )}
          </div>
        ) : (
          /* Active Document Studio Layout */
          <div className="max-w-7xl mx-auto flex items-start justify-center gap-6">
            {/* Docked Left Quick Improvements Rail */}
            <QuickImprovementsRail
              onToggleFactsDrawer={() => setShowFactsDrawer(!showFactsDrawer)}
              showFactsDrawer={showFactsDrawer}
            />

            {/* Center: Canvas or Side-by-Side Comparison */}
            <div className="flex-1 max-w-[820px] w-full min-w-0 flex flex-col items-center">
              {editorViewMode === 'side-by-side' ? (
                <SideBySideEditor currentDraft={draft} previousDraft={previousDraft} />
              ) : (
                <div className="w-full flex flex-col items-center">
                  <DocumentCanvas draft={draft} />
                </div>
              )}

              {/* Centered Refine Action Bar Directly Under Document */}
              <ContextualAI />
            </div>
          </div>
        )}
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
