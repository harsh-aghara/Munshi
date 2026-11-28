import type { Draft, CaseState } from '@/contracts';

export interface SavedDocument {
  id: string;
  title: string;
  docType: string;
  layout: string;
  lang: string;
  updatedAt: string;
  createdAt: string;
  wordCount: number;
  draft: Draft;
  caseState?: CaseState | null;
  isPinned?: boolean;
}

const STORAGE_KEY = 'munshi_saved_documents_v4';

export function getSavedDocuments(): SavedDocument[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (e) {
    console.error('Failed to load saved documents from localStorage', e);
  }
  return [];
}

export function saveDocument(draft: Draft, caseState?: CaseState | null): SavedDocument {
  const docs = getSavedDocuments();
  const titleBlock = draft.blocks.find(
    (b) => b.role === 'subject' || b.role === 'title' || b.role === 'heading'
  );
  const fallbackTitle = titleBlock?.text?.trim()
    ? titleBlock.text.trim().slice(0, 80)
    : `Untitled ${draft.docType.replace(/_/g, ' ')}`;

  const totalWords = draft.blocks
    .map((b) => b.text || '')
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const existingIndex = docs.findIndex((d) => d.id === draft.caseId);
  const now = new Date().toISOString();

  let savedDoc: SavedDocument;

  if (existingIndex >= 0) {
    savedDoc = {
      ...docs[existingIndex],
      title: fallbackTitle,
      docType: draft.docType,
      layout: draft.layout,
      lang: draft.lang,
      updatedAt: now,
      wordCount: totalWords,
      draft,
      caseState: caseState || docs[existingIndex].caseState,
    };
    docs[existingIndex] = savedDoc;
  } else {
    savedDoc = {
      id: draft.caseId,
      title: fallbackTitle,
      docType: draft.docType,
      layout: draft.layout,
      lang: draft.lang,
      createdAt: now,
      updatedAt: now,
      wordCount: totalWords,
      draft,
      caseState: caseState || null,
    };
    docs.unshift(savedDoc);
  }

  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    } catch (e) {
      console.error('Failed to save document to localStorage', e);
    }
  }

  return savedDoc;
}

export function deleteSavedDocument(id: string): SavedDocument[] {
  const docs = getSavedDocuments().filter((d) => d.id !== id);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    } catch (e) {
      console.error('Failed to delete document from localStorage', e);
    }
  }
  return docs;
}

export function togglePinDocument(id: string): SavedDocument[] {
  const docs = getSavedDocuments().map((d) => {
    if (d.id === id) {
      return { ...d, isPinned: !d.isPinned };
    }
    return d;
  });
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    } catch (e) {
      console.error('Failed to toggle pin document in localStorage', e);
    }
  }
  return docs;
}

export function clearAllSavedDocuments(): void {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to clear saved documents from localStorage', e);
    }
  }
}
