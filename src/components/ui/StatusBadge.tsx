import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface StatusBadgeProps {
  variant?: 'neutral' | 'accent' | 'success' | 'danger' | 'warning';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  icon,
  children,
  className,
}) => {
  const baseStyles = 'inline-flex items-center font-medium rounded-full select-none';

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  }[size];

  const variantStyles = {
    neutral: 'bg-[#F0EFEA] text-[#5E5D59] border border-[#E7E3DC]',
    accent: 'bg-[#F3E8E0] text-[#8B4F35] border border-[#E0D0C5]',
    success: 'bg-[#EDF5F0] text-[#397A59] border border-[#D2E7DA]',
    danger: 'bg-[#FDF0EE] text-[#B84B43] border border-[#F6D0CC]',
    warning: 'bg-[#FEF7EC] text-[#B46914] border border-[#FBE0B8]',
  }[variant];

  return (
    <span className={twMerge(clsx(baseStyles, sizeStyles, variantStyles, className))}>
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
