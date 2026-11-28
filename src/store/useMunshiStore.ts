import { create } from 'zustand';
import { saveDocument, getSavedDocuments, deleteSavedDocument, type SavedDocument } from '@/lib/documents-storage';
import type {
  CaseState,
  Draft,
  Contact,
  Prefs,
  ApiError,
  DocTypeId,
  ToneChoice,
  Lang,
  Fact,
} from '@/contracts';

const STORE_VERSION = 'v4.0.0';
const SESSION_STORAGE_KEY = `munshi_session_${STORE_VERSION}`;
const LOCAL_STORAGE_PREFS_KEY = `munshi_prefs_${STORE_VERSION}`;
const LOCAL_STORAGE_PROFILE_KEY = `munshi_profile_${STORE_VERSION}`;
const LOCAL_STORAGE_THEME_KEY = `munshi_theme_${STORE_VERSION}`;
const LOCAL_STORAGE_SIDEBAR_KEY = `munshi_sidebar_${STORE_VERSION}`;
const LOCAL_STORAGE_VIEW_MODE_KEY = `munshi_view_mode_${STORE_VERSION}`;
const ACCESS_CODE_KEY = 'munshi_access_code';

export type EditorOrbState =
  | 'working'
  | 'searching'
  | 'solving'
  | 'listening'
  | 'connecting'
  | 'weaving'
  | 'composing'
  | 'breathing'
  | 'shaping';

export interface EditorActivity {
  orbState: EditorOrbState;
  text: string;
  cancel?: () => void;
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  designation?: string;
  organization?: string;
}

export interface MunshiStoreState {
  // Session / Case
  caseState: CaseState | null;
  draft: Draft | null;
  draftHistory: Draft[];
  draftHistoryIndex: number;
  contacts: Contact[];
  focusedEvidenceId: string | null;

  // Preferences & User Profile (Persistent)
  prefs: Prefs;
  userProfile: UserProfile;
  theme: 'light' | 'dark' | 'system';
  isSidebarExpanded: boolean;

  // Access Code (Session Storage)
  accessCode: string | null;
  isAccessDenied: boolean;
  isHydrated: boolean;

  // UI State
  isLoading: boolean;
  loadingMessage: string;
  editorActivity: EditorActivity | null;
  statusNotification: { message: string; type: 'success' | 'info' } | null;
  error: ApiError | null;
  errorRetryAction: (() => void) | null;
  activePhoneTab: 'capture' | 'document';
  activeView: 'home' | 'capture' | 'editor' | 'documents' | 'templates' | 'settings';
  editorViewMode: 'single' | 'side-by-side';
  isPlayingTTS: boolean;
  currentTTSBlockId: string | null;

  // Modals & Panels
  showSendModal: boolean;
  showNewCaseModal: boolean;
  showLangChangeDialog: { targetLang: Lang } | null;
  showCustomTypeModal: boolean;
  showShortcutsModal: boolean;
  showProfileModal: boolean;

  // Actions
  setActiveView: (view: 'home' | 'capture' | 'editor' | 'documents' | 'templates' | 'settings') => void;
  setEditorViewMode: (mode: 'single' | 'side-by-side') => void;
  toggleSidebar: () => void;
  setSidebarExpanded: (expanded: boolean) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setUserProfile: (profile: Partial<UserProfile>) => void;
  setAccessCode: (code: string) => void;
  setAccessDenied: (denied: boolean) => void;
  setPrefs: (partial: Partial<Prefs>) => void;
  setCaseState: (state: CaseState | null | ((prev: CaseState | null) => CaseState | null)) => void;
  setDraft: (draft: Draft | null, addToHistory?: boolean) => void;
  undoDraft: () => void;
  redoDraft: () => void;
  setFocusedEvidenceId: (id: string | null) => void;
  updateFact: (factKey: string, newValue: string) => void;
  confirmFact: (factKey: string) => void;
  resolveConflict: (factKey: string, chosenValue: string) => void;
  updateContact: (contactId: string, partial: Partial<Contact>) => void;
  setLoading: (loading: boolean, message?: string) => void;
  setEditorActivity: (activity: EditorActivity | null) => void;
  setStatusNotification: (notif: { message: string; type: 'success' | 'info' } | null) => void;
  notifySuccess: (message: string, durationMs?: number) => void;
  setError: (error: ApiError | null, retryAction?: (() => void) | null) => void;
  setActivePhoneTab: (tab: 'capture' | 'document') => void;
  setIsPlayingTTS: (playing: boolean, blockId?: string | null) => void;
  setShowSendModal: (show: boolean) => void;
  setShowNewCaseModal: (show: boolean) => void;
  setShowLangChangeDialog: (dialog: { targetLang: Lang } | null) => void;
  setShowCustomTypeModal: (show: boolean) => void;
  setShowShortcutsModal: (show: boolean) => void;
  setShowProfileModal: (show: boolean) => void;
  updateDraftBlock: (blockId: string, newText: string) => void;
  commitDraftBlockEdit: (blockId: string, newText: string) => void;
  verifyDraftBlock: (blockId: string) => void;
  resetNewCase: () => void;
  closeActiveDraft: () => void;
  saveCurrentDraft: () => boolean;
  openSavedDraft: (savedDoc: SavedDocument) => void;
  deleteSavedDraft: (docId: string) => SavedDocument[];
  rehydrate: () => void;
}

