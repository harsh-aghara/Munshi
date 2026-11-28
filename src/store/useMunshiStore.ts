import { create } from 'zustand';
import {
  saveDocument,
  getSavedDocuments,
  deleteSavedDocument,
  type SavedDocument,
} from '@/lib/documents-storage';
import type {
  CaseState,
  Draft,
  Contact,
  Prefs,
  ApiError,
  Lang,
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

type ThemeMode = 'light' | 'dark' | 'system';

interface PersistedSession {
  caseState: CaseState | null;
  draft: Draft | null;
  contacts: Contact[];
}

export interface MunshiStoreState {
  caseState: CaseState | null;
  draft: Draft | null;
  draftHistory: Draft[];
  draftHistoryIndex: number;
  contacts: Contact[];
  focusedEvidenceId: string | null;
  lastSavedAt: Date | null;

  prefs: Prefs;
  userProfile: UserProfile;
  theme: ThemeMode;
  isSidebarExpanded: boolean;

  accessCode: string | null;
  isAccessDenied: boolean;
  isHydrated: boolean;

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

  showSendModal: boolean;
  showLangChangeDialog: { targetLang: Lang } | null;
  showCustomTypeModal: boolean;
  showShortcutsModal: boolean;
  showProfileModal: boolean;

  setActiveView: (view: MunshiStoreState['activeView']) => void;
  setEditorViewMode: (mode: 'single' | 'side-by-side') => void;
  toggleSidebar: () => void;
  setSidebarExpanded: (expanded: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setUserProfile: (profile: Partial<UserProfile>) => void;
  setAccessCode: (code: string) => void;
  setAccessDenied: (denied: boolean) => void;
  setPrefs: (partial: Partial<Prefs>) => void;
  setCaseState: (
    state: CaseState | null | ((prev: CaseState | null) => CaseState | null),
  ) => void;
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

function readStorageItem(key: string, storage: 'local' | 'session' = 'local'): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (storage === 'session' ? sessionStorage : localStorage).getItem(key);
  } catch (err) {
    console.error(`Failed to read ${key}`, err);
    return null;
  }
}

function writeStorageItem(key: string, value: string, storage: 'local' | 'session' = 'local'): void {
  if (typeof window === 'undefined') return;
  try {
    (storage === 'session' ? sessionStorage : localStorage).setItem(key, value);
  } catch (err) {
    console.error(`Failed to write ${key}`, err);
  }
}

function readStorageJson<T>(key: string, storage: 'local' | 'session' = 'local'): Partial<T> | null {
  const raw = readStorageItem(key, storage);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Partial<T>;
  } catch (err) {
    console.error(`Failed to parse ${key}`, err);
    return null;
  }
}

function persistSession(session: PersistedSession): void {
  writeStorageItem(SESSION_STORAGE_KEY, JSON.stringify(session), 'session');
}

function clearSession(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (err) {
    console.error('Failed to clear sessionStorage', err);
  }
}

function applyThemeClass(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', isDark);
  } catch (err) {
    console.error('Failed to apply theme', err);
  }
}

function loadInitialTheme(): ThemeMode {
  const saved = readStorageItem(LOCAL_STORAGE_THEME_KEY);
  if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
  return 'light';
}

function loadInitialSidebar(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = readStorageItem(LOCAL_STORAGE_SIDEBAR_KEY);
  if (saved !== null) return saved === 'true';
  return window.innerWidth >= 1280 && getSavedDocuments().length > 0;
}

function loadInitialSession(): PersistedSession {
  const empty: PersistedSession = { caseState: null, draft: null, contacts: [] };
  if (typeof window === 'undefined') return empty;

  const hasSavedDocs = getSavedDocuments().length > 0;
  const parsed = readStorageJson<PersistedSession>(SESSION_STORAGE_KEY, 'session');
  if (!parsed) return empty;

  // Purge stale session draft if all saved documents were cleared
  if (!hasSavedDocs && parsed.draft) {
    clearSession();
    return empty;
  }

  return {
    caseState: parsed.caseState || null,
    draft: parsed.draft || null,
    contacts: parsed.contacts || [],
  };
}

