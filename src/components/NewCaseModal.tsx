'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { t } from '@/lib/i18n';
import { RotateCcw, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const NewCaseModal: React.FC = () => {
  const { showNewCaseModal, setShowNewCaseModal, resetNewCase, prefs } = useMunshiStore();

  if (!showNewCaseModal) return null;

  const handleConfirm = () => {
    resetNewCase();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 modal-backdrop animate-in fade-in duration-150">
      <div className="w-full max-w-sm rounded-2xl bg-munshi-surface p-6 shadow-modal border border-munshi-border animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/40 text-munshi-danger border border-red-200 dark:border-red-900/40">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-munshi-foreground">
            {t('app.new_case', prefs.uiLang)}
          </h3>
        </div>

        <p className="text-xs text-munshi-muted leading-relaxed">
          {t('app.new_case_confirm', prefs.uiLang)}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowNewCaseModal(false)}
          >
            {t('app.cancel', prefs.uiLang)}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleConfirm}
          >
            {t('app.confirm', prefs.uiLang)}
          </Button>
        </div>
      </div>
    </div>
  );
};
