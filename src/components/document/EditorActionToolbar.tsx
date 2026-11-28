'use client';

import React from 'react';
import {
  Volume2,
  Square,
  Copy,
  Check,
  Download,
  Printer,
  Bookmark,
  Send,
} from 'lucide-react';

interface EditorActionToolbarProps {
  isPlayingTTS: boolean;
  copied: boolean;
  savedRecently: boolean;
  onToggleReadAloud: () => void;
  onCopyText: () => void;
  onDownload: () => void;
  onPrint: () => void;
  onSave: () => void;
  onSend: () => void;
}

export const EditorActionToolbar: React.FC<EditorActionToolbarProps> = ({
  isPlayingTTS,
  copied,
  savedRecently,
  onToggleReadAloud,
  onCopyText,
  onDownload,
  onPrint,
  onSave,
  onSend,
}) => (
  <div
    role="toolbar"
    aria-label="Document actions"
    className="mt-5 flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl border border-munshi-border bg-munshi-surface shadow-paper no-print select-none relative z-10"
  >
    <button
      type="button"
      onClick={onToggleReadAloud}
      aria-label={isPlayingTTS ? 'Stop reading aloud' : 'Listen to document'}
      title={isPlayingTTS ? 'Stop reading aloud' : 'Listen'}
      className={`flex items-center justify-center h-9 w-9 rounded-lg border transition-colors cursor-pointer ${
        isPlayingTTS
          ? 'border-munshi-accent bg-munshi-accent text-white animate-pulse'
          : 'border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground'
      }`}
    >
      {isPlayingTTS ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
    </button>

    <button
      type="button"
      onClick={onCopyText}
      aria-label={copied ? 'Copied to clipboard' : 'Copy document text'}
      title={copied ? 'Copied' : 'Copy'}
      className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
    >
      {copied ? <Check className="w-4 h-4 text-munshi-success" /> : <Copy className="w-4 h-4" />}
    </button>

    <button
      type="button"
      onClick={onDownload}
      aria-label="Download document"
      title="Download (.txt)"
      className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
    >
      <Download className="w-4 h-4" />
    </button>

    <button
      type="button"
      onClick={onPrint}
      aria-label="Print document"
      title="Print (Ctrl+P)"
      className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
    >
      <Printer className="w-4 h-4" />
    </button>

    <button
      type="button"
      onClick={onSave}
      aria-label={savedRecently ? 'Saved to studio' : 'Save draft'}
      title={savedRecently ? 'Saved' : 'Save (Ctrl+S)'}
      className="flex items-center justify-center h-9 w-9 rounded-lg border border-transparent hover:border-munshi-border hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer"
    >
      {savedRecently ? (
        <Check className="w-4 h-4 text-munshi-success" />
      ) : (
        <Bookmark className="w-4 h-4" />
      )}
    </button>

    <div className="h-5 w-px bg-munshi-border mx-0.5" />

    <button
      type="button"
      onClick={onSend}
      aria-label="Send document"
      title="Send"
      className="flex items-center justify-center h-9 w-9 rounded-lg bg-munshi-primary text-munshi-primary-foreground hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
    >
      <Send className="w-4 h-4" />
    </button>
  </div>
);
