import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, disabled, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <textarea
          ref={ref}
          disabled={disabled}
          className={twMerge(
            clsx(
              'w-full rounded-xl border border-munshi-border bg-munshi-surface p-3.5 text-sm text-munshi-foreground placeholder:text-munshi-muted/60',
              'transition-all duration-150 leading-relaxed',
              'focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15',
              'disabled:bg-munshi-surface-subtle disabled:text-munshi-muted disabled:cursor-not-allowed',
              error && 'border-munshi-danger focus:border-munshi-danger focus:ring-munshi-danger/15',
              className
            )
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-munshi-danger">{error}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
