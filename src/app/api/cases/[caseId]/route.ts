import { z } from 'zod';
import { apiHandler } from '@/server/middleware';
import { UpdateCaseRequestSchema, type ApiError } from '@/contracts';
import { getCasesRepo } from '@/server/db/cases';

export const runtime = 'nodejs';

const UuidSchema = z.string().uuid();

function extractCaseId(req: Request): string | null {
  const parts = new URL(req.url).pathname.split('/').filter(Boolean);
  const candidate = parts[parts.length - 1] || '';
  return UuidSchema.safeParse(candidate).success ? candidate : null;
}

function notFoundResponse(requestId: string): Response {
  const body: ApiError = {
    code: 'VALIDATION_FAILED',
    message: 'Case not found.',
    retryable: false,
    requestId,
  };
  return Response.json(body, { status: 404 });
}

export const GET = apiHandler({
  handler: async (_body, ctx, req) => {
    const caseId = extractCaseId(req);
    if (!caseId) return notFoundResponse(ctx.requestId);

    const found = await getCasesRepo().getCaseById(ctx.userId, caseId);
    if (!found) return notFoundResponse(ctx.requestId);

    return Response.json(found);
  },
});

export const PATCH = apiHandler({
  schema: UpdateCaseRequestSchema,
  handler: async (body, ctx, req) => {
    const caseId = extractCaseId(req);
    if (!caseId) return notFoundResponse(ctx.requestId);

    const updated = await getCasesRepo().updateCase(ctx.userId, caseId, body);
    if (!updated) return notFoundResponse(ctx.requestId);

    return Response.json(updated);
  },
});

export const DELETE = apiHandler({
  handler: async (_body, ctx, req) => {
    const caseId = extractCaseId(req);
    if (!caseId) return notFoundResponse(ctx.requestId);

    const deleted = await getCasesRepo().deleteCase(ctx.userId, caseId);
    if (!deleted) return notFoundResponse(ctx.requestId);

    return Response.json({ ok: true });
  },
});
