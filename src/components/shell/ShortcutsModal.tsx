'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { Dialog } from '@/components/ui/Dialog';
import { Keyboard } from 'lucide-react';

interface ShortcutRowProps {
  label: string;
  keys: string[];
}

const ShortcutRow: React.FC<ShortcutRowProps> = ({ label, keys }) => (
  <div className="flex items-center justify-between py-2 border-b border-munshi-border/60 last:border-b-0">
    <span className="text-xs text-munshi-foreground font-medium">{label}</span>
    <div className="flex items-center gap-1.5">
      {keys.map((k, i) => (
        <kbd
          key={i}
          className="min-w-6 px-1.5 py-0.5 text-center text-[11px] font-mono font-semibold text-munshi-foreground bg-munshi-surface-subtle border border-munshi-border rounded shadow-xs"
        >
          {k}
        </kbd>
      ))}
    </div>
  </div>
);

export const ShortcutsModal: React.FC = () => {
  const { showShortcutsModal, setShowShortcutsModal } = useMunshiStore();

  if (!showShortcutsModal) return null;

  return (
    <Dialog
      open={showShortcutsModal}
      onClose={() => setShowShortcutsModal(false)}
      title="Keyboard Shortcuts"
      description="Quick shortcuts to speed up your multilingual drafting workflow."
    >
      <div className="space-y-5 pt-1">
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-munshi-muted mb-2">
            Navigation & System
          </h4>
          <div className="rounded-xl border border-munshi-border bg-munshi-surface px-3">
            <ShortcutRow label="Toggle voice dictation (Mic)" keys={['Ctrl', 'Shift', 'M']} />
            <ShortcutRow label="Open shortcuts cheat sheet" keys={['?']} />
            <ShortcutRow label="Toggle sidebar expand/collapse" keys={['Ctrl', 'B']} />
            <ShortcutRow label="Search saved documents" keys={['Ctrl', 'K']} />
            <ShortcutRow label="Toggle dark / light mode" keys={['Ctrl', 'Shift', 'D']} />
            <ShortcutRow label="Go to New Draft" keys={['1']} />
            <ShortcutRow label="Go to Active Editor" keys={['2']} />
            <ShortcutRow label="Go to Settings" keys={['5']} />
            <ShortcutRow label="Close dialog / drawer / search" keys={['Esc']} />
          </div>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-munshi-muted mb-2">
            Drafting & Studio
          </h4>
          <div className="rounded-xl border border-munshi-border bg-munshi-surface px-3">
            <ShortcutRow label="Generate document / Submit prompt" keys={['Ctrl', 'Enter']} />
            <ShortcutRow label="Back to Studio" keys={['Ctrl', '1']} />
          </div>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-munshi-muted mb-2">
            Active Editor
          </h4>
          <div className="rounded-xl border border-munshi-border bg-munshi-surface px-3">
            <ShortcutRow label="Save draft to studio" keys={['Ctrl', 'S']} />
            <ShortcutRow label="Undo previous revision" keys={['Ctrl', 'Z']} />
            <ShortcutRow label="Redo revision" keys={['Ctrl', 'Shift', 'Z']} />
            <ShortcutRow label="Toggle Side-by-side / Single view" keys={['Ctrl', 'Shift', 'S']} />
            <ShortcutRow label="Toggle Case Evidence drawer" keys={['Ctrl', 'Shift', 'E']} />
            <ShortcutRow label="Toggle Verify Translation drawer" keys={['Ctrl', 'Shift', 'V']} />
            <ShortcutRow label="Print / Export PDF" keys={['Ctrl', 'P']} />
          </div>
        </div>
      </div>
    </Dialog>
  );
};
