'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { t } from '@/lib/i18n';
import { Loader2, AlertCircle, RefreshCw, X } from 'lucide-react';

export const StatusNotificationBar: React.FC = () => {
  const { isLoading, loadingMessage, error, setError, prefs } = useMunshiStore();

  if (!isLoading && !error) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4 pointer-events-none select-none">
      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center gap-3 rounded-2xl bg-[#25231F] text-[#FFFFFF] px-4 py-3 shadow-modal border border-[#3D3A34] animate-in fade-in slide-in-from-bottom-2 pointer-events-auto">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#B66B45]" />
          <span className="text-xs font-medium truncate">
            {loadingMessage || t('app.loading', prefs.uiLang)}
          </span>
        </div>
      )}

      {/* Error state */}
      {error && !isLoading && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#B84B43] text-white px-4 py-3 shadow-modal animate-in fade-in slide-in-from-bottom-2 pointer-events-auto">
          <div className="flex items-center gap-2 truncate">
            <AlertCircle className="h-4 w-4 shrink-0 text-white/90" />
            <span className="text-xs font-medium truncate">
              {error.message || t(`error.${error.code}`, prefs.uiLang) || 'An error occurred'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {error.retryable && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  window.location.reload();
                }}
                className="flex items-center gap-1 rounded-lg bg-white/20 px-2 py-1 text-[11px] font-semibold text-white hover:bg-white/30 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{t('app.retry', prefs.uiLang)}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded-lg p-1 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
