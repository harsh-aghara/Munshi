'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getLanguageByCode } from '@/config/languages';
import { getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import {
  Languages,
  PenLine,
  Repeat,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import {
  isAbortError,
  runDraftStreamWithActivity,
  runTranslateStreamWithActivity,
} from '@/lib/draft-stream-activity';
import { getActiveSenderContext } from '@/lib/profiles';

export const LanguageChangeDialog: React.FC = () => {
  const {
    showLangChangeDialog,
    setShowLangChangeDialog,
    draft,
    setDraft,
    caseState,
    userProfile,
    otherProfiles,
    activeProfileId,
    prefs,
    setPrefs,
    setEditorActivity,
    notifySuccess,
    setError,
  } = useMunshiStore();

  if (!showLangChangeDialog || !draft) return null;

  const { targetLang } = showLangChangeDialog;
  const targetLangDef = getLanguageByCode(targetLang);
  const targetLangLabel = targetLangDef ? targetLangDef.label : targetLang;
  const targetLangNative = targetLangDef ? targetLangDef.nativeLabel : targetLang;

  const docTypeDef = getDocTypeById(draft.docType);
  const isCreative = docTypeDef?.grounding === 'creative';

  // Option 1: Translate this draft (POST /api/translate with live block streaming)
  const handleTranslate = async () => {
    setShowLangChangeDialog(null);
    const controller = new AbortController();
    const snapshot = draft;

    try {
      setError(null);
      const { draft: translated, aborted } = await runTranslateStreamWithActivity({
        currentDraft: snapshot,
        targetLang,
        initialText: `Translating to ${targetLangNative}...`,
        controller,
        setDraft,
        setEditorActivity,
      });

      if (aborted || !translated) {
        setEditorActivity(null);
        return;
      }

      setDraft(translated, true);
      setPrefs({ letterLang: targetLang });
      notifySuccess(`Translated to ${targetLangNative} · v${translated.version}`);
    } catch (err: unknown) {
      setEditorActivity(null);
      if (!isAbortError(err)) {
        setError(err as any, handleTranslate);
      }
    }
  };

  // Option 2: Rewrite in this language (POST /api/draft with mode: 'rewrite' & live streaming)
  const handleRewrite = async () => {
    if (!caseState) return;
    setShowLangChangeDialog(null);
    const controller = new AbortController();
    const snapshot = draft;

    try {
      setError(null);
      const { draft: newDraft, aborted } = await runDraftStreamWithActivity({
        payload: {
          case: caseState,
          letterLang: targetLang,
          tone: prefs.tone || { id: 'formal' },
          params: caseState.params,
          today: new Date().toISOString().split('T')[0],
          mode: 'rewrite',
          currentDraft: snapshot,
          senderProfile: getActiveSenderContext(userProfile, otherProfiles, activeProfileId)
            .senderProfile,
        },
        snapshotDraft: snapshot,
        initialOrbState: 'solving',
        initialText: `Rewriting in ${targetLangNative}...`,
        controller,
        setDraft,
        setEditorActivity,
      });

      if (aborted || !newDraft) {
        setEditorActivity(null);
        return;
      }

      setDraft(newDraft, true);
      setPrefs({ letterLang: targetLang });
      notifySuccess(`Rewritten in ${targetLangNative} · v${newDraft.version}`);
    } catch (err: unknown) {
      setEditorActivity(null);
      if (!isAbortError(err)) {
        setError(err as any, handleRewrite);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 modal-backdrop animate-in fade-in duration-150 select-none">
      <div className="w-full max-w-md rounded-2xl bg-munshi-surface p-6 shadow-modal border border-munshi-border animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-munshi-border">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-munshi-accent-soft text-munshi-accent-strong">
              <Languages className="h-5 w-5" />
            </span>
            <h3 className="text-base font-semibold text-munshi-foreground">
              {t('lang_change.title', prefs.uiLang)}
            </h3>
          </div>
          <IconButton
            label="Close"
            size="sm"
            variant="ghost"
            onClick={() => setShowLangChangeDialog(null)}
          >
            <X className="h-4 w-4" />
          </IconButton>
        </div>

        <p className="mt-3 text-xs text-munshi-muted leading-relaxed">
          {t('lang_change.prompt', prefs.uiLang, { lang: targetLangLabel })}
        </p>

        <div className="mt-5 space-y-3">
          {/* Button A: Translate Draft */}
          <button
            type="button"
            onClick={handleTranslate}
            className="flex w-full items-start gap-3 rounded-xl border border-munshi-border bg-munshi-surface p-3.5 text-left shadow-2xs hover:border-munshi-accent hover:bg-munshi-surface-subtle active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-munshi-surface-subtle text-munshi-foreground mt-0.5">
              <Repeat className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs font-semibold text-munshi-foreground">
                {t('lang_change.translate', prefs.uiLang)}
              </div>
              <div className="text-[11px] text-munshi-muted mt-0.5">
                {t('lang_change.translate_desc', prefs.uiLang)}
              </div>
            </div>
          </button>

          {/* Button B: Rewrite in this Language */}
          <button
            type="button"
            onClick={handleRewrite}
            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left shadow-2xs active:scale-[0.99] transition-all cursor-pointer ${
              isCreative
                ? 'border-munshi-accent bg-munshi-accent-soft ring-1 ring-munshi-accent'
                : 'border-munshi-border bg-munshi-surface hover:border-munshi-accent hover:bg-munshi-surface-subtle'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-munshi-accent-soft text-munshi-accent-strong mt-0.5">
              <PenLine className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-munshi-foreground">
                <span>{t('lang_change.rewrite', prefs.uiLang)}</span>
                {isCreative && (
                  <span className="rounded bg-munshi-accent-soft px-1.5 py-0.5 text-[9px] font-semibold text-munshi-accent-strong">
                    Recommended for creative
                  </span>
                )}
              </div>
              <div className="text-[11px] text-munshi-muted mt-0.5">
                {t('lang_change.rewrite_desc', prefs.uiLang)}
              </div>
            </div>
          </button>
        </div>

        <div className="mt-5 flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowLangChangeDialog(null)}
          >
            {t('app.cancel', prefs.uiLang)}
          </Button>
        </div>
      </div>
    </div>
  );
};
