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
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#77736D] pointer-events-none">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          disabled={disabled}
          className={twMerge(
            clsx(
              'w-full rounded-xl border border-[#E7E3DC] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#25231F] placeholder:text-[#77736D]/60',
              'transition-all duration-150',
              'focus:border-[#8B4F35] focus:outline-none focus:ring-2 focus:ring-[#8B4F35]/15',
              'disabled:bg-[#F7F6F2] disabled:text-[#77736D] disabled:cursor-not-allowed',
              icon && 'pl-9.5',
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

Input.displayName = 'Input';
