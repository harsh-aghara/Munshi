'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  UserCheck,
  UserX,
  PenTool,
  Globe,
  Languages,
  Columns2,
  Layers,
} from 'lucide-react';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import { languages, type LanguageDef } from '@/config/languages';
import type { ToneDef } from '@/config/tones';
import { t } from '@/lib/i18n';

interface EditorUtilityStripProps {
  uiLang: string;
  draftLang: string;
  draftVersion: number;
  selectedToneId: string;
  availableTones: ToneDef[];
  senderMode: 'profile' | 'custom' | null;
  profileFullName: string;
  showVerifyButton: boolean;
  inputLangDef: LanguageDef | null | undefined;
  hasPreviousDraft: boolean;
  evidenceDrawerOpen: boolean;
  verifyDrawerOpen: boolean;
  sidePanelWidth: number;
  editorViewMode: 'single' | 'side-by-side';
  evidenceCount: number;
  onUseProfile: () => void;
  onSwitchToCustom: () => void;
  onSelectTone: (toneId: string) => void;
  onSelectLanguage: (targetLang: string) => void;
  onOpenVerify: () => void;
  onCompare: () => void;
  onToggleEvidence: () => void;
}

export const EditorUtilityStrip: React.FC<EditorUtilityStripProps> = ({
  uiLang,
  draftLang,
  draftVersion,
  selectedToneId,
  availableTones,
  senderMode,
  profileFullName,
  showVerifyButton,
  inputLangDef,
  hasPreviousDraft,
  evidenceDrawerOpen,
  verifyDrawerOpen,
  sidePanelWidth,
  editorViewMode,
  evidenceCount,
  onUseProfile,
  onSwitchToCustom,
  onSelectTone,
  onSelectLanguage,
  onOpenVerify,
  onCompare,
  onToggleEvidence,
}) => {
  const [utilityFade, setUtilityFade] = useState({ left: false, right: false });
  const utilityStripRef = useRef<HTMLDivElement>(null);

  const updateUtilityFade = () => {
    const el = utilityStripRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setUtilityFade((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  };

  useEffect(() => {
    const el = utilityStripRef.current;
    if (!el) return;
    updateUtilityFade();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateUtilityFade)
        : null;
    ro?.observe(el);
    window.addEventListener('resize', updateUtilityFade);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateUtilityFade);
    };
  }, [
    draftVersion,
    draftLang,
    evidenceDrawerOpen,
    verifyDrawerOpen,
    sidePanelWidth,
    editorViewMode,
  ]);

  return (
    <div className="relative w-full max-w-[820px] mb-3 no-print select-none z-10">
      {utilityFade.left && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-munshi-bg/85 to-transparent z-10"
        />
      )}
      <div
        ref={utilityStripRef}
        onScroll={updateUtilityFade}
        className="w-full px-0.5 flex flex-nowrap items-center justify-between gap-2 text-xs overflow-x-auto no-scrollbar"
      >
        <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onUseProfile}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap ${
              senderMode === 'profile'
                ? 'bg-munshi-accent text-white border-munshi-accent font-semibold shadow-2xs'
                : 'bg-munshi-surface border-munshi-border text-munshi-foreground hover:bg-munshi-surface-subtle'
            }`}
            title="Fill sender details from your stored profile"
          >
            <UserCheck className="h-3.5 w-3.5 shrink-0" />
            <span>
              {profileFullName
                ? `Use Profile (${profileFullName.split(' ')[0]})`
                : 'Set Up Profile'}
            </span>
          </button>
          <button
            type="button"
            onClick={onSwitchToCustom}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap ${
              senderMode === 'custom'
                ? 'bg-munshi-foreground text-munshi-surface border-munshi-foreground font-semibold shadow-2xs'
                : 'bg-munshi-surface border-munshi-border text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle'
            }`}
            title="Write on behalf of someone else (e.g. client, friend, family)"
          >
            <UserX className="h-3.5 w-3.5 shrink-0" />
            <span>On behalf of someone else</span>
          </button>
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
          <SelectDropdown
            value={selectedToneId}
            options={availableTones.map((tDef) => ({
              value: tDef.id,
              label: t(`tone.${tDef.id}`, uiLang) || tDef.id,
            }))}
            onChange={onSelectTone}
            icon={<PenTool className="h-3 w-3 text-munshi-accent" />}
            title="Writing Tone"
            headerTitle="Writing Tone"
            menuClassName="w-48"
            buttonClassName="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs capitalize whitespace-nowrap"
          />

          <SelectDropdown
            value={draftLang}
            options={languages.map((langDef) => ({
              value: langDef.code,
              label: langDef.nativeLabel,
              secondaryLabel: langDef.label,
            }))}
            onChange={onSelectLanguage}
            icon={<Globe className="h-3 w-3 text-munshi-accent" />}
            title="Document Language"
            headerTitle="Translate Document"
            menuAlign="right"
            menuClassName="w-56"
            buttonClassName="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
          />

          {showVerifyButton && (
            <button
              type="button"
              onClick={onOpenVerify}
              className="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
              title={`Verify translation against spoken ${inputLangDef?.nativeLabel || 'input language'} (Ctrl+Shift+V)`}
            >
              <Languages className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
              <span>Verify in {inputLangDef?.nativeLabel || inputLangDef?.label || 'Input'}</span>
            </button>
          )}

          {hasPreviousDraft && (
            <button
              type="button"
              onClick={onCompare}
              className="flex items-center gap-1.5 rounded-lg border border-munshi-border bg-munshi-surface px-2.5 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
              title="Compare with previous version (Ctrl+Shift+S)"
            >
              <Columns2 className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
              <span>Compare</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleEvidence}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer shadow-2xs whitespace-nowrap ${
              evidenceDrawerOpen
                ? 'border-munshi-accent bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                : 'border-munshi-border bg-munshi-surface text-munshi-foreground hover:bg-munshi-surface-subtle'
            }`}
            title="Inspect attached bills, OCR facts, and audio transcript (Ctrl+Shift+E)"
          >
            <Layers className="w-3.5 h-3.5 text-munshi-accent shrink-0" />
            <span>{evidenceCount > 0 ? `Evidence (${evidenceCount})` : 'Evidence'}</span>
          </button>
        </div>
      </div>
      {utilityFade.right && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-munshi-bg/85 to-transparent z-10"
        />
      )}
    </div>
  );
};
