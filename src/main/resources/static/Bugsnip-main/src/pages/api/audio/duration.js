export const prerender = false;

import { getAudioDuration } from '../../../../server-tools/services/audioTrim.service.js';
import { validateAudioFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

export async function POST({ request }) {
  const startTime = Date.now();
  console.log(`\n[API /api/audio/duration] Incoming request received at ${new Date().toISOString()}`);

  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      console.warn('[API /api/audio/duration] Rejected invalid Content-Type:', contentType);
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');

    console.log(`[API /api/audio/duration] File: "${file?.name || 'none'}", size: ${file?.size || 0} bytes`);

    const validation = validateAudioFile(file, { maxSizeMB: 50 });
    if (!validation.valid) {
      console.warn('[API /api/audio/duration] File validation failed:', validation.error);
      return formatErrorResponse(validation.error, 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    console.log(`[API /api/audio/duration] Calling getAudioDuration service...`);
    const duration = await getAudioDuration(inputBuffer);
    const elapsed = Date.now() - startTime;

    console.log(`[API /api/audio/duration] Extracted duration: ${duration.toFixed(2)}s in ${elapsed}ms`);

    return new Response(JSON.stringify({ duration }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[API /api/audio/duration ERROR] Failed after ${elapsed}ms:`, {
      message: error?.message || String(error),
      code: error?.code,
      statusCode: error?.statusCode || 500,
    });
    return formatErrorResponse(error, error?.statusCode || 500);
  }
}
