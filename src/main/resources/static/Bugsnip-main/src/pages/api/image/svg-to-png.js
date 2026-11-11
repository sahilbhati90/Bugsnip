export const prerender = false;

import { convertSvgToPng } from '../../../../server-tools/services/svgPngConvert.service.js';
import { validateSvgFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

export async function POST({ request }) {
  const startTime = Date.now();
  console.log(`\n[API /api/image/svg-to-png] Incoming request received at ${new Date().toISOString()}`);

  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      console.warn('[API /api/image/svg-to-png] Rejected invalid Content-Type:', contentType);
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const widthParam = formData.get('width');
    const heightParam = formData.get('height');

    console.log(`[API /api/image/svg-to-png] File: "${file?.name || 'none'}", size: ${file?.size || 0} bytes, width: ${widthParam}, height: ${heightParam}`);

    const validation = validateSvgFile(file, { maxSizeMB: 15 });
    if (!validation.valid) {
      console.warn('[API /api/image/svg-to-png] File validation failed:', validation.error);
      return formatErrorResponse(validation.error, 400);
    }

    const width = widthParam ? parseInt(widthParam, 10) : undefined;
    const height = heightParam ? parseInt(heightParam, 10) : undefined;

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    console.log(`[API /api/image/svg-to-png] Calling convertSvgToPng service...`);
    const pngBuffer = await convertSvgToPng(inputBuffer, width, height);
    const elapsed = Date.now() - startTime;

    console.log(`[API /api/image/svg-to-png] Conversion successful in ${elapsed}ms. PNG size: ${pngBuffer.length} bytes`);

    const originalBaseName = (file.name || 'image').replace(/\.[^/.]+$/, '');
    const outputFileName = `${originalBaseName}.png`;

    return new Response(pngBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="${outputFileName}"`,
        'Access-Control-Expose-Headers': 'Content-Disposition',
      },
    });
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[API /api/image/svg-to-png ERROR] Failed after ${elapsed}ms:`, {
      message: error?.message || String(error),
      code: error?.code,
      statusCode: error?.statusCode || 500,
    });
    return formatErrorResponse(error, error?.statusCode || 500);
  }
}
