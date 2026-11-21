import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'subtle' | 'destructive' | 'outline';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant = 'ghost',
      size = 'md',
      label,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-munshi-accent/40 disabled:opacity-40 disabled:pointer-events-none active:scale-95 cursor-pointer';

    const sizeStyles = {
      xs: 'w-6 h-6 rounded-md text-xs',
      sm: 'w-8 h-8 rounded-lg text-sm',
      md: 'w-9 h-9 rounded-xl text-base',
      lg: 'w-11 h-11 rounded-xl text-lg',
    }[size];

    const variantStyles = {
      primary:
        'bg-munshi-foreground text-munshi-surface hover:opacity-90 shadow-xs active:scale-95',
      secondary:
        'bg-munshi-surface text-munshi-foreground border border-munshi-border hover:bg-munshi-surface-subtle hover:border-munshi-border-subtle shadow-xs',
      outline:
        'bg-munshi-surface text-munshi-foreground border border-munshi-border hover:bg-munshi-surface-subtle hover:border-munshi-border-subtle shadow-xs',
      subtle:
        'bg-munshi-accent-soft text-munshi-accent-strong hover:bg-munshi-accent-soft/80',
      ghost:
        'bg-transparent text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground',
      destructive:
        'bg-munshi-danger text-white hover:opacity-90 shadow-xs',
    }[variant];

    return (
      <button
        ref={ref}
        type="button"
        title={label}
        aria-label={label}
        disabled={disabled}
        className={twMerge(clsx(baseStyles, sizeStyles, variantStyles, className))}
        {...props}
      >
        {children}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';
