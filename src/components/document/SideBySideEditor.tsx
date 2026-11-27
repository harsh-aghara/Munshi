'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { DocumentCanvas } from './DocumentCanvas';
import { computeWordDiff, DiffToken } from '@/lib/diff';
import { Split, Check, RotateCcw, ArrowRight, Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Draft } from '@/contracts';

interface SideBySideEditorProps {
  currentDraft: Draft;
  previousDraft: Draft | null;
}

export const SideBySideEditor: React.FC<SideBySideEditorProps> = ({
  currentDraft,
  previousDraft,
}) => {
  const { setEditorViewMode, undoDraft } = useMunshiStore();

  const prevText = previousDraft
    ? previousDraft.blocks.map((b) => b.text).join('\n\n')
    : 'No previous revision yet. Start editing to track history.';

  const currText = currentDraft.blocks.map((b) => b.text).join('\n\n');
  const diffTokens: DiffToken[] = previousDraft ? computeWordDiff(prevText, currText) : [];

  return (
    <div className="w-full space-y-4">
      {/* Top Split View Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 rounded-xl border border-munshi-border bg-munshi-surface text-xs shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <Split className="h-4 w-4 text-munshi-accent shrink-0" />
          <span className="font-semibold text-munshi-foreground">
            Side-by-Side Revision Comparison
          </span>
          <span className="text-munshi-muted">
            (v{previousDraft?.version || 1} vs v{currentDraft.version})
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {previousDraft && (
            <button
              type="button"
              onClick={undoDraft}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-munshi-muted hover:text-munshi-danger hover:bg-munshi-surface-subtle rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Revert to v{previousDraft.version}</span>
            </button>
          )}

          <Button
            size="xs"
            variant="secondary"
            onClick={() => setEditorViewMode('single')}
          >
            <span>Exit Split View</span>
          </Button>
        </div>
      </div>

      {/* Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Previous Version / Diff */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2 text-xs">
            <span className="font-semibold text-munshi-muted uppercase tracking-wider text-[11px]">
              Previous Version {previousDraft ? `(v${previousDraft.version})` : ''}
            </span>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                <span>Added</span>
              </span>
              <span className="flex items-center gap-1 text-rose-700 dark:text-rose-400">
                <span className="inline-block h-2 w-2 rounded-full bg-rose-500" />
                <span>Removed</span>
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-munshi-border bg-munshi-surface p-6 shadow-paper min-h-[500px] text-sm leading-relaxed overflow-y-auto max-h-[85vh]">
            {previousDraft ? (
              <div className="whitespace-pre-wrap font-serif text-[15px] leading-relaxed text-munshi-foreground">
                {diffTokens.map((token, i) => {
                  if (token.type === 'added') {
                    return (
                      <span
                        key={i}
                        className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-medium px-0.5 rounded"
                      >
                        {token.value}
                      </span>
                    );
                  }
                  if (token.type === 'removed') {
                    return (
                      <span
                        key={i}
                        className="bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300 line-through px-0.5 rounded opacity-75"
                      >
                        {token.value}
                      </span>
                    );
                  }
                  return <span key={i}>{token.value}</span>;
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center text-munshi-muted space-y-2">
                <Eye className="h-8 w-8 text-munshi-muted/40 stroke-1" />
                <p className="text-xs">
                  This is the initial version (v1). As you refine or edit, previous versions and word-level diffs will appear here side-by-side.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Active Editable Canvas */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2 text-xs">
            <span className="font-semibold text-munshi-accent-strong uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-munshi-accent animate-pulse" />
              <span>Current Editable Draft (v{currentDraft.version})</span>
            </span>
            <span className="text-[10px] text-munshi-muted">Click text to edit</span>
          </div>

          <DocumentCanvas draft={currentDraft} />
        </div>
      </div>
    </div>
  );
};
