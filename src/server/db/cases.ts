import { and, desc, eq, ilike } from 'drizzle-orm';
import { db } from '@/db';
import { cases } from '@/db/schema';
import type {
  CaseDetail,
  CaseState,
  CaseSummary,
  CreateCaseRequest,
  Draft,
  UpdateCaseRequest,
} from '@/contracts';
import { getDraftTitle, getDraftWordCount } from '@/lib/document-blocks';

export interface CasesRepository {
  listCases(userId: string, query?: string): Promise<CaseSummary[]>;
  getCaseById(userId: string, caseId: string): Promise<CaseDetail | null>;
  createCase(userId: string, input: CreateCaseRequest): Promise<CaseDetail>;
  updateCase(
    userId: string,
    caseId: string,
    input: UpdateCaseRequest,
  ): Promise<CaseDetail | null>;
  deleteCase(userId: string, caseId: string): Promise<boolean>;
}

function deriveTitle(draft: Draft): string {
  const fallback = `Untitled ${draft.docType.replace(/_/g, ' ')}`;
  return getDraftTitle(draft, fallback, 80);
}

type CaseSummaryRow = Pick<
  typeof cases.$inferSelect,
  | 'id'
  | 'title'
  | 'isTitleCustom'
  | 'docType'
  | 'layout'
  | 'lang'
  | 'wordCount'
  | 'isPinned'
  | 'createdAt'
  | 'updatedAt'
>;

function toSummary(row: CaseSummaryRow): CaseSummary {
  return {
    id: row.id,
    title: row.title,
    isTitleCustom: row.isTitleCustom,
    docType: row.docType,
    layout: row.layout as CaseSummary['layout'],
    lang: row.lang,
    wordCount: row.wordCount,
    isPinned: row.isPinned,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toDetail(row: typeof cases.$inferSelect): CaseDetail {
  return {
    ...toSummary(row),
    draft: row.draftJson,
    caseState: row.caseStateJson,
  };
}

const pgCasesRepo: CasesRepository = {
  async listCases(userId, query) {
    const trimmed = query?.trim();
    const whereClause = trimmed
      ? and(eq(cases.userId, userId), ilike(cases.title, `%${trimmed}%`))
      : eq(cases.userId, userId);

    const rows = await db
      .select({
        id: cases.id,
        userId: cases.userId,
        title: cases.title,
        isTitleCustom: cases.isTitleCustom,
        docType: cases.docType,
        layout: cases.layout,
        lang: cases.lang,
        wordCount: cases.wordCount,
        isPinned: cases.isPinned,
        createdAt: cases.createdAt,
        updatedAt: cases.updatedAt,
      })
      .from(cases)
      .where(whereClause)
      .orderBy(desc(cases.isPinned), desc(cases.updatedAt))
      .limit(100);

    return rows.map(toSummary);
  },

  async getCaseById(userId, caseId) {
    const [row] = await db
      .select()
      .from(cases)
      .where(and(eq(cases.id, caseId), eq(cases.userId, userId)))
      .limit(1);

    return row ? toDetail(row) : null;
  },

  async createCase(userId, input) {
    const { draft, caseState = null, title, isPinned = false } = input;
    const resolvedTitle = title?.trim() || deriveTitle(draft);
    const wordCount = getDraftWordCount(draft);

    const [inserted] = await db
      .insert(cases)
      .values({
        userId,
        title: resolvedTitle,
        isTitleCustom: Boolean(title?.trim()),
        docType: draft.docType,
        layout: draft.layout,
        lang: draft.lang,
        wordCount,
        isPinned,
        draftJson: draft,
        caseStateJson: caseState,
      })
      .returning();

    // Ensure embedded caseId inside JSON matches the server-assigned UUID
    const syncedDraft: Draft = { ...inserted.draftJson, caseId: inserted.id };
    const syncedCaseState: CaseState | null = inserted.caseStateJson
      ? { ...inserted.caseStateJson, caseId: inserted.id }
      : null;

    if (
      syncedDraft.caseId !== inserted.draftJson.caseId ||
      (syncedCaseState && syncedCaseState.caseId !== inserted.caseStateJson?.caseId)
    ) {
      const [updated] = await db
        .update(cases)
        .set({ draftJson: syncedDraft, caseStateJson: syncedCaseState })
        .where(and(eq(cases.id, inserted.id), eq(cases.userId, userId)))
        .returning();
      return toDetail(updated);
    }

    return toDetail(inserted);
  },

  async updateCase(userId, caseId, input) {
    const existing = await this.getCaseById(userId, caseId);
    if (!existing) return null;

    const nextDraft = input.draft ? { ...input.draft, caseId } : existing.draft;
    const nextCaseState =
      input.caseState !== undefined
        ? input.caseState
          ? { ...input.caseState, caseId }
          : null
        : existing.caseState ?? null;

    const hasExplicitTitle = Boolean(input.title?.trim());
    const nextIsTitleCustom = hasExplicitTitle ? true : existing.isTitleCustom;
    const nextTitle = hasExplicitTitle
      ? input.title!.trim()
      : existing.isTitleCustom
        ? existing.title
        : deriveTitle(nextDraft);

    const [updated] = await db
      .update(cases)
      .set({
        title: nextTitle,
        isTitleCustom: nextIsTitleCustom,
        docType: nextDraft.docType,
        layout: nextDraft.layout,
        lang: nextDraft.lang,
        wordCount: getDraftWordCount(nextDraft),
        isPinned: input.isPinned ?? existing.isPinned,
        draftJson: nextDraft,
        caseStateJson: nextCaseState,
        updatedAt: new Date(),
      })
      .where(and(eq(cases.id, caseId), eq(cases.userId, userId)))
      .returning();

    return updated ? toDetail(updated) : null;
  },

  async deleteCase(userId, caseId) {
    const deleted = await db
      .delete(cases)
      .where(and(eq(cases.id, caseId), eq(cases.userId, userId)))
      .returning({ id: cases.id });

    return deleted.length > 0;
  },
};

let overrideRepo: CasesRepository | null = null;

export function setCasesRepoForTesting(repo: CasesRepository | null): void {
  overrideRepo = repo;
}

export function getCasesRepo(): CasesRepository {
  return overrideRepo ?? pgCasesRepo;
}
