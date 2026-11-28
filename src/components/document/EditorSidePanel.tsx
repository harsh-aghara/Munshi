'use client';

import React from 'react';
import type { Draft } from '@/contracts';
import { VerifyTranslationDrawer } from './VerifyTranslationDrawer';
import { CaseEvidenceDrawer } from './CaseEvidenceDrawer';

interface EditorSidePanelProps {
  isOpen: boolean;
  sidePanelWidth: number;
  isResizing: boolean;
  draft: Draft | null;
  inputLangCode: string | null;
  verifyDrawerOpen: boolean;
  evidenceDrawerOpen: boolean;
  onStartResize: () => void;
  onStepWidth: (delta: number) => void;
  onCloseVerify: () => void;
  onCloseEvidence: () => void;
}

export const EditorSidePanel: React.FC<EditorSidePanelProps> = ({
  isOpen,
  sidePanelWidth,
  isResizing,
  draft,
  inputLangCode,
  verifyDrawerOpen,
  evidenceDrawerOpen,
  onStartResize,
  onStepWidth,
  onCloseVerify,
  onCloseEvidence,
}) => (
  <div
    style={{ '--panel-w': `${sidePanelWidth}px` } as React.CSSProperties}
    className={`no-print overflow-hidden bg-munshi-surface shrink-0 ${
      isResizing ? '' : 'transition-[width,opacity] duration-200 ease-out'
    } ${
      isOpen
        ? 'fixed inset-y-0 right-0 z-[45] w-full max-w-[440px] shadow-modal md:static md:inset-auto md:z-auto md:shadow-none md:max-w-none md:w-[var(--panel-w)] md:border-l md:border-munshi-border opacity-100 flex flex-row h-full'
        : 'w-0 opacity-0 pointer-events-none h-full'
    }`}
  >
    {isOpen && (
      <>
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
            onStartResize();
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              onStepWidth(24);
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              onStepWidth(-24);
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
              onClose={onCloseVerify}
              draft={draft}
              inputLangCode={inputLangCode}
            />
          )}

          {evidenceDrawerOpen && (
            <CaseEvidenceDrawer
              isOpen={evidenceDrawerOpen}
              onClose={onCloseEvidence}
            />
          )}
        </div>
      </>
    )}
  </div>
);
