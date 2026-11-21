'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { languages } from '@/config/languages';
import { t } from '@/lib/i18n';
import { Globe, Sun, Moon } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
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
    <div className={`flex items-center gap-2 z-30 ${className}`}>
      {/* UI / System Language Dropdown */}
      <SelectDropdown
        value={prefs.uiLang}
        onChange={(code) => setPrefs({ uiLang: code as any })}
        options={languages.map((l) => ({
          value: l.code,
          label: l.nativeLabel,
          secondaryLabel: l.label.split(' ')[0],
        }))}
        icon={<Globe className="h-3.5 w-3.5 text-munshi-accent" />}
        title={t('settings.interface_language', prefs.uiLang)}
        headerTitle={t('settings.interface_language', prefs.uiLang)}
        menuAlign="right"
        menuClassName="w-56"
        buttonClassName="flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface/90 backdrop-blur-sm px-2.5 py-1.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs"
      />

      {/* Dark / Light Theme Toggle */}
      <IconButton
        label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode (Ctrl+Shift+D)`}
        size="sm"
        variant="ghost"
        onClick={toggleTheme}
        className="text-munshi-muted hover:text-munshi-foreground"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </IconButton>
    </div>
  );
};
