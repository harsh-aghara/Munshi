'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMunshiStore } from '@/store/useMunshiStore';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNavigation } from './MobileNavigation';
import { SendModal } from '@/components/SendModal';
import { LanguageChangeDialog } from '@/components/LanguageChangeDialog';
import { CustomTypeBuilder } from '@/components/CustomTypeBuilder';
import { StatusNotificationBar } from '@/components/StatusNotificationBar';
import { UserProfileModal } from '@/components/profile/UserProfileModal';
import { SignInModal } from '@/components/auth/SignInModal';
import { OnboardingGate } from '@/components/auth/OnboardingGate';
import { ShortcutsModal } from './ShortcutsModal';
import { useSession } from '@/lib/auth-client';
import { ROUTES, getEditorHref, resolveViewFromPathname } from '@/lib/routes';

interface AppShellProps {
  children: React.ReactNode;
}

const ROUTES_WITHOUT_TOPBAR = new Set(['home', 'editor', 'capture', 'profile', 'settings']);

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const routeView = resolveViewFromPathname(pathname);

  const {
    activeView,
    activeCaseId,
    draft,
    toggleSidebar,
    theme,
    setTheme,
    editorViewMode,
    setEditorViewMode,
    setShowShortcutsModal,
    setActiveView,
    setAuthSession,
    authStatus,
    isProfileLoaded,
    userProfile,
    rehydrate,
  } = useMunshiStore();

  const { data: sessionData, isPending: isSessionPending } = useSession();

  useEffect(() => {
    rehydrate();
  }, [rehydrate]);

  useEffect(() => {
    if (isSessionPending) return;
    setAuthSession(
      sessionData?.user
        ? {
            id: sessionData.user.id,
            email: sessionData.user.email,
            name: sessionData.user.name,
            image: sessionData.user.image,
          }
        : null,
    );
  }, [isSessionPending, sessionData, setAuthSession]);

  // Keep store activeView aligned with the current URL pathname
  useEffect(() => {
    if (activeView !== routeView) {
      setActiveView(routeView);
    }
  }, [activeView, routeView, setActiveView]);

  // Upgrade /editor to /draft/<id> once the new case is persisted in Postgres
  useEffect(() => {
    if (pathname === ROUTES.editor && activeCaseId) {
      router.replace(ROUTES.draft(activeCaseId));
    }
  }, [pathname, activeCaseId, router]);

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
        router.push(ROUTES.home);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '2') {
        e.preventDefault();
        router.push(getEditorHref(activeCaseId));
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
          router.push(ROUTES.home);
        } else if (e.key === '2') {
          router.push(getEditorHref(activeCaseId));
        } else if (e.key === '3') {
          router.push(ROUTES.documents);
        } else if (e.key === '4') {
          router.push(ROUTES.templates);
        } else if (e.key === '5') {
          router.push(ROUTES.settings);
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
    router,
    activeCaseId,
    draft,
  ]);

  if (authStatus === 'authenticated' && isProfileLoaded && !userProfile.fullName.trim()) {
    return <OnboardingGate />;
  }

  const mainLayoutClass =
    routeView === 'home'
      ? 'overflow-y-auto flex flex-col'
      : routeView === 'editor' || routeView === 'capture'
        ? 'overflow-hidden flex flex-col'
        : 'overflow-y-auto';

  return (
    <div className="min-h-dvh h-dvh flex bg-munshi-bg text-munshi-foreground selection:bg-munshi-accent selection:text-white transition-colors overflow-x-clip">
      {/* 1. Desktop Left Navigation Rail */}
      <Sidebar />

      {/* 2. Main Studio Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-[calc(3.375rem+env(safe-area-inset-bottom))] md:pb-0 h-full overflow-hidden">
        {!ROUTES_WITHOUT_TOPBAR.has(routeView) && <TopBar />}
        <main className={`flex-1 relative min-h-0 ${mainLayoutClass}`}>
          {children}
        </main>
      </div>

      {/* 3. Mobile Bottom Navigation */}
      <MobileNavigation />

      {/* 4. Global Modals & System Alerts */}
      <StatusNotificationBar />
      <SendModal />
      <LanguageChangeDialog />
      <CustomTypeBuilder />
      <UserProfileModal />
      <SignInModal />
      <ShortcutsModal />
    </div>
  );
};
