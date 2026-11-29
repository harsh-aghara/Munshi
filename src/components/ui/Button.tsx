import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'destructive' | 'subtle';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      icon,
      iconPosition = 'left',
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-munshi-accent/40 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98] cursor-pointer whitespace-nowrap leading-none';

    const sizeStyles = {
      xs: 'text-[length:calc(11px+var(--munshi-font-offset,1px))] px-2.5 py-1.5 gap-1.5 rounded-md min-h-[1.875rem]',
      sm: 'text-xs px-3 py-2 gap-1.5 rounded-lg min-h-[2.25rem]',
      md: 'text-sm px-4 py-2.5 gap-2 rounded-xl min-h-[2.625rem]',
      lg: 'text-base px-5 py-3 gap-2.5 rounded-xl min-h-[3rem]',
    }[size];

    const variantStyles = {
      primary:
        'bg-munshi-foreground text-munshi-surface hover:opacity-90 shadow-xs active:scale-[0.98]',
      secondary:
        'bg-munshi-surface text-munshi-foreground border border-munshi-border hover:bg-munshi-surface-subtle hover:border-munshi-border-subtle shadow-xs',
      accent:
        'bg-munshi-accent text-white hover:bg-munshi-accent-strong shadow-xs active:scale-[0.98]',
      subtle:
        'bg-munshi-accent-soft text-munshi-accent-strong hover:bg-munshi-accent-soft/80 active:scale-[0.98]',
      ghost:
        'bg-transparent text-munshi-foreground hover:bg-munshi-surface-subtle',
      destructive:
        'bg-munshi-danger text-white hover:opacity-90 shadow-xs',
    }[variant];

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={twMerge(clsx(baseStyles, sizeStyles, variantStyles, className))}
        {...props}
      >
        {isLoading ? (
          <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent shrink-0" />
        ) : (
          icon && iconPosition === 'left' && <span className="shrink-0 flex items-center">{icon}</span>
        )}
        {children}
        {!isLoading && icon && iconPosition === 'right' && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
