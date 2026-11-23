'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { languages } from '@/config/languages';
import { t } from '@/lib/i18n';
import { Globe, Sun, Moon } from 'lucide-react';
import { SelectDropdown } from '@/components/ui/SelectDropdown';

interface HeaderControlsProps {
  className?: string;
}

export const HeaderControls: React.FC<HeaderControlsProps> = ({ className = '' }) => {
  const { prefs, setPrefs, theme, setTheme } = useMunshiStore();

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className={`flex items-center gap-2 z-30 select-none ${className}`}>
      {/* UI / System Language Dropdown (Portal rendered with right collision flipping) */}
      <SelectDropdown
        value={prefs.uiLang}
        onChange={(code) => setPrefs({ uiLang: code as any })}
        options={languages.map((l) => ({
          value: l.code,
          label: l.nativeLabel,
          secondaryLabel: l.label.split(' ')[0],
        }))}
        icon={<Globe className="h-3.5 w-3.5 text-munshi-accent shrink-0" />}
        title={t('settings.interface_language', prefs.uiLang)}
        headerTitle={t('settings.interface_language', prefs.uiLang)}
        menuAlign="right"
        menuClassName="w-56"
        buttonClassName="flex h-8 items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs"
      />

      {/* Dark / Light Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode (Ctrl+Shift+D)`}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-munshi-border bg-munshi-surface text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs"
      >
        {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
};
