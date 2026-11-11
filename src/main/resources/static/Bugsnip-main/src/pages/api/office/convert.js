export const prerender = false;

import { convertDocument } from '../../../../server-tools/services/officeConvert.service.js';
import { validateOfficeFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

export async function POST({ request }) {
  const startTime = Date.now();
  console.log(`\n[API /api/office/convert] Incoming request received at ${new Date().toISOString()}`);

  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      console.warn('[API /api/office/convert] Rejected invalid Content-Type:', contentType);
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const direction = String(formData.get('direction') || '').toLowerCase();

    console.log(`[API /api/office/convert] Parameters - direction: "${direction}", filename: "${file?.name || 'none'}", size: ${file?.size || 0} bytes`);

    if (direction !== 'pdf-to-word' && direction !== 'word-to-pdf') {
      console.warn('[API /api/office/convert] Invalid direction specified:', direction);
      return formatErrorResponse('Invalid conversion direction. Must be "pdf-to-word" or "word-to-pdf".', 400);
    }

    const validation = validateOfficeFile(file, direction, { maxSizeMB: 20 });
    if (!validation.valid) {
      console.warn('[API /api/office/convert] File validation failed:', validation.error);
      return formatErrorResponse(validation.error, 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    console.log(`[API /api/office/convert] Calling convertDocument service...`);
    const convertedBuffer = await convertDocument(inputBuffer, direction);
    const duration = Date.now() - startTime;

    console.log(`[API /api/office/convert] Conversion successful in ${duration}ms. Output buffer size: ${convertedBuffer.length} bytes`);

    const isPdfToWord = direction === 'pdf-to-word';
    const targetExt = isPdfToWord ? 'docx' : 'pdf';
    const targetMime = isPdfToWord
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/pdf';

    const originalName = (file.name || 'document').replace(/\.(pdf|docx|doc)$/i, '');

    return new Response(convertedBuffer, {
      status: 200,
      headers: {
        'Content-Type': targetMime,
        'Content-Disposition': `attachment; filename="${originalName}-converted.${targetExt}"`,
        'Access-Control-Expose-Headers': 'Content-Disposition',
      },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[API /api/office/convert ERROR] Failed after ${duration}ms:`, {
      message: error?.message || String(error),
      code: error?.code,
      statusCode: error?.statusCode || 500,
      stack: error?.stack,
    });
    return formatErrorResponse(error, error?.statusCode || 500);
  }
}
