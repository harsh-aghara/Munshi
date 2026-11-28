'use client';

import React from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { HeaderControls } from '@/components/common/HeaderControls';

interface EditorHeaderProps {
  title: string;
  draftVersion?: number;
  statusNotification: { message: string; type: 'success' | 'info' } | null;
  onBack: () => void;
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  title,
  draftVersion,
  statusNotification,
  onBack,
}) => (
  <div className="w-full flex items-center justify-between gap-3 shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-2.5 bg-munshi-bg z-20 select-none no-print">
    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center justify-center h-8 w-8 rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shrink-0"
        title="Back to Studio (Ctrl+1)"
        aria-label="Back to Studio (Ctrl+1)"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
      </button>

      <div className="flex items-center gap-2 min-w-0 overflow-hidden flex-1">
        <h1
          title={title}
          className="font-editorial text-base sm:text-lg font-semibold text-munshi-foreground truncate shrink min-w-0"
        >
          {title}
        </h1>

        {draftVersion !== undefined && draftVersion > 1 && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-munshi-accent-soft text-munshi-accent-strong shrink-0">
            v{draftVersion}
          </span>
        )}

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
);
