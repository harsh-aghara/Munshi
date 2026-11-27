'use client';

import React, { useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNavigation } from './MobileNavigation';
import { HomeScreen } from '@/components/home/HomeScreen';
import { EditorWorkspace } from '@/components/document/EditorWorkspace';
import { DocumentsScreen } from '@/components/documents/DocumentsScreen';
import { TemplatesScreen } from '@/components/templates/TemplatesScreen';
import { SettingsScreen } from '@/components/settings/SettingsScreen';
import { AccessCodeModal } from '@/components/AccessCodeModal';
import { SendModal } from '@/components/SendModal';
import { LanguageChangeDialog } from '@/components/LanguageChangeDialog';
import { CustomTypeBuilder } from '@/components/CustomTypeBuilder';
import { NewCaseModal } from '@/components/NewCaseModal';
import { StatusNotificationBar } from '@/components/StatusNotificationBar';
import { UserProfileModal } from '@/components/profile/UserProfileModal';
import { ShortcutsModal } from './ShortcutsModal';
import { StudioCraftingOverlay } from '@/components/common/StudioCraftingOverlay';

export const AppShell: React.FC = () => {
  const {
    activeView,
    setActiveView,
    draft,
    toggleSidebar,
    theme,
    setTheme,
    editorViewMode,
    setEditorViewMode,
    setShowShortcutsModal,
    rehydrate,
  } = useMunshiStore();

  useEffect(() => {
    rehydrate();
  }, [rehydrate]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput =
        activeEl?.tagName === 'INPUT' ||
        activeEl?.tagName === 'TEXTAREA' ||
        (activeEl as HTMLElement)?.isContentEditable;

      // Ctrl+B / Cmd+B: Toggle Sidebar
      if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        toggleSidebar();
        return;
      }

      // Ctrl+K / Cmd+K: Focus Sidebar Document Search
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('munshi:open-sidebar-search'));
        return;
      }

      // Ctrl+1 / Cmd+1 & Ctrl+2 / Cmd+2: Quick jump to Studio / Active Editor
      if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        e.preventDefault();
        setActiveView('home');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '2') {
        e.preventDefault();
        setActiveView('editor');
        return;
      }

      // Ctrl+Shift+M (or Ctrl+M on Windows/Linux): Toggle Voice Dictation Mic on active page
      if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'm' || e.key === 'M')) ||
        (e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && (e.key === 'm' || e.key === 'M'))
      ) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('munshi:toggle-mic'));
        return;
      }

      // Ctrl+Shift+D: Toggle Theme
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        setTheme(theme === 'dark' ? 'light' : 'dark');
        return;
      }

      // Ctrl+Shift+S: Toggle Side-by-side View
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        setEditorViewMode(editorViewMode === 'side-by-side' ? 'single' : 'side-by-side');
        return;
      }

      // When not focused in input:
      if (!isInput) {
        if (e.key === '?') {
          e.preventDefault();
          setShowShortcutsModal(true);
        } else if (e.key === '1') {
          setActiveView('home');
        } else if (e.key === '2') {
          setActiveView('editor');
        } else if (e.key === '3') {
          setActiveView('documents');
        } else if (e.key === '4') {
          setActiveView('templates');
        } else if (e.key === '5') {
          setActiveView('settings');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    toggleSidebar,
    theme,
    setTheme,
    editorViewMode,
    setEditorViewMode,
    setShowShortcutsModal,
    setActiveView,
    draft,
  ]);

  const renderActiveView = () => {
    switch (activeView) {
      case 'home':
        return <HomeScreen />;
      case 'editor':
      case 'capture':
        return <EditorWorkspace />;
      case 'documents':
        return <DocumentsScreen />;
      case 'templates':
        return <TemplatesScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <div className="min-h-dvh h-dvh flex bg-munshi-bg text-munshi-foreground selection:bg-munshi-accent selection:text-white transition-colors overflow-x-clip">
      {/* 1. Desktop Left Navigation Rail */}
      <Sidebar />

      {/* 2. Main Studio Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0 h-full overflow-hidden">
        {activeView !== 'home' && activeView !== 'editor' && activeView !== 'capture' && activeView !== 'settings' && <TopBar />}
        <main className={`flex-1 relative min-h-0 ${activeView === 'home' ? 'overflow-y-auto flex flex-col' : activeView === 'editor' || activeView === 'capture' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto'}`}>
          {renderActiveView()}
        </main>
      </div>

      {/* 3. Mobile Bottom Navigation */}
      <MobileNavigation />

      {/* 4. Global Modals, Crafting Overlay & System Alerts */}
      <StudioCraftingOverlay />
      <StatusNotificationBar />
      <AccessCodeModal />
      <SendModal />
      <LanguageChangeDialog />
      <CustomTypeBuilder />
      <NewCaseModal />
      <UserProfileModal />
      <ShortcutsModal />
    </div>
  );
};
