'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getLanguageByCode } from '@/config/languages';
import type { DraftBlock } from '@/contracts';
import { AlertTriangle, FileText, Lock, Pencil, Check } from 'lucide-react';

interface EditableBlockProps {
  block: DraftBlock;
  className?: string;
  textareaClassName?: string;
  groundingPolicy?: 'strict' | 'facts' | 'creative';
  placeholder?: string;
  prefix?: React.ReactNode;
  readOnly?: boolean;
}

export const EditableBlock: React.FC<EditableBlockProps> = ({
  block,
  className = '',
  textareaClassName = '',
  groundingPolicy = 'facts',
  placeholder = 'Type to edit...',
  prefix,
  readOnly = false,
}) => {
  const {
    draft,
    currentTTSBlockId,
    focusedEvidenceId,
    setFocusedEvidenceId,
    updateDraftBlock,
    commitDraftBlockEdit,
    verifyDraftBlock,
  } = useMunshiStore();

  const [text, setText] = useState(block.text);
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const langDef = getLanguageByCode(draft?.lang || 'en-IN');
  const isPlaying = currentTTSBlockId === block.id;
  const isUnverified = block.grounding === 'unverified';
  const isLocked = block.locked || readOnly;

  // Sync external text changes (e.g. from LLM streaming, tone changes, translations)
  useEffect(() => {
    setText(block.text);
  }, [block.text]);

  // Dynamic auto-resize for textarea height to fit content perfectly without scrollbars
  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 24)}px`;
  };

  useEffect(() => {
    autoResize();
  }, [text, isFocused]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);
    updateDraftBlock(block.id, newText);
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
    commitDraftBlockEdit(block.id, text);
  };

  const fontFamilyStyle = langDef?.fontFamily
    ? { fontFamily: langDef.fontFamily }
    : undefined;

  if (isLocked) {
    return (
      <div
        className={`group relative rounded-xl p-2 transition-all ${
          isPlaying ? 'bg-amber-100/70 ring-2 ring-amber-400' : ''
        } ${className}`}
      >
        <div className="flex items-start gap-1.5 text-slate-500">
          <Lock className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
          <p
            dir="auto"
            style={fontFamilyStyle}
            className={`whitespace-pre-line leading-relaxed text-slate-800 ${textareaClassName}`}
          >
            {text}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group relative rounded-xl transition-all ${
        isPlaying
          ? 'bg-amber-100/70 ring-2 ring-amber-400 p-1.5'
          : isFocused
          ? 'bg-white ring-2 ring-munshi-500/20 border border-munshi-400 shadow-soft-sm p-1.5'
          : isUnverified
          ? 'bg-amber-50/60 dark:bg-amber-950/20 border-l-2 border-amber-400/90 pl-2 pr-1.5 py-1'
          : 'p-1.5 transition-colors'
      } ${className}`}
    >
      {/* Print-only clean vector paragraph (zero textarea scrollbar artifacts in PDF) */}
      <div className="hidden print:block">
        {prefix}
        <p
          dir="auto"
          style={fontFamilyStyle}
          className={`whitespace-pre-line leading-relaxed text-slate-900 ${textareaClassName}`}
        >
          {text}
        </p>
      </div>

      {/* Screen interactive in-place editor */}
      <div className="print:hidden">
        {/* Review logo & Reviewed button positioned at the top left outside the selected text */}
        {isUnverified && (
          <div className="absolute -top-3.5 left-0 z-20 select-none">
            {/* Small Review logo sign (visible when not hovering the reviewed action) */}
            <div
              className="group-hover:hidden flex items-center gap-1 rounded-full bg-amber-100/95 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-700 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800 dark:text-amber-300 shadow-2xs"
              title="Review unverified detail"
            >
              <AlertTriangle className="h-2.5 w-2.5 text-amber-600 shrink-0" />
              <span>Review</span>
            </div>

            {/* Reviewed confirmation button (visible on hover at top-left outside text) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                verifyDraftBlock(block.id);
              }}
              title="Click to confirm detail as reviewed"
              className="hidden group-hover:flex items-center gap-1 rounded-full bg-white dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-400 dark:border-emerald-600 shadow-xs hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer transition-all animate-in fade-in"
            >
              <Check className="h-3 w-3 text-emerald-600" />
              <span>Reviewed</span>
            </button>
          </div>
        )}

        <div className="flex items-start gap-1">
          {prefix && <div className="shrink-0 select-none pt-0.5">{prefix}</div>}
          <div className="relative w-full">
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              dir="auto"
              spellCheck={false}
              onChange={handleChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder={placeholder}
              style={fontFamilyStyle}
              className={`w-full resize-none overflow-hidden bg-transparent border-0 p-0 text-slate-900 focus:outline-none focus:ring-0 leading-relaxed placeholder:text-slate-300 transition-colors ${textareaClassName}`}
            />
          </div>
        </div>

        {/* Provenance & Grounding Chips */}
        {groundingPolicy !== 'creative' && block.evidenceIds && block.evidenceIds.length > 0 && (
          <div
            className={`mt-1 flex flex-wrap items-center gap-1.5 transition-opacity ${
              isFocused ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {block.evidenceIds.map((evId) => (
              <button
                key={evId}
                type="button"
                onClick={() =>
                  setFocusedEvidenceId(focusedEvidenceId === evId ? null : evId)
                }
                className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-medium transition-colors ${
                  focusedEvidenceId === evId
                    ? 'bg-munshi-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <FileText className="h-2.5 w-2.5" />
                <span>Citation</span>
              </button>
            ))}

            {isUnverified && (
              <span className="flex items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 text-[9px] font-semibold text-rose-700 border border-rose-200">
                <AlertTriangle className="h-2.5 w-2.5 text-rose-600" />
                Unverified
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
