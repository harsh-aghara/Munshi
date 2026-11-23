'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import {
  getSavedDocuments,
  togglePinDocument,
  type SavedDocument,
} from '@/lib/documents-storage';
import { getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import {
  PenLine,
  Settings,
  FileEdit,
  PanelLeftClose,
  User,
  Pin,
  FileText,
  Trash2,
  ExternalLink,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    draft,
    caseState,
    isSidebarExpanded,
    toggleSidebar,
    setSidebarExpanded,
    userProfile,
    setShowProfileModal,
    prefs,
    setDraft,
    setCaseState,
    openSavedDraft,
    deleteSavedDraft,
    saveCurrentDraft,
    closeActiveDraft,
    resetNewCase,
  } = useMunshiStore();

  const [documents, setDocuments] = useState<SavedDocument[]>([]);

  // Refresh saved documents on mount or view change
  useEffect(() => {
    const docs = getSavedDocuments();
    setDocuments(docs);
  }, [activeView, draft]);

  // Desktop default expansion: expanded by default on desktop (>=1280px) if >=1 draft exists
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDesktop = window.innerWidth >= 1280;
      const docs = getSavedDocuments();
      const hasStoredPreference = localStorage.getItem('munshi_sidebar_v4.0.0') !== null;
      if (!hasStoredPreference && isDesktop && docs.length > 0 && !isSidebarExpanded) {
        setSidebarExpanded(true);
      }
    }
  }, [setSidebarExpanded, isSidebarExpanded]);

  const hasActiveSession = !!(draft || caseState);

  // Sorted documents: pinned first, then by updatedAt
  const recentDocs = useMemo(() => {
    return [...documents].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [documents]);

  const handleTogglePin = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = togglePinDocument(id);
    setDocuments(updated);
  };

  const handleOpenDoc = (doc: SavedDocument) => {
    openSavedDraft(doc);
  };

  const handleDeleteDoc = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const confirmed = window.confirm('Delete this saved document?');
    if (confirmed) {
      const remaining = deleteSavedDraft(id);
      setDocuments(remaining);
    }
  };

  const handleNewDraft = () => {
    if (draft) {
      saveCurrentDraft();
      closeActiveDraft();
    } else {
      resetNewCase();
    }
    setActiveView('home');
  };

  const handleAsideClick = (e: React.MouseEvent) => {
    if (!isSidebarExpanded) {
      const target = e.target as HTMLElement;
      // If clicked on empty space / not inside a button or clickable link
      if (!target.closest('button') && !target.closest('a')) {
        setSidebarExpanded(true);
      }
    }
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isSidebarExpanded) {
      setSidebarExpanded(true);
    } else {
      setActiveView('home');
    }
  };

  const hasProfile = !!userProfile.fullName;

  return (
    <aside
      id="app-sidebar"
      aria-label="Main Navigation"
      onClick={handleAsideClick}
      className={`hidden md:flex flex-col justify-between border-r border-munshi-border bg-munshi-surface py-4 z-40 select-none h-screen sticky top-0 transition-all duration-200 ease-in-out ${
        isSidebarExpanded ? 'w-64 min-w-64 px-3' : 'w-16 min-w-16 items-center px-2 cursor-pointer'
      }`}
    >
      {/* 1. Header & Navigation Items */}
      <div className="flex flex-col gap-4 w-full min-h-0">
        {/* Brand Header */}
        <div className={`flex items-center w-full ${isSidebarExpanded ? 'justify-between px-2' : 'justify-center'}`}>
          {/* Persistent Brand Anchor: Monogram "मु" - Clicking expands sidebar when collapsed, goes to Home when expanded */}
          <button
            type="button"
            onClick={handleLogoClick}
            title={isSidebarExpanded ? 'Munshi (Home)' : t('nav.expand_sidebar', prefs.uiLang)}
            aria-label={isSidebarExpanded ? 'Munshi Home' : t('nav.expand_sidebar', prefs.uiLang)}
            className="flex items-center gap-3 cursor-pointer group text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-munshi-foreground text-munshi-surface font-serif text-lg font-bold shadow-xs transition-transform active:scale-95 group-hover:bg-munshi-accent group-hover:text-white">
              मु
            </div>
            {isSidebarExpanded && (
              <div className="text-left animate-in fade-in duration-150">
                <span className="font-serif text-lg font-bold text-munshi-foreground tracking-tight block leading-tight">
                  Munshi
                </span>
                <span className="text-[11px] text-munshi-muted block font-sans">
                  मुंशी Studio
                </span>
              </div>
            )}
          </button>

          {/* Collapse Button (Only shown in expanded state) */}
          {isSidebarExpanded && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleSidebar();
              }}
              title={t('nav.collapse_sidebar', prefs.uiLang)}
              aria-label={t('nav.collapse_sidebar', prefs.uiLang)}
              className="p-1.5 rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Primary Navigation Items */}
        <nav className="flex flex-col gap-1 w-full shrink-0">
          {/* New Draft */}
          <button
            type="button"
            onClick={handleNewDraft}
            title={t('nav.new_draft', prefs.uiLang)}
            aria-label={t('nav.new_draft', prefs.uiLang)}
            className={`flex items-center rounded-xl transition-all duration-150 cursor-pointer w-full ${
              isSidebarExpanded ? 'px-3 py-2.5 gap-3 justify-start' : 'h-10 w-10 justify-center mx-auto'
            } ${
              activeView === 'home'
                ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                : 'text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground'
            }`}
          >
            <PenLine className="h-4.5 w-4.5 shrink-0 stroke-[1.8]" />
            {isSidebarExpanded && (
              <span className="text-xs font-medium truncate">{t('nav.new_draft', prefs.uiLang)}</span>
            )}
          </button>

          {/* Active Editor */}
          <button
            type="button"
            onClick={() => setActiveView('editor')}
            title={draft ? t('nav.active_editor', prefs.uiLang) : t('nav.active_editor', prefs.uiLang)}
            aria-label={draft ? t('nav.active_editor', prefs.uiLang) : t('nav.active_editor', prefs.uiLang)}
            className={`flex items-center rounded-xl transition-all duration-150 cursor-pointer w-full relative ${
              isSidebarExpanded ? 'px-3 py-2.5 gap-3 justify-start' : 'h-10 w-10 justify-center mx-auto'
            } ${
              activeView === 'editor'
                ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                : 'text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground'
            }`}
          >
            <div className="relative shrink-0">
              <FileEdit className="h-4.5 w-4.5 stroke-[1.8]" />
              {draft && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-munshi-accent ring-2 ring-munshi-surface" />
              )}
            </div>
            {isSidebarExpanded && (
              <div className="flex items-center justify-between flex-1 min-w-0">
                <span className="text-xs font-medium truncate">
                  {t('nav.active_editor', prefs.uiLang)}
                </span>
                {draft && draft.version > 1 && (
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-munshi-accent-soft text-munshi-accent-strong shrink-0">
                    v{draft.version}
                  </span>
                )}
              </div>
            )}
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => setActiveView('settings')}
            title={t('nav.settings', prefs.uiLang)}
            aria-label={t('nav.settings', prefs.uiLang)}
            className={`flex items-center rounded-xl transition-all duration-150 cursor-pointer w-full ${
              isSidebarExpanded ? 'px-3 py-2.5 gap-3 justify-start' : 'h-10 w-10 justify-center mx-auto'
            } ${
              activeView === 'settings'
                ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                : 'text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground'
            }`}
          >
            <Settings className="h-4.5 w-4.5 shrink-0 stroke-[1.8]" />
            {isSidebarExpanded && (
              <span className="text-xs font-medium truncate">{t('nav.settings', prefs.uiLang)}</span>
            )}
          </button>
        </nav>

        {/* 2. Expanded Mode: Inline Recent Drafts List */}
        {isSidebarExpanded && (
          <div className="flex flex-col flex-1 min-h-0 pt-3 border-t border-munshi-border">
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-munshi-muted">
                {t('nav.recent_documents', prefs.uiLang)}
              </span>
              <span className="text-[10px] text-munshi-muted/80 font-mono">
                {recentDocs.length}
              </span>
            </div>

            {/* Documents List */}
            <div className="flex-1 overflow-y-auto space-y-1 px-1 pr-1.5 scrollbar-thin">
              {recentDocs.length === 0 ? (
                <div className="py-6 text-center text-xs text-munshi-muted px-2">
                  <p>{t('nav.no_recent_docs', prefs.uiLang)}</p>
                </div>
              ) : (
                recentDocs.map((doc) => {
                  const docTypeDef = getDocTypeById(doc.docType);
                  const isCurrent = draft?.caseId === doc.id;
                  return (
                    <div
                      key={doc.id}
                      onClick={() => handleOpenDoc(doc)}
                      className={`group flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-munshi-accent-soft text-munshi-accent-strong font-medium'
                          : 'hover:bg-munshi-surface-subtle text-munshi-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <FileText className={`h-3.5 w-3.5 shrink-0 ${doc.isPinned ? 'text-munshi-accent' : 'text-munshi-muted'}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs truncate font-medium">
                            {doc.title || 'Untitled'}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-munshi-muted">
                            <span className="truncate">
                              {docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : doc.docType}
                            </span>
                            <span>·</span>
                            <span className="uppercase">{doc.lang?.split('-')[0]}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons: Pin & Delete */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        {/* Pin Button */}
                        <button
                          type="button"
                          onClick={(e) => handleTogglePin(e, doc.id)}
                          title={doc.isPinned ? 'Unpin' : 'Pin to top'}
                          className={`p-1 rounded-md transition-all cursor-pointer ${
                            doc.isPinned
                              ? 'text-munshi-accent !opacity-100'
                              : 'text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface'
                          }`}
                        >
                          <Pin className={`h-3 w-3 ${doc.isPinned ? 'fill-current' : ''}`} />
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={(e) => handleDeleteDoc(e, doc.id)}
                          title="Delete document"
                          className="p-1 rounded-md text-munshi-muted hover:text-red-500 hover:bg-munshi-surface transition-all cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Spacer in Collapsed Mode: clicking anywhere in empty rail space expands the sidebar */}
      {!isSidebarExpanded && (
        <div
          onClick={() => setSidebarExpanded(true)}
          title={t('nav.expand_sidebar', prefs.uiLang)}
          aria-label={t('nav.expand_sidebar', prefs.uiLang)}
          className="flex-1 w-full cursor-pointer"
        />
      )}

      {/* 3. Footer: Sender Profile */}
      <div className="flex flex-col gap-2 w-full pt-3 border-t border-munshi-border shrink-0">
        <button
          type="button"
          onClick={() => setShowProfileModal(true)}
          title={hasProfile ? userProfile.fullName : t('nav.profile', prefs.uiLang)}
          aria-label={hasProfile ? userProfile.fullName : t('nav.profile', prefs.uiLang)}
          className={`flex items-center rounded-xl transition-all duration-150 cursor-pointer w-full text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground ${
            isSidebarExpanded ? 'px-3 py-2 gap-2.5 justify-start text-left' : 'h-10 w-10 justify-center mx-auto'
          }`}
        >
          <div className="h-7 w-7 rounded-lg bg-munshi-accent-soft text-munshi-accent-strong flex items-center justify-center font-bold text-xs shrink-0">
            {hasProfile ? userProfile.fullName.charAt(0).toUpperCase() : <User className="h-3.5 w-3.5" />}
          </div>
          {isSidebarExpanded && (
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-munshi-foreground truncate">
                {hasProfile ? userProfile.fullName : t('nav.profile', prefs.uiLang)}
              </div>
              <div className="text-[10px] text-munshi-muted truncate">
                {hasProfile ? userProfile.designation || userProfile.email || 'Configured' : 'Set your details'}
              </div>
            </div>
          )}
        </button>
      </div>

    </aside>
  );
};
