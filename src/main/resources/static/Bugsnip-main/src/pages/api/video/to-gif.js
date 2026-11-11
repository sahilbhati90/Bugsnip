export const prerender = false;

import { convertVideoToGif } from '../../../../server-tools/services/videoToGif.service.js';
import { validateVideoFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

export async function POST({ request }) {
  const startTime = Date.now();
  console.log(`\n[API /api/video/to-gif] Incoming request received at ${new Date().toISOString()}`);

  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      console.warn('[API /api/video/to-gif] Rejected invalid Content-Type:', contentType);
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const startParam = formData.get('startTime');
    const endParam = formData.get('endTime');
    const fpsParam = formData.get('fps');
    const widthParam = formData.get('width');

    console.log(`[API /api/video/to-gif] Parameters - file: "${file?.name || 'none'}", start: ${startParam}, end: ${endParam}, fps: ${fpsParam}, width: ${widthParam}`);

    const validation = validateVideoFile(file, { maxSizeMB: 100 });
    if (!validation.valid) {
      console.warn('[API /api/video/to-gif] File validation failed:', validation.error);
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

    const fps = parseInt(fpsParam, 10) || 12;
    const width = parseInt(widthParam, 10) || 480;

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    console.log(`[API /api/video/to-gif] Calling convertVideoToGif service (${start}s to ${end}s, ${fps}fps, ${width}px)...`);
    const gifBuffer = await convertVideoToGif(inputBuffer, {
      startTime: start,
      endTime: end,
      fps,
      width,
    });

    const elapsed = Date.now() - startTime;
    console.log(`[API /api/video/to-gif] GIF conversion successful in ${elapsed}ms. Output buffer: ${gifBuffer.length} bytes`);

    const originalBaseName = (file.name || 'animation').replace(/\.[^/.]+$/, '');
    const outputFileName = `${originalBaseName}.gif`;

    return new Response(gifBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'image/gif',
        'Content-Disposition': `attachment; filename="${outputFileName}"`,
        'Access-Control-Expose-Headers': 'Content-Disposition',
      },
    });
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[API /api/video/to-gif ERROR] Failed after ${elapsed}ms:`, {
      message: error?.message || String(error),
      code: error?.code,
      statusCode: error?.statusCode || 500,
    });
    return formatErrorResponse(error, error?.statusCode || 500);
  }
}
