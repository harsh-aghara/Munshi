'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { t } from '@/lib/i18n';
import { Loader2, AlertCircle, RefreshCw, X } from 'lucide-react';

export const StatusNotificationBar: React.FC = () => {
  const {
    isLoading,
    loadingMessage,
    error,
    setError,
    prefs,
    activeView,
    showSendModal,
    showNewCaseModal,
    showLangChangeDialog,
    showCustomTypeModal,
    showShortcutsModal,
    showProfileModal,
  } = useMunshiStore();

  // Suppress all global status bars when a modal is open so status never leaks or dims behind modals
  const isAnyModalOpen =
    showSendModal ||
    showNewCaseModal ||
    !!showLangChangeDialog ||
    showCustomTypeModal ||
    showShortcutsModal ||
    showProfileModal;

  if (isAnyModalOpen) return null;

  // In 'editor' and 'home', progress is handled directly inside the header / composer with zero layout shift
  const isInlineLoadingHandled = activeView === 'editor' || activeView === 'home';
  if (isInlineLoadingHandled && !error) return null;
  if (!isLoading && !error) return null;

  return (
    <>
      {/* 1. Loading State (for views without inline header indicator): Floating non-disruptive pill */}
      {isLoading && !isInlineLoadingHandled && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3.5 right-4 z-50 pointer-events-none select-none animate-in fade-in slide-in-from-top-2 duration-150"
        >
          <div className="flex items-center gap-2 bg-munshi-surface border border-munshi-accent/30 rounded-full px-3.5 py-1.5 text-xs text-munshi-foreground shadow-modal">
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-munshi-accent" />
            <span className="truncate font-medium max-w-xs">
              {loadingMessage || t('app.loading', prefs.uiLang)}
            </span>
          </div>
        </div>
      )}

      {/* 2. Error State: Anchored floating alert card with clean typography and recovery actions */}
      {error && (
        <aside
          role="alert"
          aria-live="assertive"
          className="fixed top-3.5 inset-x-3 sm:inset-x-auto sm:right-4 z-50 sm:w-full sm:max-w-md pointer-events-auto select-none animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start justify-between gap-3 bg-munshi-surface border border-munshi-danger/30 rounded-xl p-3.5 text-xs text-munshi-danger shadow-modal">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0 text-munshi-danger mt-0.5" />
              <div className="min-w-0">
                <span className="font-semibold block text-munshi-foreground">
                  {error.message || t(`error.${error.code}`, prefs.uiLang) || 'An error occurred'}
                </span>
                {error.userGuidance && (
                  <span className="text-[11px] text-munshi-muted mt-0.5 block leading-relaxed">
                    {error.userGuidance}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {error.retryable && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    window.location.reload();
                  }}
                  className="flex items-center gap-1 rounded-md bg-munshi-danger/10 hover:bg-munshi-danger/20 px-2 py-1 text-[11px] font-semibold text-munshi-danger transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{t('app.retry', prefs.uiLang)}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setError(null)}
                title="Dismiss notice"
                aria-label="Dismiss notice"
                className="rounded-md p-1 text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
};
