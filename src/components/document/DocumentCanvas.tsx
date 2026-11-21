'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getDocTypeById } from '@/config/doctypes';
import { getLanguageByCode } from '@/config/languages';
import { LetterLayout } from './LetterLayout';
import { EmailLayout } from './EmailLayout';
import { ProseLayout } from './ProseLayout';
import { VerseLayout } from './VerseLayout';
import { FileText, Edit3, ShieldAlert } from 'lucide-react';
import type { Draft } from '@/contracts';

interface DocumentCanvasProps {
  draft: Draft;
}

export const DocumentCanvas: React.FC<DocumentCanvasProps> = ({ draft }) => {
  const { prefs } = useMunshiStore();

  const docTypeDef = getDocTypeById(draft.docType);
  const groundingPolicy = docTypeDef?.grounding || 'facts';
  const langDef = getLanguageByCode(draft.lang);

  const fontFamilyStyle = langDef?.fontFamily
    ? { fontFamily: langDef.fontFamily }
    : undefined;

  const renderLayout = () => {
    switch (draft.layout) {
      case 'letter':
        return (
          <LetterLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'email':
        return (
          <EmailLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'verse':
        return (
          <VerseLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
      case 'prose':
      default:
        return (
          <ProseLayout
            blocks={draft.blocks}
            groundingPolicy={groundingPolicy}
          />
        );
    }
  };

  const hasUnverifiedBlocks = draft.blocks.some(
    (b) => b.grounding === 'unverified'
  );

  return (
    <div className="w-full flex flex-col items-center justify-start pb-28 pt-4 sm:pt-8 px-2 sm:px-4">
      {/* Disclaimer / Unverified notice for official grievances if needed */}
      {hasUnverifiedBlocks && groundingPolicy === 'strict' && (
        <div className="mb-4 w-full max-w-[760px] flex items-center gap-2 rounded-xl border border-[#F6D0CC] bg-[#FDF0EE] px-4 py-2.5 text-xs text-[#B84B43] shadow-xs">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#B84B43]" />
          <span>
            Some details in this official document are unverified against your inputs. Please review highlighted sections before sending.
          </span>
        </div>
      )}

      {/* A4-styled Document Sheet */}
      <div
        id="munshi-document-preview"
        style={fontFamilyStyle}
        className="document-sheet w-full max-w-[760px] min-h-[750px] sm:min-h-[920px] rounded-xl sm:rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] p-6 sm:p-12 md:p-16 shadow-paper transition-all select-text"
      >
        {renderLayout()}
      </div>

      {/* In-place edit hint */}
      <div className="mt-4 flex items-center gap-1.5 text-xs text-[#77736D] select-none">
        <Edit3 className="h-3 w-3 text-[#B66B45]" />
        <span>Click any block to edit directly in place</span>
      </div>
    </div>
  );
};
