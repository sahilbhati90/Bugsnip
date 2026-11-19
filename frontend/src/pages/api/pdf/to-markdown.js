export const prerender = false;

import { convertPdfToMarkdown } from '../../../../server-tools/services/pdfToMarkdown.service.js';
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

    const validation = validatePdfFile(file, { maxSizeMB: 20 });
    if (!validation.valid) {
      return formatErrorResponse(validation.error, 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const markdown = await convertPdfToMarkdown(buffer);

    return new Response(
      JSON.stringify({ markdown }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return formatErrorResponse(error, error.statusCode || 500);
  }
}
