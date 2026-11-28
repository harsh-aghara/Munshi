/**
 * Vision status polling route (BE-7).
 * Returns state, progress, markdown per page, extracted fields and contacts.
 */
import { getVisionJob } from '@/server/sarvam/vision';
import { AppError, errorResponse } from '@/server/errors';
import { assertAccessCode, resolveRequestId } from '@/server/middleware';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const requestId = resolveRequestId(req);

  try {
    assertAccessCode(req);

    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      throw new AppError('VALIDATION_FAILED', "Missing 'jobId' query parameter.");
    }

    const job = getVisionJob(jobId);
    if (!job) {
      throw new AppError('VALIDATION_FAILED', `No job found with ID: ${jobId}`);
    }

    return Response.json({
      state: job.state,
      progress: job.progress,
      pages: job.pages,
      markdown: job.markdown,
      fields: job.fields,
      contacts: job.contacts,
      error: job.error,
    });
  } catch (err: unknown) {
    return errorResponse(err, requestId);
  }
}
