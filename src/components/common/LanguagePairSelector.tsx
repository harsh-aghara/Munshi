'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { languages } from '@/config/languages';
import { t } from '@/lib/i18n';
import { ArrowLeftRight, Mic, FileText } from 'lucide-react';
import { SelectDropdown, SelectDropdownOption } from '@/components/ui/SelectDropdown';
import type { Lang } from '@/contracts';

interface LanguagePairSelectorProps {
  compact?: boolean;
  className?: string;
}

export const LanguagePairSelector: React.FC<LanguagePairSelectorProps> = ({
  compact = false,
  className = '',
}) => {
  const { prefs, setPrefs, caseState, setCaseState, draft, setShowLangChangeDialog } =
    useMunshiStore();

  const inputLangCode = prefs.dictationLang === 'auto' ? 'hi-IN' : prefs.dictationLang;
  const outputLangCode =
    draft?.lang ||
    (prefs.letterLang === 'same' ? 'en-IN' : prefs.letterLang);

  const handleInputLangChange = (code: string) => {
    setPrefs({ dictationLang: code });
    if (caseState) {
      setCaseState({ ...caseState, inputLang: code as Lang });
    }
  };

  const handleOutputLangChange = (code: string) => {
    if (draft && draft.lang !== code) {
      setShowLangChangeDialog({ targetLang: code as Lang });
    } else {
      setPrefs({ letterLang: code as Lang });
    }
  };

  const handleSwap = () => {
    const prevInput = inputLangCode;
    const prevOutput = outputLangCode;
    handleInputLangChange(prevOutput);
    handleOutputLangChange(prevInput);
  };

  const inputLangOptions: SelectDropdownOption[] = [
    {
      value: 'auto',
      label: t('setup.auto_detect', prefs.uiLang),
      secondaryLabel: 'Multilingual',
    },
    ...languages.map((l) => ({
      value: l.code,
      label: l.nativeLabel,
      secondaryLabel: l.label.split(' ')[0],
    })),
  ];

  const outputLangOptions: SelectDropdownOption[] = languages.map((l) => ({
    value: l.code,
    label: l.nativeLabel,
    secondaryLabel: l.label.split(' ')[0],
  }));

  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs shadow-xs ${className}`}
      >
        <SelectDropdown
          value={prefs.dictationLang}
          options={inputLangOptions}
          onChange={handleInputLangChange}
          icon={<Mic className="h-3 w-3 text-munshi-accent shrink-0" />}
          title={t('setup.dictation_lang', prefs.uiLang)}
          headerTitle={t('setup.dictation_lang', prefs.uiLang)}
          buttonClassName="flex items-center gap-1.5 rounded-lg border border-transparent hover:border-munshi-border bg-transparent hover:bg-munshi-surface-subtle px-1.5 py-0.5 text-xs font-medium text-munshi-foreground transition-all cursor-pointer"
          menuClassName="w-56"
          menuPlacement="bottom"
        />

        <button
          type="button"
          onClick={handleSwap}
          title="Swap languages"
          aria-label="Swap languages"
          className="p-1 rounded text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
        >
          <ArrowLeftRight className="h-3 w-3" />
        </button>

        <SelectDropdown
          value={outputLangCode}
          options={outputLangOptions}
          onChange={handleOutputLangChange}
          icon={<FileText className="h-3 w-3 text-munshi-accent shrink-0" />}
          title={t('setup.document_lang', prefs.uiLang)}
          headerTitle={t('setup.document_lang', prefs.uiLang)}
          buttonClassName="flex items-center gap-1.5 rounded-lg border border-transparent hover:border-munshi-border bg-transparent hover:bg-munshi-surface-subtle px-1.5 py-0.5 text-xs font-medium text-munshi-foreground transition-all cursor-pointer"
          menuClassName="w-56"
          menuPlacement="bottom"
          menuAlign="right"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative z-30 flex flex-col sm:flex-row items-center justify-between gap-2.5 p-2 sm:p-2.5 rounded-2xl border border-munshi-border bg-munshi-surface/90 backdrop-blur-sm shadow-xs ${className}`}
    >
      {/* Input Language Selector */}
      <div className="flex-1 w-full">
        <SelectDropdown
          value={prefs.dictationLang}
          options={inputLangOptions}
          onChange={handleInputLangChange}
          icon={<Mic className="h-4 w-4 text-munshi-accent shrink-0 mr-1" />}
          title={t('setup.dictation_lang', prefs.uiLang)}
          headerTitle={t('setup.dictation_lang', prefs.uiLang)}
          buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface-subtle/80 hover:bg-munshi-surface hover:border-munshi-accent/40 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-munshi-foreground focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs"
          menuClassName="w-full sm:w-64"
          menuPlacement="bottom"
        />
      </div>

      {/* Arrow / Swap button */}
      <div className="flex items-center justify-center shrink-0">
        <button
          type="button"
          onClick={handleSwap}
          title="Swap languages"
          aria-label="Swap languages"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-munshi-border bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-accent hover:border-munshi-accent/40 transition-colors cursor-pointer active:scale-95"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
      </div>

      {/* Output Language Selector */}
      <div className="flex-1 w-full">
        <SelectDropdown
          value={outputLangCode}
          options={outputLangOptions}
          onChange={handleOutputLangChange}
          icon={<FileText className="h-4 w-4 text-munshi-accent shrink-0 mr-1" />}
          title={t('setup.document_lang', prefs.uiLang)}
          headerTitle={t('setup.document_lang', prefs.uiLang)}
          buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface-subtle/80 hover:bg-munshi-surface hover:border-munshi-accent/40 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-munshi-foreground focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs"
          menuClassName="w-full sm:w-64"
          menuPlacement="bottom"
          menuAlign="right"
        />
      </div>
    </div>
  );
};