export const useMunshiStore = create<MunshiStoreState>((set, get) => ({
  caseState: null,
  draft: null,
  draftHistory: [],
  draftHistoryIndex: -1,
  contacts: [],
  focusedEvidenceId: null,
  lastSavedAt: null,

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
  showLangChangeDialog: null,
  showCustomTypeModal: false,
  showShortcutsModal: false,
  showProfileModal: false,

  setActiveView: (view) => set({ activeView: view }),

  setEditorViewMode: (mode) => {
    writeStorageItem(LOCAL_STORAGE_VIEW_MODE_KEY, mode);
    set({ editorViewMode: mode });
  },

  toggleSidebar: () =>
    set((state) => {
      const next = !state.isSidebarExpanded;
      writeStorageItem(LOCAL_STORAGE_SIDEBAR_KEY, String(next));
      return { isSidebarExpanded: next };
    }),

  setSidebarExpanded: (expanded) => {
    writeStorageItem(LOCAL_STORAGE_SIDEBAR_KEY, String(expanded));
    set({ isSidebarExpanded: expanded });
  },

  setTheme: (theme) => {
    writeStorageItem(LOCAL_STORAGE_THEME_KEY, theme);
    applyThemeClass(theme);
    set({ theme });
  },

  setUserProfile: (profile) =>
    set((state) => {
      const updated = { ...state.userProfile, ...profile };
      writeStorageItem(LOCAL_STORAGE_PROFILE_KEY, JSON.stringify(updated));
      return { userProfile: updated };
    }),

  setShowShortcutsModal: (show) => set({ showShortcutsModal: show }),
  setShowProfileModal: (show) => set({ showProfileModal: show }),

  setAccessCode: (code) => {
    writeStorageItem(ACCESS_CODE_KEY, code, 'session');
    set({ accessCode: code, isAccessDenied: false });
  },

  setAccessDenied: (denied) => set({ isAccessDenied: denied }),

  setPrefs: (partial) =>
    set((state) => {
      const updated = { ...state.prefs, ...partial };
      writeStorageItem(LOCAL_STORAGE_PREFS_KEY, JSON.stringify(updated));
      return { prefs: updated };
    }),

  setCaseState: (updater) =>
    set((state) => {
      const nextCaseState = typeof updater === 'function' ? updater(state.caseState) : updater;
      persistSession({ caseState: nextCaseState, draft: state.draft, contacts: state.contacts });
      return { caseState: nextCaseState };
    }),

  setDraft: (newDraft, addToHistory = true) =>
    set((state) => {
      let history = state.draftHistory;
      let index = state.draftHistoryIndex;

      if (newDraft && addToHistory) {
        history = [...history.slice(0, index + 1), newDraft];
        index = history.length - 1;
      }

      let lastSavedAt = state.lastSavedAt;
      if (newDraft && typeof window !== 'undefined') {
        saveDocument(newDraft, state.caseState);
        lastSavedAt = new Date();
      }

      persistSession({ caseState: state.caseState, draft: newDraft, contacts: state.contacts });

      return {
        draft: newDraft,
        draftHistory: history,
        draftHistoryIndex: index,
        lastSavedAt,
        ...(newDraft ? { activeView: 'editor' as const } : {}),
      };
    }),

  undoDraft: () => {
    const state = get();
    if (state.draftHistoryIndex <= 0) return;
    const newIndex = state.draftHistoryIndex - 1;
    set({
      draft: state.draftHistory[newIndex],
      draftHistoryIndex: newIndex,
    });
  },

  redoDraft: () => {
    const state = get();
    if (state.draftHistoryIndex >= state.draftHistory.length - 1) return;
    const newIndex = state.draftHistoryIndex + 1;
    set({
      draft: state.draftHistory[newIndex],
      draftHistoryIndex: newIndex,
    });
  },

  updateDraftBlock: (blockId, newText) =>
    set((state) => {
      if (!state.draft) return state;
      const updatedDraft: Draft = {
        ...state.draft,
        blocks: state.draft.blocks.map((b) =>
          b.id === blockId ? { ...b, text: newText } : b,
        ),
      };
      persistSession({ caseState: state.caseState, draft: updatedDraft, contacts: state.contacts });
      return { draft: updatedDraft };
    }),

  commitDraftBlockEdit: (blockId, newText) => {
    const state = get();
    if (!state.draft) return;

    const lastHistoryDraft = state.draftHistory[state.draftHistoryIndex];
    const lastHistoryBlock = lastHistoryDraft?.blocks.find((b) => b.id === blockId);
    if (lastHistoryBlock && lastHistoryBlock.text === newText) {
      return;
    }

    const nextVersionDraft: Draft = {
      ...state.draft,
      version: (state.draft.version || 1) + 1,
      blocks: state.draft.blocks.map((b) =>
        b.id === blockId ? { ...b, text: newText } : b,
      ),
    };

    state.setDraft(nextVersionDraft, true);
    state.notifySuccess(`Saved edit · v${nextVersionDraft.version}`);
  },

  verifyDraftBlock: (blockId) =>
    set((state) => {
      if (!state.draft) return state;
      const updatedDraft: Draft = {
        ...state.draft,
        blocks: state.draft.blocks.map((b) =>
          b.id === blockId ? { ...b, grounding: 'verified' as const } : b,
        ),
      };
      persistSession({ caseState: state.caseState, draft: updatedDraft, contacts: state.contacts });
      return { draft: updatedDraft };
    }),

  setFocusedEvidenceId: (id) => set({ focusedEvidenceId: id }),

  updateFact: (factKey, newValue) =>
    set((state) => {
      if (!state.caseState) return state;
      const nextCaseState: CaseState = {
        ...state.caseState,
        facts: state.caseState.facts.map((f) =>
          f.key === factKey
            ? {
                ...f,
                previousValue: f.value !== newValue ? f.value : f.previousValue,
                value: newValue,
                status: 'corrected' as const,
              }
            : f,
        ),
      };
      persistSession({ caseState: nextCaseState, draft: state.draft, contacts: state.contacts });
      return { caseState: nextCaseState };
    }),

  confirmFact: (factKey) =>
    set((state) => {
      if (!state.caseState) return state;
      return {
        caseState: {
          ...state.caseState,
          facts: state.caseState.facts.map((f) =>
            f.key === factKey ? { ...f, status: 'confirmed' as const } : f,
          ),
        },
      };
    }),

  resolveConflict: (factKey, chosenValue) =>
    set((state) => {
      if (!state.caseState) return state;
      return {
        caseState: {
          ...state.caseState,
          facts: state.caseState.facts.map((f) =>
            f.key === factKey
              ? {
                  ...f,
                  value: chosenValue,
                  status: 'confirmed' as const,
                  alternatives: undefined,
                }
              : f,
          ),
        },
      };
    }),

  updateContact: (contactId, partial) =>
    set((state) => ({
      contacts: state.contacts.map((c) => (c.id === contactId ? { ...c, ...partial } : c)),
    })),

  setLoading: (loading, message = '') =>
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

  notifySuccess: (message, durationMs = 3000) => {
    set({
      statusNotification: { message, type: 'success' },
      isLoading: false,
      loadingMessage: '',
      editorActivity: null,
    });
    setTimeout(() => {
      if (get().statusNotification?.message === message) {
        set({ statusNotification: null });
      }
    }, durationMs);
  },

  setError: (error, retryAction = null) =>
    set({ error, errorRetryAction: error ? retryAction : null }),

  setActivePhoneTab: (tab) => set({ activePhoneTab: tab }),

  setIsPlayingTTS: (playing, blockId = null) =>
    set({ isPlayingTTS: playing, currentTTSBlockId: blockId }),

  setShowSendModal: (show) => set({ showSendModal: show }),
  setShowLangChangeDialog: (dialog) => set({ showLangChangeDialog: dialog }),
  setShowCustomTypeModal: (show) => set({ showCustomTypeModal: show }),

  resetNewCase: () => {
    clearSession();
    set({
      caseState: null,
      draft: null,
      draftHistory: [],
      draftHistoryIndex: -1,
      contacts: [],
      focusedEvidenceId: null,
      lastSavedAt: null,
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
      showLangChangeDialog: null,
      showCustomTypeModal: false,
    });
  },

  closeActiveDraft: () => {
    clearSession();
    set({
      caseState: null,
      draft: null,
      draftHistory: [],
      draftHistoryIndex: -1,
      contacts: [],
      focusedEvidenceId: null,
      lastSavedAt: null,
      activeView: 'home',
      isPlayingTTS: false,
      currentTTSBlockId: null,
    });
  },

  saveCurrentDraft: () => {
    const state = get();
    if (!state.draft) return false;
    saveDocument(state.draft, state.caseState);
    set({ lastSavedAt: new Date() });
    return true;
  },

  openSavedDraft: (savedDoc) => {
    const caseState = savedDoc.caseState || null;
    persistSession({ caseState, draft: savedDoc.draft, contacts: [] });
    set({
      draft: savedDoc.draft,
      draftHistory: [savedDoc.draft],
      draftHistoryIndex: 0,
      caseState,
      lastSavedAt: savedDoc.updatedAt ? new Date(savedDoc.updatedAt) : null,
      activeView: 'editor',
    });
  },

  deleteSavedDraft: (docId) => {
    const updatedDocs = deleteSavedDocument(docId);
    if (get().draft?.caseId === docId) {
      get().closeActiveDraft();
    }
    return updatedDocs;
  },

  rehydrate: () => {
    const prefs = { ...defaultPrefs, ...readStorageJson<Prefs>(LOCAL_STORAGE_PREFS_KEY) };
    const userProfile = {
      ...defaultProfile,
      ...readStorageJson<UserProfile>(LOCAL_STORAGE_PROFILE_KEY),
    };
    const theme = loadInitialTheme();
    const isSidebarExpanded = loadInitialSidebar();
    const session = loadInitialSession();
    const accessCode = readStorageItem(ACCESS_CODE_KEY, 'session');
    const savedMode = readStorageItem(LOCAL_STORAGE_VIEW_MODE_KEY);
    const editorViewMode: 'single' | 'side-by-side' =
      savedMode === 'side-by-side' ? 'side-by-side' : 'single';

    applyThemeClass(theme);

    set({
      prefs,
      userProfile,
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
      activeView: 'home',
    });
  },
}));
