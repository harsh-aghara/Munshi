'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { PenTool } from 'lucide-react';

const CRAFTING_PHRASES = [
  'Reading your intent...',
  'Structuring official salutations...',
  'Checking factual grounding...',
  'Balancing formal register...',
  'Polishing sentence flow...',
  'Aligning stationery layout...',
  'Verifying dates & references...',
  'Refining closing remarks...',
];

const TRANSLATING_PHRASES = [
  'Mapping regional idioms...',
  'Preserving account numbers & dates...',
  'Aligning script typography...',
  'Checking formal honorifics...',
  'Balancing cultural register...',
  'Verifying line-by-line fidelity...',
];

export const StudioCraftingOverlay: React.FC = () => {
  const { isLoading, loadingMessage } = useMunshiStore();
  const [phraseIdx, setPhraseIdx] = useState(0);

  const isTranslating = Boolean(
    loadingMessage && /translat|rewrit/i.test(loadingMessage)
  );
  const phrases = isTranslating ? TRANSLATING_PHRASES : CRAFTING_PHRASES;

  useEffect(() => {
    if (!isLoading) {
      setPhraseIdx(0);
      return;
    }

    const interval = setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % phrases.length);
    }, 1500);

    return () => clearInterval(interval);
  }, [isLoading, phrases.length]);

  if (!isLoading) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={loadingMessage || 'Working on your document'}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-munshi-bg/85 backdrop-blur-md p-4 animate-in fade-in duration-200 select-none"
    >
      <div className="w-full max-w-sm rounded-2xl border border-munshi-border bg-munshi-surface/95 p-7 shadow-modal text-center space-y-5 animate-in zoom-in-95 duration-200">
        {/* Animated Scribe Nib Emblem */}
        <div className="relative mx-auto flex h-14 w-14 items-center justify-center">
          <span className="absolute inset-0 rounded-2xl bg-munshi-accent-soft animate-ping opacity-40" />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-munshi-accent/30 bg-munshi-accent-soft text-munshi-accent-strong shadow-xs">
            <PenTool className="h-6 w-6 stroke-[1.7] animate-pulse" />
          </div>
        </div>

        {/* Primary Operation Title */}
        <div className="space-y-1.5">
          <h3 className="font-editorial text-lg sm:text-xl font-semibold text-munshi-foreground tracking-tight">
            {loadingMessage || 'Crafting your document...'}
          </h3>

          {/* Rotating Live Activity Phrase */}
          <p
            key={phraseIdx}
            className="text-xs font-medium text-munshi-muted animate-in fade-in slide-in-from-bottom-1 duration-300 min-h-[1rem]"
          >
            {phrases[phraseIdx]}
          </p>
        </div>

        {/* Smooth Indeterminate Ink-Stroke Progress Bar */}
        <div className="w-full h-1 rounded-full bg-munshi-surface-subtle overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-munshi-accent/40 via-munshi-accent to-munshi-accent/40 animate-[munshi-progress_1.4s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
};
