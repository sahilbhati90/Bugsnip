export const prerender = false;

import { convertPngToSvg } from '../../../../server-tools/services/svgPngConvert.service.js';
import { validatePngFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

export async function POST({ request }) {
  const startTime = Date.now();
  console.log(`\n[API /api/image/png-to-svg] Incoming request received at ${new Date().toISOString()}`);

  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      console.warn('[API /api/image/png-to-svg] Rejected invalid Content-Type:', contentType);
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const thresholdParam = formData.get('threshold');
    const colorParam = formData.get('color');

    console.log(`[API /api/image/png-to-svg] File: "${file?.name || 'none'}", size: ${file?.size || 0} bytes, threshold: ${thresholdParam}, color: ${colorParam}`);

    const validation = validatePngFile(file, { maxSizeMB: 20 });
    if (!validation.valid) {
      console.warn('[API /api/image/png-to-svg] File validation failed:', validation.error);
      return formatErrorResponse(validation.error, 400);
    }

    const options = {};
    if (thresholdParam !== null && thresholdParam !== undefined && thresholdParam !== '') {
      const t = parseInt(thresholdParam, 10);
      if (!isNaN(t)) options.threshold = t;
    }
    if (colorParam && typeof colorParam === 'string' && colorParam.trim()) {
      options.color = colorParam.trim();
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    console.log(`[API /api/image/png-to-svg] Calling convertPngToSvg service...`);
    const svgMarkup = await convertPngToSvg(inputBuffer, options);
    const elapsed = Date.now() - startTime;

    console.log(`[API /api/image/png-to-svg] Tracing successful in ${elapsed}ms. SVG markup length: ${svgMarkup.length} chars`);

    const originalBaseName = (file.name || 'image').replace(/\.[^/.]+$/, '');
    const outputFileName = `${originalBaseName}.svg`;

    return new Response(svgMarkup, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Content-Disposition': `attachment; filename="${outputFileName}"`,
        'Access-Control-Expose-Headers': 'Content-Disposition',
      },
    });
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`[API /api/image/png-to-svg ERROR] Failed after ${elapsed}ms:`, {
      message: error?.message || String(error),
      code: error?.code,
      statusCode: error?.statusCode || 500,
    });
    return formatErrorResponse(error, error?.statusCode || 500);
  }
}
