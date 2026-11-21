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
    neutral: 'bg-munshi-surface-subtle text-munshi-muted border border-munshi-border',
    accent: 'bg-munshi-accent-soft text-munshi-accent-strong border border-munshi-accent/30',
    success: 'bg-emerald-50 dark:bg-emerald-950/40 text-munshi-success border border-emerald-200 dark:border-emerald-800/40',
    danger: 'bg-red-50 dark:bg-red-950/40 text-munshi-danger border border-red-200 dark:border-red-800/40',
    warning: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40',
  }[variant];

  return (
    <span className={twMerge(clsx(baseStyles, sizeStyles, variantStyles, className))}>
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
