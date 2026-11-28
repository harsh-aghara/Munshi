import type { ApiError } from '@/contracts';
import { AppError } from './errors';

function toStreamApiError(err: unknown, requestId: string): ApiError {
  if (err instanceof AppError) {
    return {
      code: err.code,
      message: err.message,
      retryable: err.retryable,
      requestId,
    };
  }
  return {
    code: 'INTERNAL',
    message: err instanceof Error ? err.message : String(err),
    retryable: true,
    requestId,
  };
}

/**
 * Wraps an NDJSON producer in a streaming HTTP response with consistent abort and error framing.
 */
export function createNdjsonStreamResponse<T>(
  requestId: string,
  signal: AbortSignal,
  producer: (emit: (event: T) => void) => Promise<void>,
): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: T) => {
        if (!signal.aborted) {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        }
      };

      try {
        await producer(emit);
        if (!signal.aborted) {
          controller.close();
        }
      } catch (err: unknown) {
        if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
          try {
            controller.close();
          } catch {
            // Ignore already-closed stream controller
          }
          return;
        }
        controller.enqueue(
          encoder.encode(
            `${JSON.stringify({ type: 'error', error: toStreamApiError(err, requestId) })}\n`,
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
      'X-Request-Id': requestId,
    },
  });
}
