'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { languages, getLanguageByCode } from '@/config/languages';
import { ArrowRight, ArrowLeftRight, Mic, FileText } from 'lucide-react';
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

  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-xl border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs shadow-xs ${className}`}
      >
        <div className="flex items-center gap-1 text-munshi-muted">
          <Mic className="h-3 w-3 text-munshi-accent" />
          <select
            value={prefs.dictationLang}
            onChange={(e) => handleInputLangChange(e.target.value)}
            className="bg-transparent font-medium text-munshi-foreground focus:outline-none cursor-pointer pr-1 text-xs"
            title="I speak or write in"
          >
            <option value="auto">Auto-detect (स्वतः पहचान)</option>
            {languages.map((l) => (
              <option key={`in-${l.code}`} value={l.code}>
                {l.nativeLabel} ({l.label.split(' ')[0]})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          title="Swap languages"
          className="p-1 rounded text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
        >
          <ArrowLeftRight className="h-3 w-3" />
        </button>

        <div className="flex items-center gap-1 text-munshi-muted">
          <FileText className="h-3 w-3 text-munshi-accent" />
          <select
            value={outputLangCode}
            onChange={(e) => handleOutputLangChange(e.target.value)}
            className="bg-transparent font-medium text-munshi-foreground focus:outline-none cursor-pointer pr-1 text-xs"
            title="Document written in"
          >
            {languages.map((l) => (
              <option key={`out-${l.code}`} value={l.code}>
                {l.nativeLabel} ({l.label.split(' ')[0]})
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl border border-munshi-border bg-munshi-surface/90 backdrop-blur-sm shadow-xs ${className}`}
    >
      {/* Input Language Block */}
      <div className="flex items-center gap-2.5 w-full sm:w-auto">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-munshi-accent-soft text-munshi-accent-strong">
          <Mic className="h-4 w-4" />
        </div>
        <div className="text-left flex-1 sm:flex-initial">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-munshi-muted">
            I speak or write in (मेरी भाषा)
          </label>
          <select
            value={prefs.dictationLang}
            onChange={(e) => handleInputLangChange(e.target.value)}
            className="w-full sm:w-auto bg-transparent text-sm font-semibold text-munshi-foreground focus:outline-none cursor-pointer pr-2"
          >
            <option value="auto">Auto-detect (स्वतः पहचान)</option>
            {languages.map((l) => (
              <option key={`in-${l.code}`} value={l.code}>
                {l.nativeLabel} — {l.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Arrow / Swap button */}
      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={handleSwap}
          title="Swap input and output languages"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-munshi-border bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-accent hover:border-munshi-accent/40 transition-colors cursor-pointer active:scale-95"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Output Language Block */}
      <div className="flex items-center gap-2.5 w-full sm:w-auto">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-munshi-accent-soft text-munshi-accent-strong">
          <FileText className="h-4 w-4" />
        </div>
        <div className="text-left flex-1 sm:flex-initial">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-munshi-muted">
            Document written in (दस्तावेज़ की भाषा)
          </label>
          <select
            value={outputLangCode}
            onChange={(e) => handleOutputLangChange(e.target.value)}
            className="w-full sm:w-auto bg-transparent text-sm font-semibold text-munshi-foreground focus:outline-none cursor-pointer pr-2"
          >
            {languages.map((l) => (
              <option key={`out-${l.code}`} value={l.code}>
                {l.nativeLabel} — {l.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
