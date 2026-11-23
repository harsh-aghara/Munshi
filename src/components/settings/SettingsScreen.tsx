'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { languages, getDictationLanguages, getDocumentLanguages } from '@/config/languages';
import { TONES } from '@/config/tones';
import { clearAllSavedDocuments } from '@/lib/documents-storage';
import { t } from '@/lib/i18n';
import {
  Languages,
  Mic,
  FileText,
  PenTool,
  Key,
  Check,
  Sparkles,
  Keyboard,
  Split,
  Sun,
  Moon,
  User,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import { HeaderControls } from '@/components/common/HeaderControls';

export const SettingsScreen: React.FC = () => {
  const {
    prefs,
    setPrefs,
    accessCode,
    setAccessCode,
    theme,
    setTheme,
    editorViewMode,
    setEditorViewMode,
    setShowShortcutsModal,
    userProfile,
    setShowProfileModal,
    resetNewCase,
  } = useMunshiStore();

  const [codeInputValue, setCodeInputValue] = useState(accessCode || '');
  const [codeSaved, setCodeSaved] = useState(false);
  const [dataCleared, setDataCleared] = useState(false);

  const handleSaveAccessCode = (e: React.FormEvent) => {
    e.preventDefault();
    setAccessCode(codeInputValue.trim());
    setCodeSaved(true);
    setTimeout(() => setCodeSaved(false), 2000);
  };

  const handleClearData = () => {
    const confirmed = window.confirm(t('settings.clear_confirm', prefs.uiLang));
    if (confirmed) {
      clearAllSavedDocuments();
      resetNewCase();
      setDataCleared(true);
      setTimeout(() => setDataCleared(false), 2500);
    }
  };

  const currentToneId = prefs.tone && 'id' in prefs.tone ? prefs.tone.id : 'formal';

  return (
    <div className="relative w-full min-h-full px-4 sm:px-8 py-6 sm:py-8 select-none">
      {/* Top Right Controls: Theme + Interface Language (Consistent with landing page) */}
      <HeaderControls className="absolute top-4 right-4 sm:top-6 sm:right-6" />

      {/* Seamless & Continuous Header: Settings Title at Top Left */}
      <div className="max-w-3xl mx-auto mb-6 sm:mb-8">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-munshi-foreground">
          {t('settings.title', prefs.uiLang)}
        </h1>
        <p className="text-xs sm:text-sm text-munshi-muted mt-0.5">
          {t('settings.subtitle', prefs.uiLang)}
        </p>
      </div>

      <div className="max-w-3xl mx-auto space-y-4 pb-12">
        {/* 1. Default Interface Language Setting (Replaces old interface language button grid) */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <Languages className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.default_interface_language', prefs.uiLang) || 'Default Interface Language'}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.default_interface_language_desc', prefs.uiLang) || 'Set the default primary language for the application interface and notifications.'}
              </p>
            </div>

            <div className="w-full sm:w-64 shrink-0">
              <SelectDropdown
                value={prefs.uiLang}
                onChange={(val) => setPrefs({ uiLang: val as any })}
                options={languages.map((lang) => ({
                  value: lang.code,
                  label: lang.nativeLabel,
                  secondaryLabel: lang.label.split(' ')[0],
                }))}
                title={t('settings.default_interface_language', prefs.uiLang) || 'Default Interface Language'}
                headerTitle={t('settings.default_interface_language', prefs.uiLang) || 'Default Interface Language'}
                menuAlign="right"
                buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* 2. Default Speech-to-Text Language */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <Mic className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.stt_language', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.stt_language_desc', prefs.uiLang)}
              </p>
            </div>

            <div className="w-full sm:w-64 shrink-0">
              <SelectDropdown
                value={prefs.dictationLang}
                onChange={(val) => setPrefs({ dictationLang: val as any })}
                options={[
                  {
                    value: 'auto',
                    label: t('setup.auto_detect', prefs.uiLang),
                    secondaryLabel: 'Multilingual',
                  },
                  ...getDictationLanguages().map((lang) => ({
                    value: lang.code,
                    label: lang.nativeLabel,
                    secondaryLabel: lang.label.split(' ')[0],
                  })),
                ]}
                title={t('settings.stt_language', prefs.uiLang)}
                headerTitle={t('settings.stt_language', prefs.uiLang)}
                menuAlign="right"
                buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* 3. Default Document Output Language */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <FileText className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.doc_language', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.doc_language_desc', prefs.uiLang)}
              </p>
            </div>

            <div className="w-full sm:w-64 shrink-0">
              <SelectDropdown
                value={prefs.letterLang}
                onChange={(val) => setPrefs({ letterLang: val as any })}
                options={[
                  {
                    value: 'same',
                    label: t('settings.same_as_input', prefs.uiLang),
                    secondaryLabel: 'Dynamic',
                  },
                  ...getDocumentLanguages().map((lang) => ({
                    value: lang.code,
                    label: lang.nativeLabel,
                    secondaryLabel: lang.label.split(' ')[0],
                  })),
                ]}
                title={t('settings.doc_language', prefs.uiLang)}
                headerTitle={t('settings.doc_language', prefs.uiLang)}
                menuAlign="right"
                buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* 4. Default Writing Tone */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <PenTool className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.tone', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.tone_desc', prefs.uiLang)}
              </p>
            </div>

            <div className="w-full sm:w-64 shrink-0">
              <SelectDropdown
                value={currentToneId}
                onChange={(val) => setPrefs({ tone: { id: val as any } })}
                options={TONES.map((tone) => ({
                  value: tone.id,
                  label: t(`tone.${tone.id}`, prefs.uiLang) || tone.id,
                  secondaryLabel: tone.guidance ? tone.guidance.split('.')[0] : undefined,
                }))}
                title={t('settings.tone', prefs.uiLang)}
                headerTitle={t('settings.tone', prefs.uiLang)}
                menuAlign="right"
                buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs capitalize"
              />
            </div>
          </div>
        </div>

        {/* 5. Default Editor Workspace View Mode (Stacked one below the other) */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <Split className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.view_mode', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.view_mode_desc', prefs.uiLang)}
              </p>
            </div>

            <div className="w-full sm:w-64 shrink-0">
              <SelectDropdown
                value={editorViewMode}
                onChange={(val) => setEditorViewMode(val as any)}
                options={[
                  {
                    value: 'single',
                    label: t('settings.view_single', prefs.uiLang),
                    secondaryLabel: 'Full Width',
                  },
                  {
                    value: 'side-by-side',
                    label: t('settings.view_split', prefs.uiLang),
                    secondaryLabel: 'Dual Pane',
                  },
                ]}
                title={t('settings.view_mode', prefs.uiLang)}
                headerTitle={t('settings.view_mode', prefs.uiLang)}
                menuAlign="right"
                buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* 6. Appearance & Theme (Stacked one below the other) */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <Sun className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.appearance', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.appearance_desc', prefs.uiLang)}
              </p>
            </div>

            <div className="w-full sm:w-64 shrink-0">
              <SelectDropdown
                value={theme}
                onChange={(val) => setTheme(val as any)}
                options={[
                  {
                    value: 'light',
                    label: t('settings.theme_light', prefs.uiLang),
                    secondaryLabel: 'Day',
                    icon: <Sun className="h-3.5 w-3.5 text-munshi-accent" />,
                  },
                  {
                    value: 'dark',
                    label: t('settings.theme_dark', prefs.uiLang),
                    secondaryLabel: 'Night',
                    icon: <Moon className="h-3.5 w-3.5 text-munshi-accent" />,
                  },
                ]}
                title={t('settings.appearance', prefs.uiLang)}
                headerTitle={t('settings.appearance', prefs.uiLang)}
                menuAlign="right"
                buttonClassName="flex w-full items-center justify-between gap-2 rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2.5 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle focus:border-munshi-accent focus:outline-none focus:ring-2 focus:ring-munshi-accent/15 transition-all cursor-pointer shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* 7. Keyboard Shortcuts Section */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <Keyboard className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.shortcuts_title', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.shortcuts_desc', prefs.uiLang)}
              </p>
            </div>
            <Button
              size="xs"
              variant="secondary"
              onClick={() => setShowShortcutsModal(true)}
              className="shrink-0"
            >
              {t('settings.shortcuts_button', prefs.uiLang)}
            </Button>
          </div>
        </div>

        {/* 8. Sender Profile Quick Config */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <User className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.profile_title', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {userProfile.fullName ? (
                  <span>
                    <strong className="text-munshi-foreground">{userProfile.fullName}</strong>
                    {userProfile.designation ? ` · ${userProfile.designation}` : ''}
                  </span>
                ) : (
                  t('settings.profile_desc', prefs.uiLang)
                )}
              </p>
            </div>
            <Button
              size="xs"
              variant="secondary"
              onClick={() => setShowProfileModal(true)}
              className="shrink-0"
            >
              {t('settings.profile_edit', prefs.uiLang)}
            </Button>
          </div>
        </div>

        {/* 9. Instance Access Code */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <Key className="h-4 w-4 text-munshi-accent" />
                <span>{t('settings.access_code', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.access_code_desc', prefs.uiLang)}
              </p>
            </div>

            <form onSubmit={handleSaveAccessCode} className="flex gap-2 w-full sm:w-64 shrink-0">
              <Input
                type="password"
                placeholder={t('settings.access_code_placeholder', prefs.uiLang)}
                value={codeInputValue}
                onChange={(e) => setCodeInputValue(e.target.value)}
                className="text-xs py-2"
              />
              <Button variant="primary" size="sm" type="submit" className="shrink-0">
                {codeSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : t('settings.access_code_save', prefs.uiLang)}
              </Button>
            </form>
          </div>
        </div>

        {/* 10. Data Management */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-munshi-foreground">
                <Trash2 className="h-4 w-4 text-munshi-danger" />
                <span>{t('settings.clear_data', prefs.uiLang)}</span>
              </div>
              <p className="text-xs text-munshi-muted max-w-md">
                {t('settings.clear_data_desc', prefs.uiLang)}
              </p>
            </div>
            <Button
              size="xs"
              variant="destructive"
              onClick={handleClearData}
              className="shrink-0"
            >
              {dataCleared ? <Check className="w-3.5 h-3.5" /> : t('settings.clear_data_btn', prefs.uiLang)}
            </Button>
          </div>
        </div>

        {/* 11. Clean Studio Attribution */}
        <div className="p-5 rounded-2xl border border-munshi-border bg-munshi-surface-subtle/70 text-xs text-munshi-muted space-y-2">
          <div className="flex items-center gap-1.5 font-semibold text-munshi-foreground">
            <Sparkles className="h-3.5 w-3.5 text-munshi-accent" />
            <span>{t('settings.about_title', prefs.uiLang)}</span>
          </div>
          <p>
            {t('settings.about_desc', prefs.uiLang)}
          </p>
        </div>
      </div>
    </div>
  );
};