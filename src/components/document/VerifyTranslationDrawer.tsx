'use client';

import React, { useState, useEffect } from 'react';
import { MunshiApiClient } from '@/lib/api-client';
import { getLanguageByCode } from '@/config/languages';
import { getDocTypeById } from '@/config/doctypes';
import {
  X,
  Languages,
  Download,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import type { Draft } from '@/contracts';

interface VerifyTranslationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  draft: Draft;
  inputLangCode: string;
}

export const VerifyTranslationDrawer: React.FC<VerifyTranslationDrawerProps> = ({
  isOpen,
  onClose,
  draft,
  inputLangCode,
}) => {
  const [translatedDraft, setTranslatedDraft] = useState<Draft | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const inputLangDef = getLanguageByCode(inputLangCode);
  const docTypeDef = getDocTypeById(draft.docType);

  // Auto-translate when drawer opens or when draft/target language changes
  useEffect(() => {
    if (!isOpen) return;

    if (
      !translatedDraft ||
      translatedDraft.lang !== inputLangCode ||
      translatedDraft.version !== draft.version
    ) {
      triggerTranslation();
    }
  }, [isOpen, inputLangCode, draft.version]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const triggerTranslation = async () => {
    try {
      setIsTranslating(true);
      setError(null);
      const res = await MunshiApiClient.translateDraft(draft, inputLangCode);
      setTranslatedDraft(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate translation.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleCopy = async () => {
    if (!translatedDraft) return;
    const fullText = translatedDraft.blocks.map((b) => b.text).join('\n\n');
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!translatedDraft || typeof window === 'undefined') return;
    const fullText = translatedDraft.blocks.map((b) => b.text).join('\n\n');
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const cleanSubject =
      translatedDraft.blocks.find((b) => b.role === 'subject')?.text ||
      'Munshi_Verified_Document';
    const cleanTitle = cleanSubject
      .replace(/^(subject|विषय|વિષય)\s*[:\-—]\s*/i, '')
      .replace(/[^a-zA-Z0-9_\-\u0900-\u0D7F]/g, '_')
      .slice(0, 36) || 'Munshi_Verified_Document';
    a.download = `${cleanTitle}_${inputLangCode}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  const fontFamilyStyle = inputLangDef?.fontFamily
    ? { fontFamily: inputLangDef.fontFamily }
    : undefined;

  const isIndic = inputLangDef?.script && inputLangDef.script !== 'Latin';
  const leadingClass = isIndic ? 'leading-[1.8] tracking-normal' : 'leading-relaxed tracking-normal';

  return (
    <aside
      role="complementary"
      aria-label="Verify Translation Drawer"
      className="h-full w-full bg-munshi-surface flex flex-col select-text min-h-0"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between border-b border-munshi-border px-5 py-3.5 select-none bg-munshi-surface-subtle/50 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Languages className="h-4 w-4 text-munshi-accent shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-munshi-foreground truncate">
              Verify in {inputLangDef?.nativeLabel || inputLangDef?.label || 'Input Language'}
            </h3>
            <p className="text-[11px] text-munshi-muted truncate">
              Read-only companion document for cross-verification
            </p>
          </div>
        </div>

        <IconButton
          label="Close verification drawer"
          size="sm"
          variant="ghost"
          onClick={onClose}
          className="text-munshi-muted hover:text-munshi-foreground shrink-0"
        >
          <X className="h-4 w-4" />
        </IconButton>
      </div>

      {/* Drawer Content */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 bg-munshi-bg/40">
        {isTranslating ? (
          /* Clean editorial inline loading (ZERO marketing checklists) */
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <Loader2 className="h-6 w-6 text-munshi-accent animate-spin mb-3" />
            <p className="text-sm font-medium text-munshi-foreground mb-1">
              Translating into {inputLangDef?.nativeLabel || 'input language'}...
            </p>
            <p className="text-xs text-munshi-muted max-w-xs">
              Preserving numbers, dates, references, and official stationery layout.
            </p>
          </div>
        ) : error ? (
          /* Error recovery state */
          <div className="rounded-xl border border-munshi-danger/30 bg-munshi-danger-soft/40 p-4 text-xs text-munshi-danger space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Translation Unavailable</span>
            </div>
            <p>{error}</p>
            <button
              type="button"
              onClick={triggerTranslation}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-munshi-danger/40 bg-munshi-surface text-xs font-semibold text-munshi-danger hover:bg-munshi-danger-soft transition-colors cursor-pointer"
            >
              Retry Translation
            </button>
          </div>
        ) : translatedDraft ? (
          /* Ready translation sheet */
          <div className="space-y-4">
            {/* Action Bar inside Drawer: subtle Download Copy + Copy (ZERO orphaned disabled buttons) */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs select-none no-print">
              <span className="text-[11px] font-medium text-munshi-muted flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-munshi-muted" />
                <span>Stationery Copy ({inputLangDef?.nativeLabel})</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground transition-colors cursor-pointer shadow-2xs"
                  title="Copy translated text"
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

                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-foreground transition-colors cursor-pointer shadow-2xs"
                  title="Download translated text file"
                >
                  <Download className="w-3.5 h-3.5 text-munshi-muted" />
                  <span>Download Copy</span>
                </button>
              </div>
            </div>

            {/* Read-Only Archival Sheet Preview */}
            <div
              style={fontFamilyStyle}
              className={`rounded-[4px] border border-munshi-paper-border bg-white dark:bg-[#1E1D1B] p-6 sm:p-8 shadow-paper text-xs sm:text-sm text-munshi-foreground ${leadingClass}`}
            >
              {translatedDraft.blocks.map((block) => {
                if (block.role === 'subject') {
                  return (
                    <div
                      key={block.id}
                      className="my-3 font-semibold text-munshi-foreground"
                    >
                      <span className="font-editorial font-bold mr-1.5">
                        {inputLangDef?.code === 'gu-IN'
                          ? 'વિષય: '
                          : inputLangDef?.code === 'hi-IN'
                          ? 'विषय: '
                          : 'Subject: '}
                      </span>
                      <span className="font-editorial font-bold text-sm sm:text-base">
                        {block.text.replace(/^(subject|विषय|વિષય)\s*[:\-—]\s*/i, '')}
                      </span>
                    </div>
                  );
                }

                if (block.role === 'date') {
                  return (
                    <div
                      key={block.id}
                      className="text-right text-munshi-muted font-medium mb-2"
                    >
                      {block.text}
                    </div>
                  );
                }

                if (block.role === 'recipient') {
                  return (
                    <div
                      key={block.id}
                      className="my-2 text-munshi-foreground whitespace-pre-line font-medium"
                    >
                      <div className="text-xs text-munshi-muted font-semibold mb-0.5">
                        {inputLangDef?.code === 'gu-IN'
                          ? 'પ્રતિ,'
                          : inputLangDef?.code === 'hi-IN'
                          ? 'प्रति,'
                          : 'To,'}
                      </div>
                      {block.text}
                    </div>
                  );
                }

                if (block.role === 'salutation') {
                  return (
                    <div
                      key={block.id}
                      className="my-2 font-semibold text-munshi-foreground"
                    >
                      {block.text}
                    </div>
                  );
                }

                if (block.role === 'closing') {
                  return (
                    <div
                      key={block.id}
                      className="pt-3 max-w-xs font-medium text-munshi-foreground whitespace-pre-line"
                    >
                      {block.text}
                    </div>
                  );
                }

                if (block.role === 'enclosures') {
                  return (
                    <div
                      key={block.id}
                      className="pt-2 text-xs text-munshi-muted border-t border-munshi-border-subtle mt-3 whitespace-pre-line"
                    >
                      <div className="font-semibold mb-0.5">
                        {inputLangDef?.code === 'gu-IN'
                          ? 'બીડાણ:'
                          : inputLangDef?.code === 'hi-IN'
                          ? 'संलग्नक:'
                          : 'Enclosures:'}
                      </div>
                      {block.text}
                    </div>
                  );
                }

                // Standard body paragraph
                return (
                  <p
                    key={block.id}
                    dir="auto"
                    className="my-3 whitespace-pre-line text-justify sm:text-left text-munshi-foreground"
                  >
                    {block.text}
                  </p>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
};
