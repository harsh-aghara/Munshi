/**
 * Draft generation and streaming route (BE-12, BE-13).
 * Streams DraftEvent objects over a ReadableStream in NDJSON format.
 */
import { apiHandler } from '@/server/middleware';
import { DraftRequestSchema, type DraftEvent } from '@/contracts';
import { streamGenerateDraft } from '@/server/draft';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const POST = apiHandler({
  schema: DraftRequestSchema,
  handler: async (body, ctx, req) => {
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          await streamGenerateDraft(
            body,
            (ev) => {
              if (!req.signal.aborted) {
                controller.enqueue(encoder.encode(`${JSON.stringify(ev)}\n`));
              }
            },
            req.signal,
          );
          if (!req.signal.aborted) {
            controller.close();
          }
        } catch (err: unknown) {
          if (req.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
            try {
              controller.close();
            } catch {
              // ignore already closed
            }
            return;
          }
          const errEvent: DraftEvent = {
            type: 'error',
            error: {
              code: 'INTERNAL',
              message: err instanceof Error ? err.message : String(err),
              retryable: true,
              requestId: ctx.requestId,
            },
          };
          controller.enqueue(encoder.encode(`${JSON.stringify(errEvent)}\n`));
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
