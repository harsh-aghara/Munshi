import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, error, disabled, ...props }, ref) => {
    return (
      <div className="relative w-full">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-munshi-muted pointer-events-none">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          disabled={disabled}
          className={twMerge(
            clsx(
              'w-full rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2 text-sm text-munshi-foreground placeholder:text-munshi-muted/60',
              'transition-all duration-150',
              'focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15',
              'disabled:bg-munshi-surface-subtle disabled:text-munshi-muted disabled:cursor-not-allowed',
              icon && 'pl-9.5',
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

Input.displayName = 'Input';
