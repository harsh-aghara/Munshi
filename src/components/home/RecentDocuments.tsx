'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import {
  getSavedDocuments,
  deleteSavedDocument,
  type SavedDocument,
} from '@/lib/documents-storage';
import { getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import {
  FileText,
  Clock,
  Trash2,
  ExternalLink,
  ChevronRight,
  MoreVertical,
} from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';

export const RecentDocuments: React.FC = () => {
  const { setDraft, setCaseState, setActiveView, prefs } = useMunshiStore();
  const [documents, setDocuments] = useState<SavedDocument[]>([]);

  const loadDocs = () => {
    setDocuments(getSavedDocuments());
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleOpenDoc = (doc: SavedDocument) => {
    setDraft(doc.draft, false);
    if (doc.caseState) {
      setCaseState(doc.caseState);
    }
    setActiveView('editor');
  };

  const handleDeleteDoc = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteSavedDocument(id);
    loadDocs();
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.round(diffMs / (1000 * 60));
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 60) return `${diffMins <= 1 ? 'Just now' : `${diffMins}m ago`}`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  if (documents.length === 0) {
    return (
      <div className="w-full pt-4">
        <div className="border-t border-[#E7E3DC] pt-4">
          <div className="flex items-center justify-between text-xs text-[#77736D] mb-3">
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              Recent documents
            </span>
          </div>
          <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-dashed border-[#E7E3DC] bg-[#FFFFFF]/50 text-center">
            <div className="w-10 h-10 rounded-xl bg-[#F0EFEA] flex items-center justify-center text-[#77736D] mb-2.5">
              <FileText className="w-5 h-5 text-[#77736D]" />
            </div>
            <p className="text-xs font-medium text-[#25231F]">
              No documents drafted yet
            </p>
            <p className="text-[11px] text-[#77736D] mt-0.5 max-w-xs">
              Describe what you need above or speak your thoughts to draft your first document.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pt-4">
      <div className="border-t border-[#E7E3DC] pt-4">
        <div className="flex items-center justify-between text-xs text-[#77736D] mb-3">
          <span className="font-semibold uppercase tracking-wider text-[11px]">
            Recent documents
          </span>
          <button
            type="button"
            onClick={() => setActiveView('documents')}
            className="text-xs text-[#8B4F35] hover:underline font-medium cursor-pointer"
          >
            View all ({documents.length})
          </button>
        </div>

        <div className="space-y-1.5">
          {documents.slice(0, 5).map((doc) => {
            const docTypeDef = getDocTypeById(doc.docType);
            return (
              <div
                key={doc.id}
                onClick={() => handleOpenDoc(doc)}
                className="group flex items-center justify-between p-3 rounded-xl bg-[#FFFFFF] border border-[#E7E3DC] hover:border-[#D5D0C7] hover:bg-[#F7F6F2]/70 transition-all cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F7F6F2] text-[#8B4F35] group-hover:bg-[#F3E8E0]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#25231F] group-hover:text-[#8B4F35]">
                      {doc.title || 'Untitled Document'}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-[#77736D] mt-0.5">
                      <span>
                        {docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : doc.docType}
                      </span>
                      <span>•</span>
                      <span className="uppercase font-mono text-[10px]">{doc.lang}</span>
                      <span>•</span>
                      <span>{doc.wordCount} words</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] text-[#77736D] hidden sm:inline">
                    {formatDate(doc.updatedAt)}
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <IconButton
                      label="Delete document"
                      size="xs"
                      variant="ghost"
                      onClick={(e) => handleDeleteDoc(e, doc.id)}
                      className="text-[#77736D] hover:text-[#B84B43]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                    <ChevronRight className="h-4 w-4 text-[#77736D]" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
