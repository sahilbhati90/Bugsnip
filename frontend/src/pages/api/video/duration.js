export const prerender = false;

import { getVideoDuration } from '../../../../server-tools/services/videoToGif.service.js';
import { validateVideoFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

export async function POST({ request }) {
  const startTime = Date.now();
  console.log(`\n[API /api/video/duration] Incoming request received at ${new Date().toISOString()}`);

  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      console.warn('[API /api/video/duration] Rejected invalid Content-Type:', contentType);
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');

    console.log(`[API /api/video/duration] File: "${file?.name || 'none'}", size: ${file?.size || 0} bytes`);

    const validation = validateVideoFile(file, { maxSizeMB: 100 });
    if (!validation.valid) {
      console.warn('[API /api/video/duration] File validation failed:', validation.error);
      return formatErrorResponse(validation.error, 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    console.log(`[API /api/video/duration] Calling getVideoDuration service...`);
    const duration = await getVideoDuration(inputBuffer);
    const elapsed = Date.now() - startTime;

    console.log(`[API /api/video/duration] Extracted duration: ${duration.toFixed(2)}s in ${elapsed}ms`);

    return new Response(JSON.stringify({ duration }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[API /api/video/duration ERROR] Failed after ${elapsed}ms:`, {
      message: error?.message || String(error),
      code: error?.code,
      statusCode: error?.statusCode || 500,
    });
    return formatErrorResponse(error, error?.statusCode || 500);
  }
}