const defaultProfile: UserProfile = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  designation: '',
  organization: '',
};

const defaultPrefs: Prefs = {
  uiLang: 'en-IN',
  dictationLang: 'auto',
  letterLang: 'same',
  tone: { id: 'formal' },
  lastDocType: 'grievance',
};

// Helper to load prefs from localStorage safely
function loadInitialPrefs(): Prefs {
  if (typeof window === 'undefined') return defaultPrefs;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PREFS_KEY);
    if (raw) {
      return { ...defaultPrefs, ...JSON.parse(raw) };
    }
  } catch (e) {
    console.error('Failed to load prefs from localStorage', e);
  }
  return defaultPrefs;
}

function loadInitialProfile(): UserProfile {
  if (typeof window === 'undefined') return defaultProfile;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PROFILE_KEY);
    if (raw) return { ...defaultProfile, ...JSON.parse(raw) };
  } catch (e) {
    console.error('Failed to load profile', e);
  }
  return defaultProfile;
}

function loadInitialTheme(): 'light' | 'dark' | 'system' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_THEME_KEY);
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
  } catch (e) {
    console.error('Failed to load theme', e);
  }
  return 'light';
}

function loadInitialSidebar(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_SIDEBAR_KEY);
    if (saved !== null) return saved === 'true';
    if (window.innerWidth >= 1280 && getSavedDocuments().length > 0) {
      return true;
    }
  } catch (e) {
    console.error('Failed to load sidebar state', e);
  }
  return false;
}

// Helper to load session state safely
function loadInitialSession(): {
  caseState: CaseState | null;
  draft: Draft | null;
  contacts: Contact[];
} {
  if (typeof window === 'undefined') {
    return { caseState: null, draft: null, contacts: [] };
  }
  try {
    // Check if saved documents storage was cleared or has no documents
    const savedDocsRaw = localStorage.getItem('munshi_saved_documents_v4');
    let hasSavedDocs = false;
    if (savedDocsRaw) {
      try {
        const parsedSaved = JSON.parse(savedDocsRaw);
        if (Array.isArray(parsedSaved) && parsedSaved.length > 0) {
          hasSavedDocs = true;
        }
      } catch {
        hasSavedDocs = false;
      }
    }

    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // If saved documents storage was cleared (0 documents), purge any stale session draft
      if (!hasSavedDocs && parsed.draft) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        return { caseState: null, draft: null, contacts: [] };
      }
      return {
        caseState: parsed.caseState || null,
        draft: parsed.draft || null,
        contacts: parsed.contacts || [],
      };
    }
  } catch (e) {
    console.error('Failed to load session from sessionStorage', e);
  }
  return { caseState: null, draft: null, contacts: [] };
}

function loadInitialAccessCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(ACCESS_CODE_KEY);
  } catch {
    return null;
  }
}

