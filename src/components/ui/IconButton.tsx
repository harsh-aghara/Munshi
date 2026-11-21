import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'subtle' | 'destructive';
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
      'inline-flex items-center justify-center font-medium transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B4F35]/40 disabled:opacity-40 disabled:pointer-events-none active:scale-95 cursor-pointer';

    const sizeStyles = {
      xs: 'w-6 h-6 rounded-md text-xs',
      sm: 'w-8 h-8 rounded-lg text-sm',
      md: 'w-9 h-9 rounded-xl text-base',
      lg: 'w-11 h-11 rounded-xl text-lg',
    }[size];

    const variantStyles = {
      primary:
        'bg-[#25231F] text-[#FFFFFF] hover:bg-[#3D3A34] shadow-xs active:bg-[#141413]',
      secondary:
        'bg-[#FFFFFF] text-[#25231F] border border-[#E7E3DC] hover:bg-[#F7F6F2] hover:border-[#D5D0C7] shadow-xs',
      subtle:
        'bg-[#F3E8E0] text-[#8B4F35] hover:bg-[#EBDDD4]',
      ghost:
        'bg-transparent text-[#77736D] hover:bg-[#F0EFEA] hover:text-[#25231F]',
      destructive:
        'bg-[#B84B43] text-[#FFFFFF] hover:bg-[#9E3E37] shadow-xs',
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
