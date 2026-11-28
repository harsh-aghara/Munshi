import { apiHandler } from '@/server/middleware';
import { UpdateProfileRequestSchema } from '@/contracts';
import { getProfileRepo } from '@/server/db/profile';

export const runtime = 'nodejs';

export const GET = apiHandler({
  handler: async (_body, ctx) => {
    const profile = await getProfileRepo().getProfile(ctx.userId);
    return Response.json(profile);
  },
});

export const PATCH = apiHandler({
  schema: UpdateProfileRequestSchema,
  handler: async (body, ctx) => {
    const updated = await getProfileRepo().updateProfile(ctx.userId, body);
    return Response.json(updated);
  },
});
