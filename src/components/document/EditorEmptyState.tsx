'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getDocTypeById } from '@/config/doctypes';
import { getSavedDocuments, type SavedDocument } from '@/lib/documents-storage';
import { t } from '@/lib/i18n';
import { PenTool, PenLine, FileText, Clock, ArrowRight } from 'lucide-react';

export const EditorEmptyState: React.FC = () => {
  const { prefs, resetNewCase, setActiveView, openSavedDraft } = useMunshiStore();
  const [savedDocs, setSavedDocs] = useState<SavedDocument[]>([]);

  useEffect(() => {
    setSavedDocs(getSavedDocuments());
  }, []);

  return (
    <div className="w-full max-w-xl mx-auto flex-1 flex flex-col items-center justify-center text-center px-4 py-2 animate-in fade-in duration-200">
      <div className="w-12 h-12 rounded-2xl bg-munshi-surface border border-munshi-border shadow-xs flex items-center justify-center text-munshi-accent mb-4">
        <PenTool className="w-5 h-5 stroke-[1.6]" />
      </div>

      <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-munshi-foreground mb-2 tracking-tight">
        Your writing desk is clear
      </h2>

      <p className="text-xs sm:text-sm text-munshi-muted max-w-md mx-auto leading-relaxed mb-5 font-sans">
        There is no active document on your desk right now. Dictate your thoughts or type in the studio to craft an authentic, structured draft, or resume a recent draft below.
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            resetNewCase();
            setActiveView('home');
          }}
          className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-munshi-accent text-white font-medium text-xs sm:text-sm hover:bg-munshi-accent-strong transition-all cursor-pointer shadow-xs active:scale-[0.98]"
        >
          <PenLine className="w-4 h-4" />
          <span>Start a New Draft</span>
        </button>
      </div>

      {savedDocs.length > 0 && (
        <div className="w-full mt-6 pt-5 border-t border-munshi-border/80 text-left">
          <div className="flex items-center justify-between mb-3 px-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-munshi-muted flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Pick up a recent draft</span>
            </span>
            <span className="text-[11px] text-munshi-muted font-mono">
              {savedDocs.length} saved
            </span>
          </div>

          <div className="space-y-2">
            {savedDocs.slice(0, 3).map((doc) => {
              const docTypeDef = getDocTypeById(doc.docType);
              return (
                <div
                  key={doc.id}
                  onClick={() => openSavedDraft(doc)}
                  className="flex items-center justify-between p-3 rounded-xl border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle transition-all cursor-pointer group shadow-2xs hover:border-munshi-accent/40"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-munshi-surface-subtle border border-munshi-border flex items-center justify-center text-munshi-muted group-hover:text-munshi-accent group-hover:border-munshi-accent/30 transition-colors shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-munshi-foreground truncate group-hover:text-munshi-accent transition-colors">
                        {doc.title || 'Untitled Draft'}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-munshi-muted mt-0.5">
                        <span>{docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : doc.docType}</span>
                        <span>•</span>
                        <span className="uppercase">{doc.lang?.split('-')[0]}</span>
                        <span>•</span>
                        <span>
                          {new Date(doc.updatedAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 pl-3 shrink-0">
                    <span className="text-xs font-medium text-munshi-accent opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      Open <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
