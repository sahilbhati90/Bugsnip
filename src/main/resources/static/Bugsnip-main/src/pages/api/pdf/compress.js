export const prerender = false;

import { compressPdf } from '../../../../server-tools/services/compressPdf.service.js';
import { validatePdfFile } from '../../../../server-tools/utils/fileValidation.js';
import { formatErrorResponse } from '../../../../server-tools/utils/errorFormatter.js';

export async function POST({ request }) {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return formatErrorResponse('Content-Type must be multipart/form-data', 400);
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const rawLevel = formData.get('compressionLevel');
    const compressionLevel = ['low', 'medium', 'high'].includes(String(rawLevel).toLowerCase())
      ? String(rawLevel).toLowerCase()
      : 'medium';

    const validation = validatePdfFile(file, { maxSizeMB: 20 });
    if (!validation.valid) {
      return formatErrorResponse(validation.error, 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    const compressedBuffer = await compressPdf(inputBuffer, compressionLevel);

    const originalName = (file.name || 'document').replace(/\.pdf$/i, '');

    return new Response(compressedBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${originalName}-compressed.pdf"`,
        'X-Original-Size': String(inputBuffer.length),
        'X-Compressed-Size': String(compressedBuffer.length),
        'Access-Control-Expose-Headers': 'X-Original-Size, X-Compressed-Size, Content-Disposition',
      },
    });
  } catch (error) {
    return formatErrorResponse(error, error.statusCode || 500);
  }
}
