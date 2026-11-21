'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { getLanguageByCode } from '@/config/languages';
import { getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import {
  Languages,
  Sparkles,
  Repeat,
  X,
  Loader2,
  FileCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';

export const LanguageChangeDialog: React.FC = () => {
  const {
    showLangChangeDialog,
    setShowLangChangeDialog,
    draft,
    setDraft,
    caseState,
    prefs,
    setPrefs,
    setLoading,
    setError,
  } = useMunshiStore();

  if (!showLangChangeDialog || !draft) return null;

  const { targetLang } = showLangChangeDialog;
  const targetLangDef = getLanguageByCode(targetLang);
  const targetLangLabel = targetLangDef ? targetLangDef.label : targetLang;

  const docTypeDef = getDocTypeById(draft.docType);
  const isCreative = docTypeDef?.grounding === 'creative';

  // Option 1: Translate this draft (POST /api/translate)
  const handleTranslate = async () => {
    setShowLangChangeDialog(null);
    try {
      setLoading(true, `Translating document to ${targetLangLabel}...`);
      setError(null);

      const translated = await MunshiApiClient.translateDraft(draft, targetLang);
      setDraft(translated, true);
      setPrefs({ letterLang: targetLang });
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  // Option 2: Rewrite in this language (POST /api/draft with mode: 'rewrite')
  const handleRewrite = async () => {
    if (!caseState) return;
    setShowLangChangeDialog(null);

    try {
      setLoading(true, `Rewriting document in ${targetLangLabel}...`);
      setError(null);

      const newDraft = await MunshiApiClient.streamDraft(
        {
          case: caseState,
          letterLang: targetLang,
          tone: prefs.tone || { id: 'formal' },
          params: caseState.params,
          today: new Date().toISOString().split('T')[0],
          mode: 'rewrite',
          currentDraft: draft,
        },
        () => {}
      );

      setDraft(newDraft, true);
      setPrefs({ letterLang: targetLang });
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#25231F]/40 backdrop-blur-xs p-4 modal-backdrop animate-in fade-in duration-150 select-none">
      <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] p-6 shadow-modal border border-[#E7E3DC] animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-[#E7E3DC]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3E8E0] text-[#8B4F35]">
              <Languages className="h-5 w-5" />
            </span>
            <h3 className="text-base font-semibold text-[#25231F]">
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

        <p className="mt-3 text-xs text-[#77736D] leading-relaxed">
          {t('lang_change.prompt', prefs.uiLang, { lang: targetLangLabel })}
        </p>

        <div className="mt-5 space-y-3">
          {/* Button A: Translate Draft */}
          <button
            type="button"
            onClick={handleTranslate}
            className="flex w-full items-start gap-3 rounded-xl border border-[#E7E3DC] bg-[#FFFFFF] p-3.5 text-left shadow-2xs hover:border-[#8B4F35] hover:bg-[#F7F6F2] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F0EFEA] text-[#25231F] mt-0.5">
              <Repeat className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs font-semibold text-[#25231F]">
                {t('lang_change.translate', prefs.uiLang)}
              </div>
              <div className="text-[11px] text-[#77736D] mt-0.5">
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
                ? 'border-[#B66B45] bg-[#F3E8E0]/40 ring-1 ring-[#B66B45]'
                : 'border-[#E7E3DC] bg-[#FFFFFF] hover:border-[#8B4F35] hover:bg-[#F7F6F2]'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3E8E0] text-[#8B4F35] mt-0.5">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#25231F]">
                <span>{t('lang_change.rewrite', prefs.uiLang)}</span>
                {isCreative && (
                  <span className="rounded bg-[#F3E8E0] px-1.5 py-0.5 text-[9px] font-semibold text-[#8B4F35]">
                    Recommended for creative
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#77736D] mt-0.5">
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
