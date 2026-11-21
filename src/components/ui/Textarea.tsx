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
              'w-full rounded-xl border border-[#E7E3DC] bg-[#FFFFFF] p-3.5 text-sm text-[#25231F] placeholder:text-[#77736D]/60',
              'transition-all duration-150 leading-relaxed',
              'focus:border-[#8B4F35] focus:outline-none focus:ring-2 focus:ring-[#8B4F35]/15',
              'disabled:bg-[#F7F6F2] disabled:text-[#77736D] disabled:cursor-not-allowed',
              error && 'border-[#B84B43] focus:border-[#B84B43] focus:ring-[#B84B43]/15',
              className
            )
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-[#B84B43]">{error}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
