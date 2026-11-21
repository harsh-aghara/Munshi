'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectDropdownOption {
  value: string;
  label: string;
  secondaryLabel?: string;
  icon?: React.ReactNode;
}

export interface SelectDropdownProps {
  value: string;
  options: SelectDropdownOption[];
  onChange: (value: string) => void;
  title?: string;
  headerTitle?: string;
  placeholder?: string;
  icon?: React.ReactNode;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  menuAlign?: 'left' | 'right';
  menuPlacement?: 'bottom' | 'top';
  disabled?: boolean;
}

export const SelectDropdown: React.FC<SelectDropdownProps> = ({
  value,
  options,
  onChange,
  title,
  headerTitle,
  placeholder = 'Select option...',
  icon,
  className = '',
  buttonClassName = '',
  menuClassName = '',
  menuAlign = 'left',
  menuPlacement = 'bottom',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

  const defaultButtonStyles =
    'flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface px-3 py-2 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs';

  return (
    <div ref={containerRef} className={`relative ${isOpen ? 'z-50' : 'z-10'} ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`${buttonClassName || defaultButtonStyles} ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 text-left">
          {icon && <span className="shrink-0">{icon}</span>}
          {activeOption?.icon && <span className="shrink-0">{activeOption.icon}</span>}
          <span className="truncate font-medium text-munshi-foreground">
            {activeOption ? activeOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-munshi-muted transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-munshi-accent' : 'opacity-70'
          }`}
        />
      </button>

      {/* Popover Dropdown Menu */}
      {isOpen && (
        <>
          {/* Transparent Backdrop to capture clicks outside */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* Menu Box */}
          <div
            role="listbox"
            className={`absolute z-50 rounded-2xl border border-munshi-border bg-munshi-surface p-1.5 shadow-modal animate-in fade-in zoom-in-95 duration-100 max-h-64 overflow-y-auto scrollbar-thin ${
              menuPlacement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
            } ${menuAlign === 'right' ? 'right-0' : 'left-0'} ${
              menuClassName || 'w-full min-w-[220px]'
            }`}
          >
            {headerTitle && (
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-munshi-muted border-b border-munshi-border mb-1">
                {headerTitle}
              </div>
            )}

            <div className="space-y-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                        : 'text-munshi-foreground hover:bg-munshi-surface-subtle font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                      <span className="truncate">{opt.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      {opt.secondaryLabel && (
                        <span className="text-[11px] text-munshi-muted font-normal">
                          {opt.secondaryLabel}
                        </span>
                      )}
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-munshi-accent shrink-0 ml-1" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
