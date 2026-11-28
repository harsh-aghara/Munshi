/**
 * Translation route (BE-15).
 * Translates draft block by block, verifying identifier preservation and keeping disclaimer.
 */
import { apiHandler } from '@/server/middleware';
import { TranslateRequestSchema } from '@/contracts';
import { translateDraft } from '@/server/sarvam/translate';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const POST = apiHandler({
  schema: TranslateRequestSchema,
  handler: async (body, ctx, req) => {
    const accept = req.headers.get('accept') || '';
    if (!accept.includes('application/x-ndjson')) {
      const translated = await translateDraft(body.draft, body.targetLang, {
        signal: req.signal,
      });
      return Response.json(translated);
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const translated = await translateDraft(body.draft, body.targetLang, {
            signal: req.signal,
            onBlock: (block) => {
              if (!req.signal.aborted) {
                controller.enqueue(
                  encoder.encode(`${JSON.stringify({ type: 'block', block })}\n`),
                );
              }
            },
          });
          if (!req.signal.aborted) {
            controller.enqueue(
              encoder.encode(`${JSON.stringify({ type: 'done', draft: translated })}\n`),
            );
            controller.close();
          }
        } catch (err: unknown) {
          if (req.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
            try {
              controller.close();
            } catch {
              // ignore
            }
            return;
          }
          controller.enqueue(
            encoder.encode(
              `${JSON.stringify({
                type: 'error',
                error: {
                  code: 'INTERNAL',
                  message: err instanceof Error ? err.message : String(err),
                  retryable: true,
                  requestId: ctx.requestId,
                },
              })}\n`,
            ),
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache, no-transform',
        'X-Request-Id': ctx.requestId,
      },
    });
  },
});
