'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMunshiStore } from '@/store/useMunshiStore';
import { getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import { ROUTES } from '@/lib/routes';
import {
  Files,
  FileText,
  Trash2,
  ChevronRight,
  Plus,
  Search,
  Pencil,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { IconButton } from '@/components/ui/IconButton';
import { InlineRenameInput } from '@/components/common/InlineRenameInput';

export const DocumentsScreen: React.FC = () => {
  const router = useRouter();
  const {
    authStatus,
    savedCases,
    loadCloudData,
    deleteSavedDraft,
    renameSavedDraft,
    setShowSignInModal,
    prefs,
  } = useMunshiStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLayout, setSelectedLayout] = useState<string>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);

  useEffect(() => {
    if (authStatus === 'authenticated') {
      void loadCloudData();
    }
  }, [authStatus, loadCloudData]);

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Delete this saved document?')) {
      deleteSavedDraft(id);
    }
  };

  const handleRenameStart = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setRenamingId(id);
  };

  const handleRenameConfirm = async (id: string, nextTitle: string) => {
    await renameSavedDraft(id, nextTitle);
    setRenamingId(null);
  };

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

  const filteredDocs = savedCases.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.docType.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLayout = selectedLayout === 'all' || doc.layout === selectedLayout;
    return matchesSearch && matchesLayout;
  });

  if (authStatus !== 'authenticated') {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col items-center justify-center p-12 rounded-2xl border border-dashed border-munshi-border bg-munshi-surface text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-munshi-accent-soft text-munshi-accent-strong flex items-center justify-center">
            <Files className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-munshi-foreground">
              Sign in to view your saved documents
            </h2>
            <p className="text-xs text-munshi-muted max-w-sm">
              Your drafts are stored privately in your Munshi account so you can reopen and continue them from any device.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            icon={<LogIn className="w-4 h-4" />}
            onClick={() => setShowSignInModal(true)}
          >
            <span>Continue with Google</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-munshi-border pb-5">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-munshi-foreground">
            {t('nav.documents', prefs.uiLang)}
          </h1>
          <p className="text-xs sm:text-sm text-munshi-muted mt-1">
            All your drafted documents synced privately to your Munshi account.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => router.push(ROUTES.home)}
        >
          <span>{t('nav.new_draft', prefs.uiLang)}</span>
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:flex-1">
          <Input
            icon={<Search className="h-4 w-4" />}
            placeholder={t('nav.search_placeholder', prefs.uiLang)}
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
                  ? 'bg-munshi-accent-soft text-munshi-accent-strong border-munshi-accent/50 font-semibold'
                  : 'bg-munshi-surface text-munshi-muted border border-munshi-border hover:bg-munshi-surface-subtle'
              }`}
            >
              {layout}
            </button>
          ))}
        </div>
      </div>

      {/* Documents List or Empty State */}
      {filteredDocs.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 rounded-2xl border border-dashed border-munshi-border bg-munshi-surface text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-munshi-surface-subtle text-munshi-muted flex items-center justify-center">
            <Files className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-munshi-foreground">
              {searchQuery ? t('nav.no_docs_found', prefs.uiLang) : t('nav.no_recent_docs', prefs.uiLang)}
            </h3>
            <p className="text-xs text-munshi-muted mt-1 max-w-sm">
              {searchQuery
                ? 'Try a different search term or clear filters.'
                : 'When you draft or edit documents in Munshi, they are saved automatically to your account.'}
            </p>
          </div>
          {!searchQuery && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="w-3.5 w-3.5" />}
              onClick={() => router.push(ROUTES.home)}
            >
              <span>{t('nav.new_draft', prefs.uiLang)}</span>
            </Button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-munshi-border bg-munshi-surface overflow-hidden divide-y divide-munshi-border shadow-paper">
          {filteredDocs.map((doc) => {
            const docTypeDef = getDocTypeById(doc.docType);
            return (
              <div
                key={doc.id}
                onClick={() => router.push(ROUTES.draft(doc.id))}
                className="group flex items-center justify-between p-4 hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-munshi-surface-subtle text-munshi-accent-strong group-hover:bg-munshi-accent-soft">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {renamingId === doc.id ? (
                      <InlineRenameInput
                        initialValue={doc.title || 'Untitled Document'}
                        size="md"
                        onConfirm={(nextTitle) => handleRenameConfirm(doc.id, nextTitle)}
                        onCancel={() => setRenamingId(null)}
                      />
                    ) : (
                      <h4 className="truncate text-sm font-semibold text-munshi-foreground group-hover:text-munshi-accent-strong">
                        {doc.title || 'Untitled Document'}
                      </h4>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-munshi-muted mt-0.5">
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

                <div className="flex items-center gap-1 shrink-0">
                  <IconButton
                    label="Rename document"
                    size="sm"
                    variant="ghost"
                    onClick={(e) => handleRenameStart(e, doc.id)}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-munshi-muted hover:text-munshi-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton
                    label="Delete document"
                    size="sm"
                    variant="ghost"
                    onClick={(e) => handleDelete(e, doc.id)}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-munshi-muted hover:text-munshi-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                  <ChevronRight className="h-4 w-4 text-munshi-muted group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
