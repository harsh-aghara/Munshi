'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';

interface InlineRenameInputProps {
  initialValue: string;
  onConfirm: (nextTitle: string) => Promise<void> | void;
  onCancel: () => void;
  size?: 'sm' | 'md';
}

/**
 * Inline document title editor supporting Enter to save, Escape to cancel,
 * blur-to-commit, and explicit confirm/cancel actions without browser prompts.
 */
export const InlineRenameInput: React.FC<InlineRenameInputProps> = ({
  initialValue,
  onConfirm,
  onCancel,
  size = 'sm',
}) => {
  const [value, setValue] = useState(initialValue);
  const [isEmptyError, setIsEmptyError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const input = inputRef.current;
    if (input) {
      input.focus();
      input.select();
    }
  }, []);

  const commit = async () => {
    if (finishedRef.current || isSubmitting) return;
    const trimmed = value.trim();
    if (!trimmed) {
      setIsEmptyError(true);
      inputRef.current?.focus();
      return;
    }
    finishedRef.current = true;
    if (trimmed === initialValue.trim()) {
      onCancel();
      return;
    }
    setIsSubmitting(true);
    try {
      await onConfirm(trimmed);
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancel = () => {
    if (finishedRef.current || isSubmitting) return;
    finishedRef.current = true;
    onCancel();
  };

  const handleBlur = () => {
    if (finishedRef.current || isSubmitting) return;
    const trimmed = value.trim();
    if (!trimmed || trimmed === initialValue.trim()) {
      cancel();
      return;
    }
    void commit();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      void commit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
  };

  const inputSizing =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-xs rounded-md'
      : 'px-2 py-1 text-sm rounded-lg';

  const iconSizing = size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';
  const btnPadding = size === 'sm' ? 'p-0.5' : 'p-1';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex items-center gap-1 min-w-0 flex-1"
    >
      <input
        ref={inputRef}
        type="text"
        value={value}
        disabled={isSubmitting}
        aria-label="Document title"
        aria-invalid={isEmptyError}
        maxLength={120}
        onChange={(e) => {
          setValue(e.target.value);
          if (isEmptyError) setIsEmptyError(false);
        }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={`w-full min-w-0 border bg-munshi-bg text-munshi-foreground font-medium focus:outline-none focus:ring-1 ${inputSizing} ${
          isEmptyError
            ? 'border-munshi-danger focus:border-munshi-danger focus:ring-munshi-danger/30'
            : 'border-munshi-accent focus:border-munshi-accent focus:ring-munshi-accent/30'
        }`}
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          void commit();
        }}
        disabled={isSubmitting}
        title="Save title (Enter)"
        aria-label="Save title"
        className={`${btnPadding} rounded-md text-munshi-accent hover:bg-munshi-accent-soft transition-colors cursor-pointer shrink-0`}
      >
        <Check className={iconSizing} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          cancel();
        }}
        disabled={isSubmitting}
        title="Cancel rename (Esc)"
        aria-label="Cancel rename"
        className={`${btnPadding} rounded-md text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shrink-0`}
      >
        <X className={iconSizing} />
      </button>
    </div>
  );
};
