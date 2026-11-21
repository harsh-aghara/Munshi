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
  PanelLeftOpen,
  User,
  Search,
  Pin,
  Clock,
  FileText,
  ChevronRight,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    draft,
    caseState,
    isSidebarExpanded,
    toggleSidebar,
    userProfile,
    setShowProfileModal,
    prefs,
    setDraft,
    setCaseState,
  } = useMunshiStore();

  const [brandHovered, setBrandHovered] = useState(false);
  const [documents, setDocuments] = useState<SavedDocument[]>([]);

  // Refresh saved documents on mount or view change
  useEffect(() => {
    setDocuments(getSavedDocuments());
  }, [activeView, draft]);

  const hasActiveSession = !!(draft || caseState);

  const navItems = [
    {
      id: 'home' as const,
      label: t('nav.new_draft', prefs.uiLang),
      icon: PenLine,
      shortcut: '1',
      onClick: () => setActiveView('home'),
    },
    ...(hasActiveSession
      ? [
          {
            id: 'editor' as const,
            label: draft ? t('nav.active_editor', prefs.uiLang) : t('nav.capture_plan', prefs.uiLang),
            icon: FileEdit,
            shortcut: '2',
            badge: draft ? `v${draft.version}` : undefined,
            onClick: () => setActiveView('editor'),
          },
        ]
      : []),
    {
      id: 'settings' as const,
      label: t('nav.settings', prefs.uiLang),
      icon: Settings,
      shortcut: hasActiveSession ? '3' : '2',
      onClick: () => setActiveView('settings'),
    },
  ];

  const hasProfile = !!userProfile.fullName;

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
    setDraft(doc.draft, false);
    if (doc.caseState) {
      setCaseState(doc.caseState);
    }
    setActiveView('editor');
  };

  const handleEmptySpaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only expand if clicked directly on empty space (not on button/input/svg)
    if (!isSidebarExpanded) {
      toggleSidebar();
    }
  };

  return (
    <aside
      id="app-sidebar"
      aria-label="Main Navigation"
      onClick={handleEmptySpaceClick}
      className={`hidden md:flex flex-col justify-between border-r border-munshi-border bg-munshi-surface py-4 z-40 select-none h-screen sticky top-0 transition-all duration-200 ease-in-out ${
        isSidebarExpanded ? 'w-64 min-w-64 px-3' : 'w-16 min-w-16 items-center px-2 cursor-ew-resize'
      }`}
    >
      {/* 1. Header & Navigation Items */}
      <div className="flex flex-col gap-4 w-full min-h-0">
        {/* Brand header */}
        <div className={`flex items-center w-full ${isSidebarExpanded ? 'justify-between px-2' : 'justify-center'}`}>
          {!isSidebarExpanded ? (
            /* Collapsed Brand Button: Changes on hover to Open Sidebar icon; clicks expand sidebar */
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleSidebar();
              }}
              onMouseEnter={() => setBrandHovered(true)}
              onMouseLeave={() => setBrandHovered(false)}
              title={t('nav.expand_sidebar', prefs.uiLang)}
              aria-label={t('nav.expand_sidebar', prefs.uiLang)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-munshi-foreground text-munshi-surface shadow-xs transition-all active:scale-95 cursor-pointer relative group hover:bg-munshi-accent hover:text-white"
            >
              {brandHovered ? (
                <PanelLeftOpen className="h-5 w-5 animate-in fade-in zoom-in-75 duration-150" />
              ) : (
                <span className="font-serif text-lg font-bold">मु</span>
              )}
            </button>
          ) : (
            /* Expanded Brand Header: Brand link + Collapse button */
            <div className="flex items-center justify-between w-full">
              <button
                type="button"
                onClick={() => setActiveView('home')}
                title="Munshi"
                className="flex items-center gap-3 cursor-pointer group text-left"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-munshi-foreground text-munshi-surface font-serif text-lg font-bold shadow-xs transition-transform active:scale-95 group-hover:opacity-90">
                  मु
                </div>
                <div className="text-left animate-in fade-in duration-150">
                  <span className="font-serif text-lg font-bold text-munshi-foreground tracking-tight block leading-tight">
                    Munshi
                  </span>
                  <span className="text-[11px] text-munshi-muted block font-sans">
                    मुंशी Studio
                  </span>
                </div>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveView('documents')}
                  title={t('nav.search_placeholder', prefs.uiLang)}
                  aria-label={t('nav.search_placeholder', prefs.uiLang)}
                  className="p-1.5 rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleSidebar}
                  title={t('nav.collapse_sidebar', prefs.uiLang)}
                  aria-label={t('nav.collapse_sidebar', prefs.uiLang)}
                  className="p-1.5 rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Primary Navigation items */}
        <nav className="flex flex-col gap-1 w-full shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <div key={item.id} className="relative group w-full">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    item.onClick();
                  }}
                  aria-label={item.label}
                  className={`flex items-center rounded-xl transition-all duration-150 cursor-pointer w-full ${
                    isSidebarExpanded ? 'px-3 py-2.5 gap-3 justify-start' : 'h-10 w-10 justify-center mx-auto'
                  } ${
                    isActive
                      ? 'bg-munshi-accent-soft text-munshi-accent-strong font-semibold'
                      : 'text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0 stroke-[1.8]" />
                  {isSidebarExpanded && (
                    <div className="flex items-center justify-between flex-1 min-w-0">
                      <span className="text-xs font-medium truncate">{item.label}</span>
                      <div className="flex items-center gap-1.5">
                        {item.badge && (
                          <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-munshi-accent text-[9px] font-bold text-white shadow-xs">
                            {item.badge}
                          </span>
                        )}
                        <span className="text-[10px] text-munshi-muted/60 font-mono bg-munshi-surface-subtle/80 px-1 py-0.5 rounded">
                          {item.shortcut}
                        </span>
                      </div>
                    </div>
                  )}

                  {!isSidebarExpanded && item.badge && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-munshi-accent text-[9px] font-bold text-white shadow-xs">
                      {item.badge}
                    </span>
                  )}
                </button>

                {/* Collapsed Tooltip */}
                {!isSidebarExpanded && (
                  <div className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50">
                    <div className="rounded-lg bg-munshi-foreground text-munshi-surface px-2.5 py-1 text-xs whitespace-nowrap shadow-md flex items-center gap-2">
                      <span>{item.label}</span>
                      <span className="text-[10px] opacity-70 font-mono">[{item.shortcut}]</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* 2. Recent Documents Section (Only in Expanded Sidebar) */}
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

                      {/* Pin button */}
                      <button
                        type="button"
                        onClick={(e) => handleTogglePin(e, doc.id)}
                        title={doc.isPinned ? 'Unpin' : 'Pin to top'}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          doc.isPinned
                            ? 'text-munshi-accent opacity-100'
                            : 'text-munshi-muted opacity-0 group-hover:opacity-100 hover:text-munshi-foreground hover:bg-munshi-surface'
                        }`}
                      >
                        <Pin className={`h-3 w-3 ${doc.isPinned ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Empty Clickable Spacer in Collapsed Mode */}
      {!isSidebarExpanded && (
        <div
          title={t('nav.expand_sidebar', prefs.uiLang)}
          className="flex-1 w-full cursor-ew-resize"
        />
      )}

      {/* 4. Footer: User Profile */}
      <div className="flex flex-col gap-2 w-full pt-3 border-t border-munshi-border shrink-0">
        {/* User Profile Snippet */}
        <div className="relative group w-full">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowProfileModal(true);
            }}
            title={hasProfile ? userProfile.fullName : t('nav.profile', prefs.uiLang)}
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
          {!isSidebarExpanded && (
            <div className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50">
              <div className="rounded-lg bg-munshi-foreground text-munshi-surface px-2.5 py-1 text-xs whitespace-nowrap shadow-md">
                {hasProfile ? userProfile.fullName : t('nav.profile', prefs.uiLang)}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};