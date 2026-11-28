'use client';

import React, { useState, useRef, useEffect } from 'react';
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
  const {
    prefs,
    setPrefs,
    caseState,
    setCaseState,
    draft,
    activeView,
    setShowLangChangeDialog,
  } = useMunshiStore();

  const [swapRotation, setSwapRotation] = useState(0);
  const [isSwapping, setIsSwapping] = useState(false);
  const swapTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (swapTimeoutRef.current) clearTimeout(swapTimeoutRef.current);
    };
  }, []);

  const outputLangCode =
    activeView === 'editor' && draft?.lang
      ? draft.lang
      : prefs.letterLang === 'same'
      ? 'en-IN'
      : prefs.letterLang;

  const handleInputLangChange = (code: string) => {
    setPrefs({ dictationLang: code });
    if (caseState) {
      setCaseState({ ...caseState, inputLang: code as Lang });
    }
  };

  const handleOutputLangChange = (code: string) => {
    // Only show translation consultation dialog when explicitly changing output language in the Editor
    if (activeView === 'editor' && draft && draft.lang !== code) {
      setShowLangChangeDialog({ targetLang: code as Lang });
    } else {
      setPrefs({ letterLang: code as Lang });
      if (draft && activeView === 'editor') {
        useMunshiStore.setState((state) => ({
          draft: state.draft ? { ...state.draft, lang: code as Lang } : null,
        }));
      }
    }
  };

  const handleSwap = () => {
    // 1. Dynamic visual feedback & rotation confirmation
    setSwapRotation((prev) => prev + 180);
    setIsSwapping(true);
    if (swapTimeoutRef.current) clearTimeout(swapTimeoutRef.current);
    swapTimeoutRef.current = setTimeout(() => {
      setIsSwapping(false);
    }, 260);

    const currentInput = prefs.dictationLang; // 'auto' or concrete Lang code
    const currentOutput = outputLangCode;     // Concrete Lang code (e.g. 'en-IN' or 'gu-IN')

    // 2. Next input language becomes the current output language
    const nextInput = currentOutput;

    // 3. Next output language:
    let nextOutput: string;
    if (currentInput === 'auto') {
      // Gracefully handle 'auto' in input: output must be a valid concrete language
      if (currentOutput.startsWith('en')) {
        // Output was English, so pair with user's regional/UI language
        const uiCode = prefs.uiLang && prefs.uiLang !== 'en' ? `${prefs.uiLang}-IN` : 'hi-IN';
        const isSupported = languages.some((l) => l.code === uiCode);
        nextOutput = isSupported ? uiCode : 'hi-IN';
      } else {
        // Output was an Indic language (e.g. 'gu-IN'), so pair with English
        nextOutput = 'en-IN';
      }
    } else if (currentInput === currentOutput) {
      // If both were identical, toggle opposite pair
      nextOutput = currentOutput.startsWith('en')
        ? prefs.uiLang && prefs.uiLang !== 'en'
          ? `${prefs.uiLang}-IN`
          : 'hi-IN'
        : 'en-IN';
    } else {
      // Both are concrete distinct languages: clean direct swap
      nextOutput = currentInput;
    }

    // 4. Apply swap directly to store without navigation or modal popups
    setPrefs({
      dictationLang: nextInput as any,
      letterLang: nextOutput as Lang,
    });

    if (caseState) {
      setCaseState({
        ...caseState,
        inputLang: nextInput as Lang,
      });
    }

    // If currently in Editor view, sync the draft's language tag in place without changing activeView
    if (activeView === 'editor' && draft) {
      useMunshiStore.setState((state) => ({
        draft: state.draft ? { ...state.draft, lang: nextOutput as Lang } : null,
      }));
    }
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
        <div className={isSwapping ? 'animate-swap-glide-left' : ''}>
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
        </div>

        <button
          type="button"
          onClick={handleSwap}
          title="Swap languages"
          aria-label="Swap languages"
          className={`p-1 rounded transition-all duration-200 cursor-pointer ${
            isSwapping
              ? 'text-munshi-accent bg-munshi-accent-soft scale-110'
              : 'text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle active:scale-90'
          }`}
        >
          <ArrowLeftRight
            style={{
              transform: `rotate(${swapRotation}deg)`,
              transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="h-3 w-3 shrink-0"
          />
        </button>

        <div className={isSwapping ? 'animate-swap-glide-right' : ''}>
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
      </div>
    );
  }

  return (
    <div
      className={`relative z-30 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2.5 p-1.5 sm:p-2.5 rounded-2xl border border-munshi-border bg-munshi-surface/90 backdrop-blur-sm shadow-xs ${className}`}
    >
      {/* Input Language Selector (Anchored to the left) */}
      <div
        className={`min-w-0 flex items-center justify-start ${
          isSwapping ? 'animate-swap-glide-left' : ''
        }`}
      >
        <SelectDropdown
          value={prefs.dictationLang}
          options={inputLangOptions}
          onChange={handleInputLangChange}
          icon={<Mic className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-munshi-accent shrink-0 sm:mr-1" />}
          title={t('setup.dictation_lang', prefs.uiLang)}
          headerTitle={t('setup.dictation_lang', prefs.uiLang)}
          buttonClassName="flex w-full sm:w-auto items-center justify-between sm:justify-start gap-1.5 sm:gap-2 rounded-xl border border-munshi-border bg-munshi-surface-subtle/80 hover:bg-munshi-surface hover:border-munshi-accent/40 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-munshi-foreground focus:border-munshi-accent focus:outline-none focus:ring-1 focus:ring-munshi-accent/30 transition-all cursor-pointer shadow-2xs min-w-0 truncate"
          menuClassName="w-56 sm:w-64"
          menuPlacement="bottom"
          menuAlign="left"
        />
      </div>

      {/* Arrow / Swap button (Centered in the container with rotation confirmation) */}
      <div className="flex items-center justify-center shrink-0">
        <button
          type="button"
          onClick={handleSwap}
          title="Swap languages"
          aria-label="Swap languages"
          className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer ${
            isSwapping
              ? 'border-munshi-accent bg-munshi-accent-soft text-munshi-accent-strong ring-2 ring-munshi-accent/25 scale-105 shadow-xs'
              : 'border-munshi-border bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-accent hover:border-munshi-accent/40 active:scale-90'
          }`}
        >
          <ArrowLeftRight
            style={{
              transform: `rotate(${swapRotation}deg)`,
              transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
          />
        </button>
      </div>

      {/* Output Language Selector (Sent to the right for perfect symmetry) */}
      <div
        className={`min-w-0 flex items-center justify-end ${
          isSwapping ? 'animate-swap-glide-right' : ''
        }`}
      >
        <SelectDropdown
          value={outputLangCode}
          options={outputLangOptions}
          onChange={handleOutputLangChange}
          icon={<FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-munshi-accent shrink-0 sm:mr-1" />}
          title={t('setup.document_lang', prefs.uiLang)}
          headerTitle={t('setup.document_lang', prefs.uiLang)}
          buttonClassName="flex w-full sm:w-auto items-center justify-between sm:justify-start gap-1.5 sm:gap-2 rounded-xl border border-munshi-border bg-munshi-surface-subtle/80 hover:bg-munshi-surface hover:border-munshi-accent/40 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-munshi-foreground focus:border-munshi-accent focus:outline-none focus:ring-1 focus:ring-munshi-accent/30 transition-all cursor-pointer shadow-2xs min-w-0 truncate"
          menuClassName="w-56 sm:w-64"
          menuPlacement="bottom"
          menuAlign="right"
        />
      </div>
    </div>
  );
};
