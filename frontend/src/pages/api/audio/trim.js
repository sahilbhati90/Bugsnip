export const prerender = false;

import { trimAudio } from '../../../../server-tools/services/audioTrim.service.js';
import { validateAudioFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

const MIME_MAP = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  aac: 'audio/aac',
};

export async function POST({ request }) {
  const startTime = Date.now();
  console.log(`\n[API /api/audio/trim] Incoming request received at ${new Date().toISOString()}`);

  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      console.warn('[API /api/audio/trim] Rejected invalid Content-Type:', contentType);
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const startParam = formData.get('startTime');
    const endParam = formData.get('endTime');
    const formatParam = String(formData.get('format') || 'mp3').toLowerCase();

    console.log(`[API /api/audio/trim] Parameters - file: "${file?.name || 'none'}", startTime: ${startParam}, endTime: ${endParam}, format: ${formatParam}`);

    const validation = validateAudioFile(file, { maxSizeMB: 50 });
    if (!validation.valid) {
      console.warn('[API /api/audio/trim] File validation failed:', validation.error);
      return formatErrorResponse(validation.error, 400);
    }

    const start = parseFloat(startParam);
    const end = parseFloat(endParam);

    if (isNaN(start) || isNaN(end)) {
      return formatErrorResponse('Start time and end time must be valid numbers.', 400);
    }

    if (start < 0 || start >= end) {
      return formatErrorResponse('Invalid time range: start time must be >= 0 and strictly less than end time.', 400);
    }

    const format = ['mp3', 'wav', 'aac'].includes(formatParam) ? formatParam : 'mp3';

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    console.log(`[API /api/audio/trim] Calling trimAudio service (${start}s to ${end}s, ${format})...`);
    const trimmedBuffer = await trimAudio(inputBuffer, start, end, format);
    const elapsed = Date.now() - startTime;

    console.log(`[API /api/audio/trim] Trim successful in ${elapsed}ms. Output buffer: ${trimmedBuffer.length} bytes`);

    const originalBaseName = (file.name || 'audio').replace(/\.[^/.]+$/, '');
    const outputFileName = `${originalBaseName}-trimmed.${format}`;
    const targetMime = MIME_MAP[format] || 'audio/mpeg';

    return new Response(trimmedBuffer, {
      status: 200,
      headers: {
        'Content-Type': targetMime,
        'Content-Disposition': `attachment; filename="${outputFileName}"`,
        'Access-Control-Expose-Headers': 'Content-Disposition',
      },
    });
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[API /api/audio/trim ERROR] Failed after ${elapsed}ms:`, {
      message: error?.message || String(error),
      code: error?.code,
      statusCode: error?.statusCode || 500,
    });
    return formatErrorResponse(error, error?.statusCode || 500);
  }
}