export const useMunshiStore = create<MunshiStoreState>((set, get) => {
  return {
    caseState: null,
    draft: null,
    draftHistory: [],
    draftHistoryIndex: -1,
    contacts: [],
    focusedEvidenceId: null,

    prefs: defaultPrefs,
    userProfile: defaultProfile,
    theme: 'light',
    isSidebarExpanded: false,
    accessCode: null,
    isAccessDenied: false,
    isHydrated: false,

    isLoading: false,
    loadingMessage: '',
    editorActivity: null,
    statusNotification: null,
    error: null,
    errorRetryAction: null,
    activePhoneTab: 'capture',
    activeView: 'home',
    editorViewMode: 'single',
    isPlayingTTS: false,
    currentTTSBlockId: null,

    showSendModal: false,
    showNewCaseModal: false,
    showLangChangeDialog: null,
    showCustomTypeModal: false,
    showShortcutsModal: false,
    showProfileModal: false,

    setActiveView: (view) => set({ activeView: view }),
    setEditorViewMode: (mode) => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_VIEW_MODE_KEY, mode);
        } catch (e) {
          console.error('Failed to persist editorViewMode', e);
        }
      }
      set({ editorViewMode: mode });
    },

    toggleSidebar: () =>
      set((state) => {
        const next = !state.isSidebarExpanded;
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(LOCAL_STORAGE_SIDEBAR_KEY, String(next));
          } catch (e) {
            console.error(e);
          }
        }
        return { isSidebarExpanded: next };
      }),

    setSidebarExpanded: (expanded) => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_SIDEBAR_KEY, String(expanded));
        } catch (e) {
          console.error(e);
        }
      }
      set({ isSidebarExpanded: expanded });
    },

    setTheme: (theme) => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_THEME_KEY, theme);
          const isDark =
            theme === 'dark' ||
            (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
          if (isDark) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        } catch (e) {
          console.error(e);
        }
      }
      set({ theme });
    },

    setUserProfile: (profile) =>
      set((state) => {
        const updated = { ...state.userProfile, ...profile };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(LOCAL_STORAGE_PROFILE_KEY, JSON.stringify(updated));
          } catch (e) {
            console.error(e);
          }
        }
        return { userProfile: updated };
      }),

    setShowShortcutsModal: (show) => set({ showShortcutsModal: show }),
    setShowProfileModal: (show) => set({ showProfileModal: show }),

    setAccessCode: (code: string) => {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(ACCESS_CODE_KEY, code);
      }
      set({ accessCode: code, isAccessDenied: false });
    },

    setAccessDenied: (denied: boolean) => set({ isAccessDenied: denied }),

    setPrefs: (partial: Partial<Prefs>) => {
      set((state) => {
        const updated = { ...state.prefs, ...partial };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(LOCAL_STORAGE_PREFS_KEY, JSON.stringify(updated));
          } catch (e) {
            console.error(e);
          }
        }
        return { prefs: updated };
      });
    },

    setCaseState: (updater) => {
      set((state) => {
        const nextCaseState = typeof updater === 'function' ? updater(state.caseState) : updater;
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(
              SESSION_STORAGE_KEY,
              JSON.stringify({
                caseState: nextCaseState,
                draft: state.draft,
                contacts: state.contacts,
              })
            );
          } catch (e) {
            console.error(e);
          }
        }
        return { caseState: nextCaseState };
      });
    },

    setDraft: (newDraft: Draft | null, addToHistory = true) => {
      set((state) => {
        let history = state.draftHistory;
        let index = state.draftHistoryIndex;

        if (newDraft && addToHistory) {
          // Truncate any redo branches
          const trimmed = history.slice(0, index + 1);
          history = [...trimmed, newDraft];
          index = history.length - 1;
        }

        if (newDraft && typeof window !== 'undefined') {
          saveDocument(newDraft, state.caseState);
        }

        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(
              SESSION_STORAGE_KEY,
              JSON.stringify({
                caseState: state.caseState,
                draft: newDraft,
                contacts: state.contacts,
              })
            );
          } catch (e) {
            console.error(e);
          }
        }

        return {
          draft: newDraft,
          draftHistory: history,
          draftHistoryIndex: index,
          ...(newDraft ? { activeView: 'editor' as const } : {}),
        };
      });
    },

    undoDraft: () => {
      const state = get();
      if (state.draftHistoryIndex > 0) {
        const newIndex = state.draftHistoryIndex - 1;
        const prevDraft = state.draftHistory[newIndex];
        set({
          draft: prevDraft,
          draftHistoryIndex: newIndex,
        });
      }
    },

    redoDraft: () => {
      const state = get();
      if (state.draftHistoryIndex < state.draftHistory.length - 1) {
        const newIndex = state.draftHistoryIndex + 1;
        const nextDraft = state.draftHistory[newIndex];
        set({
          draft: nextDraft,
          draftHistoryIndex: newIndex,
        });
      }
    },

    updateDraftBlock: (blockId: string, newText: string) => {
      set((state) => {
        if (!state.draft) return state;

        const updatedBlocks = state.draft.blocks.map((b) =>
          b.id === blockId ? { ...b, text: newText } : b
        );

        const updatedDraft = {
          ...state.draft,
          blocks: updatedBlocks,
        };

        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(
              SESSION_STORAGE_KEY,
              JSON.stringify({
                caseState: state.caseState,
                draft: updatedDraft,
                contacts: state.contacts,
              })
            );
          } catch (e) {
            console.error(e);
          }
        }

        return {
          draft: updatedDraft,
        };
      });
    },

    commitDraftBlockEdit: (blockId: string, newText: string) => {
      const state = get();
      if (!state.draft) return;

      const lastHistoryDraft = state.draftHistory[state.draftHistoryIndex];
      const lastHistoryBlock = lastHistoryDraft?.blocks.find((b) => b.id === blockId);

      if (lastHistoryBlock && lastHistoryBlock.text === newText) {
        // No difference from last history version
        return;
      }

      const updatedBlocks = state.draft.blocks.map((b) =>
        b.id === blockId ? { ...b, text: newText } : b
      );

      const nextVersionDraft: Draft = {
        ...state.draft,
        version: (state.draft.version || 1) + 1,
        blocks: updatedBlocks,
      };

      state.setDraft(nextVersionDraft, true);
      state.notifySuccess(`Saved edit · v${nextVersionDraft.version}`);
    },

    verifyDraftBlock: (blockId: string) => {
      set((state) => {
        if (!state.draft) return state;

        const updatedBlocks = state.draft.blocks.map((b) =>
          b.id === blockId ? { ...b, grounding: 'verified' as const } : b
        );

        const updatedDraft: Draft = {
          ...state.draft,
          blocks: updatedBlocks,
        };

        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(
              SESSION_STORAGE_KEY,
              JSON.stringify({
                caseState: state.caseState,
                draft: updatedDraft,
                contacts: state.contacts,
              })
            );
          } catch (e) {
            console.error(e);
          }
        }

        return { draft: updatedDraft };
      });
    },

    setFocusedEvidenceId: (id: string | null) => set({ focusedEvidenceId: id }),

    updateFact: (factKey: string, newValue: string) => {
      set((state) => {
        if (!state.caseState) return state;
        const updatedFacts = state.caseState.facts.map((f) => {
          if (f.key === factKey) {
            return {
              ...f,
              previousValue: f.value !== newValue ? f.value : f.previousValue,
              value: newValue,
              status: 'corrected' as const,
            };
          }
          return f;
        });

        const nextCaseState: CaseState = {
          ...state.caseState,
          facts: updatedFacts,
        };

        if (typeof window !== 'undefined') {
          sessionStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify({
              caseState: nextCaseState,
              draft: state.draft,
              contacts: state.contacts,
            })
          );
        }

        return { caseState: nextCaseState };
      });
    },

    confirmFact: (factKey: string) => {
      set((state) => {
        if (!state.caseState) return state;
        const updatedFacts = state.caseState.facts.map((f) =>
          f.key === factKey ? { ...f, status: 'confirmed' as const } : f
        );
        const nextCaseState: CaseState = { ...state.caseState, facts: updatedFacts };
        return { caseState: nextCaseState };
      });
    },

    resolveConflict: (factKey: string, chosenValue: string) => {
      set((state) => {
        if (!state.caseState) return state;
        const updatedFacts = state.caseState.facts.map((f) => {
          if (f.key === factKey) {
            return {
              ...f,
              value: chosenValue,
              status: 'confirmed' as const,
              alternatives: undefined,
            };
          }
          return f;
        });
        const nextCaseState: CaseState = { ...state.caseState, facts: updatedFacts };
        return { caseState: nextCaseState };
      });
    },

    updateContact: (contactId: string, partial: Partial<Contact>) => {
      set((state) => {
        const updated = state.contacts.map((c) => (c.id === contactId ? { ...c, ...partial } : c));
        return { contacts: updated };
      });
    },

    setLoading: (loading: boolean, message: string = '') =>
      set((state) => ({
        isLoading: loading,
        loadingMessage: message,
        statusNotification: loading ? null : state.statusNotification,
      })),

    setEditorActivity: (activity) =>
      set((state) => ({
        editorActivity: activity,
        statusNotification: activity ? null : state.statusNotification,
      })),

    setStatusNotification: (notif) => set({ statusNotification: notif }),

    notifySuccess: (message: string, durationMs: number = 3000) => {
      set({
        statusNotification: { message, type: 'success' },
        isLoading: false,
        loadingMessage: '',
        editorActivity: null,
      });
      setTimeout(() => {
        const current = get().statusNotification;
        if (current?.message === message) {
          set({ statusNotification: null });
        }
      }, durationMs);
    },

    setError: (error: ApiError | null, retryAction: (() => void) | null = null) =>
      set({ error, errorRetryAction: error ? retryAction : null }),

    setActivePhoneTab: (tab: 'capture' | 'document') => set({ activePhoneTab: tab }),

    setIsPlayingTTS: (playing: boolean, blockId: string | null = null) =>
      set({ isPlayingTTS: playing, currentTTSBlockId: blockId }),

    setShowSendModal: (show: boolean) => set({ showSendModal: show }),
    setShowNewCaseModal: (show: boolean) => set({ showNewCaseModal: show }),
    setShowLangChangeDialog: (dialog) => set({ showLangChangeDialog: dialog }),
    setShowCustomTypeModal: (show: boolean) => set({ showCustomTypeModal: show }),

    resetNewCase: () => {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
      set({
        caseState: null,
        draft: null,
        draftHistory: [],
        draftHistoryIndex: -1,
        contacts: [],
        focusedEvidenceId: null,
        isLoading: false,
        loadingMessage: '',
        editorActivity: null,
        statusNotification: null,
        error: null,
        errorRetryAction: null,
        activePhoneTab: 'capture',
        activeView: 'home',
        isPlayingTTS: false,
        currentTTSBlockId: null,
        showSendModal: false,
        showNewCaseModal: false,
        showLangChangeDialog: null,
        showCustomTypeModal: false,
      });
    },

    closeActiveDraft: () => {
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } catch (e) {
          console.error(e);
        }
      }
      set({
        caseState: null,
        draft: null,
        draftHistory: [],
        draftHistoryIndex: -1,
        contacts: [],
        focusedEvidenceId: null,
        activeView: 'home',
        isPlayingTTS: false,
        currentTTSBlockId: null,
      });
    },

    saveCurrentDraft: () => {
      const state = get();
      if (!state.draft) return false;
      saveDocument(state.draft, state.caseState);
      return true;
    },

    openSavedDraft: (savedDoc: SavedDocument) => {
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify({
              caseState: savedDoc.caseState || null,
              draft: savedDoc.draft,
              contacts: [],
            })
          );
        } catch (e) {
          console.error(e);
        }
      }
      set({
        draft: savedDoc.draft,
        draftHistory: [savedDoc.draft],
        draftHistoryIndex: 0,
        caseState: savedDoc.caseState || null,
        activeView: 'editor',
      });
    },

    deleteSavedDraft: (docId: string) => {
      const updatedDocs = deleteSavedDocument(docId);
      const state = get();
      if (state.draft?.caseId === docId) {
        get().closeActiveDraft();
      }
      return updatedDocs;
    },

    rehydrate: () => {
      const prefs = loadInitialPrefs();
      const profile = loadInitialProfile();
      const theme = loadInitialTheme();
      const isSidebarExpanded = loadInitialSidebar();
      const session = loadInitialSession();
      const accessCode = loadInitialAccessCode();
      let editorViewMode: 'single' | 'side-by-side' = 'single';
      if (typeof window !== 'undefined') {
        try {
          const savedMode = localStorage.getItem(LOCAL_STORAGE_VIEW_MODE_KEY);
          if (savedMode === 'single' || savedMode === 'side-by-side') {
            editorViewMode = savedMode;
          }
        } catch (e) {
          console.error('Failed to load editorViewMode', e);
        }
      }

      if (typeof window !== 'undefined') {
        const isDark =
          theme === 'dark' ||
          (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        if (isDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }

      set({
        prefs,
        userProfile: profile,
        theme,
        isSidebarExpanded,
        editorViewMode,
        caseState: session.caseState,
        draft: session.draft,
        draftHistory: session.draft ? [session.draft] : [],
        draftHistoryIndex: session.draft ? 0 : -1,
        contacts: session.contacts,
        accessCode,
        isHydrated: true,
        activeView: 'home', // Always land on Home Studio on refresh/page load
      });
    },
  };
});
