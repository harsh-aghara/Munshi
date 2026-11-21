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
  Files,
  Search,
  FileText,
  Clock,
  Trash2,
  ChevronRight,
  Plus,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';

export const DocumentsScreen: React.FC = () => {
  const { setDraft, setCaseState, setActiveView, prefs } = useMunshiStore();
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLayout, setSelectedLayout] = useState<string>('all');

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

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteSavedDocument(id);
    loadDocs();
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.docType.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLayout =
      selectedLayout === 'all' || doc.layout === selectedLayout;
    return matchesSearch && matchesLayout;
  });

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E3DC] pb-5">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#25231F]">
            Documents Library
          </h1>
          <p className="text-xs sm:text-sm text-[#77736D] mt-1">
            All your drafted documents stored safely on this device.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setActiveView('home')}
        >
          <span>New Draft</span>
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:flex-1">
          <Input
            icon={<Search className="h-4 w-4" />}
            placeholder="Search documents by title or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Layout Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['all', 'letter', 'email', 'prose', 'verse'].map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => setSelectedLayout(layout)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${
                selectedLayout === layout
                  ? 'bg-[#25231F] text-white'
                  : 'bg-[#FFFFFF] text-[#77736D] border border-[#E7E3DC] hover:bg-[#F7F6F2]'
              }`}
            >
              {layout}
            </button>
          ))}
        </div>
      </div>

      {/* Documents List or Empty State */}
      {filteredDocs.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 rounded-2xl border border-dashed border-[#E7E3DC] bg-[#FFFFFF] text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F0EFEA] text-[#77736D] flex items-center justify-center">
            <Files className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#25231F]">
              {searchQuery ? 'No matching documents found' : 'No documents in your library yet'}
            </h3>
            <p className="text-xs text-[#77736D] mt-1 max-w-sm">
              {searchQuery
                ? 'Try a different search term or clear filters.'
                : 'When you draft or edit documents in Munshi, they are saved automatically to your browser storage.'}
            </p>
          </div>
          {!searchQuery && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setActiveView('home')}
            >
              <span>Draft a document</span>
            </Button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] overflow-hidden divide-y divide-[#E7E3DC] shadow-paper">
          {filteredDocs.map((doc) => {
            const docTypeDef = getDocTypeById(doc.docType);
            return (
              <div
                key={doc.id}
                onClick={() => handleOpenDoc(doc)}
                className="group flex items-center justify-between p-4 hover:bg-[#F7F6F2]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F6F2] text-[#8B4F35] group-hover:bg-[#F3E8E0]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold text-[#25231F] group-hover:text-[#8B4F35]">
                      {doc.title || 'Untitled Document'}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-[#77736D] mt-0.5">
                      <span>
                        {docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : doc.docType}
                      </span>
                      <span>•</span>
                      <span className="uppercase font-mono text-[10px]">{doc.lang}</span>
                      <span>•</span>
                      <span>{doc.wordCount} words</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline">{formatDate(doc.updatedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <IconButton
                    label="Delete document"
                    size="sm"
                    variant="ghost"
                    onClick={(e) => handleDelete(e, doc.id)}
                    className="opacity-0 group-hover:opacity-100 text-[#77736D] hover:text-[#B84B43]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                  <ChevronRight className="h-4 w-4 text-[#77736D] group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
