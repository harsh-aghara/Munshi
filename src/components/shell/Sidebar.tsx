'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import {
  PenLine,
  Files,
  LayoutTemplate,
  Settings,
  Sparkles,
  FileEdit,
  PanelLeftClose,
  PanelLeftOpen,
  Keyboard,
  User,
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
    setShowShortcutsModal,
  } = useMunshiStore();

  const hasActiveSession = !!(draft || caseState);

  const navItems = [
    {
      id: 'home' as const,
      label: 'New Draft',
      icon: PenLine,
      shortcut: '1',
      onClick: () => setActiveView('home'),
    },
    ...(hasActiveSession
      ? [
          {
            id: 'editor' as const,
            label: draft ? 'Active Editor' : 'Capture & Plan',
            icon: FileEdit,
            shortcut: '2',
            badge: draft ? `v${draft.version}` : undefined,
            onClick: () => setActiveView('editor'),
          },
        ]
      : []),
    {
      id: 'documents' as const,
      label: 'Documents',
      icon: Files,
      shortcut: hasActiveSession ? '3' : '2',
      onClick: () => setActiveView('documents'),
    },
    {
      id: 'templates' as const,
      label: 'Templates',
      icon: LayoutTemplate,
      shortcut: hasActiveSession ? '4' : '3',
      onClick: () => setActiveView('templates'),
    },
    {
      id: 'settings' as const,
      label: 'Settings',
      icon: Settings,
      shortcut: hasActiveSession ? '5' : '4',
      onClick: () => setActiveView('settings'),
    },
  ];

  const hasProfile = !!userProfile.fullName;

  return (
    <aside
      id="app-sidebar"
      aria-label="Main Navigation"
      className={`hidden md:flex flex-col justify-between border-r border-munshi-border bg-munshi-surface py-4 z-40 select-none h-screen sticky top-0 transition-all duration-200 ease-in-out ${
        isSidebarExpanded ? 'w-60 min-w-60 px-3' : 'w-16 min-w-16 items-center px-2'
      }`}
    >
      {/* Brand & Nav */}
      <div className="flex flex-col gap-6 w-full">
        {/* Brand header */}
        <div className={`flex items-center ${isSidebarExpanded ? 'justify-between px-2' : 'justify-center'}`}>
          <button
            type="button"
            onClick={() => setActiveView('home')}
            title="Munshi (मुंशी)"
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-munshi-foreground text-munshi-surface font-serif text-lg font-bold shadow-xs transition-transform active:scale-95 group-hover:opacity-90">
              मु
            </div>
            {isSidebarExpanded && (
              <div className="text-left animate-in fade-in duration-150">
                <span className="font-serif text-lg font-bold text-munshi-foreground tracking-tight block leading-tight">
                  Munshi
                </span>
                <span className="text-[11px] text-munshi-muted block font-sans">मुंशी AI Studio</span>
              </div>
            )}
          </button>

          {isSidebarExpanded && (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Collapse sidebar (Ctrl+B)"
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex flex-col gap-1.5 w-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <div key={item.id} className="relative group w-full">
                <button
                  type="button"
                  onClick={item.onClick}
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

                {/* Tooltip in collapsed mode */}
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
      </div>

      {/* Footer / Profile & Expand Toggle */}
      <div className="flex flex-col gap-2 w-full pt-3 border-t border-munshi-border">
        {/* User Profile Snippet */}
        <div className="relative group w-full">
          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            title="User Profile (Sender details)"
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
                  {hasProfile ? userProfile.fullName : 'Sender Profile'}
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
                {hasProfile ? userProfile.fullName : 'Sender Profile'}
              </div>
            </div>
          )}
        </div>

        {/* Shortcuts Cheat Sheet */}
        <div className="relative group w-full">
          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            title="Keyboard Shortcuts (?)"
            className={`flex items-center rounded-xl transition-all duration-150 cursor-pointer w-full text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground ${
              isSidebarExpanded ? 'px-3 py-2 gap-2.5 justify-start' : 'h-9 w-9 justify-center mx-auto'
            }`}
          >
            <Keyboard className="h-4 w-4 shrink-0" />
            {isSidebarExpanded && <span className="text-xs font-medium">Shortcuts (?)</span>}
          </button>
          {!isSidebarExpanded && (
            <div className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50">
              <div className="rounded-lg bg-munshi-foreground text-munshi-surface px-2.5 py-1 text-xs whitespace-nowrap shadow-md">
                Shortcuts (?)
              </div>
            </div>
          )}
        </div>

        {/* Collapsed expand toggle button */}
        {!isSidebarExpanded && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground transition-colors mx-auto cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        {/* Sarvam AI Badge */}
        {isSidebarExpanded ? (
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-munshi-surface-subtle/60 text-[10px] text-munshi-muted">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-munshi-accent" />
              <span>Sarvam AI</span>
            </span>
            <span className="font-mono text-[9px] opacity-70">Saaras + Bulbul</span>
          </div>
        ) : (
          <div
            title="Powered by Sarvam AI (Saaras + Bulbul)"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-munshi-surface-subtle text-munshi-muted text-[10px] cursor-default"
          >
            <Sparkles className="h-3.5 w-3.5 text-munshi-accent" />
          </div>
        )}
      </div>
    </aside>
  );
};
