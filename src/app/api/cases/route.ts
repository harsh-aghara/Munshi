import { apiHandler } from '@/server/middleware';
import { CreateCaseRequestSchema } from '@/contracts';
import { getCasesRepo } from '@/server/db/cases';

export const runtime = 'nodejs';

export const GET = apiHandler({
  handler: async (_body, ctx, req) => {
    const q = new URL(req.url).searchParams.get('q') || undefined;
    const cases = await getCasesRepo().listCases(ctx.userId, q);
    return Response.json({ cases });
  },
});

export const POST = apiHandler({
  schema: CreateCaseRequestSchema,
  handler: async (body, ctx) => {
    const created = await getCasesRepo().createCase(ctx.userId, body);
    return Response.json(created, { status: 201 });
  },
});
