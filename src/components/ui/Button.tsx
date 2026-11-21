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
      'inline-flex items-center justify-center font-medium transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B4F35]/40 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98] cursor-pointer';

    const sizeStyles = {
      xs: 'text-[11px] px-2 py-1 gap-1.5 rounded-md h-7',
      sm: 'text-xs px-2.5 py-1.5 gap-1.5 rounded-lg h-8',
      md: 'text-sm px-3.5 py-2 gap-2 rounded-xl h-9.5',
      lg: 'text-base px-5 py-2.5 gap-2.5 rounded-xl h-11',
    }[size];

    const variantStyles = {
      primary:
        'bg-[#25231F] text-[#FFFFFF] hover:bg-[#3D3A34] shadow-xs active:bg-[#141413]',
      secondary:
        'bg-[#FFFFFF] text-[#25231F] border border-[#E7E3DC] hover:bg-[#F7F6F2] hover:border-[#D5D0C7] shadow-xs',
      accent:
        'bg-[#B66B45] text-[#FFFFFF] hover:bg-[#8B4F35] shadow-xs active:bg-[#723E28]',
      subtle:
        'bg-[#F3E8E0] text-[#8B4F35] hover:bg-[#EBDDD4] active:bg-[#E2CFC3]',
      ghost:
        'bg-transparent text-[#25231F] hover:bg-[#F0EFEA] hover:text-[#141413]',
      destructive:
        'bg-[#B84B43] text-[#FFFFFF] hover:bg-[#9E3E37] shadow-xs',
    }[variant];

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={twMerge(clsx(baseStyles, sizeStyles, variantStyles, className))}
        {...props}
      >
        {isLoading ? (
          <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>
        )}
        {children && <span>{children}</span>}
        {!isLoading && icon && iconPosition === 'right' && (
          <span className="shrink-0">{icon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
