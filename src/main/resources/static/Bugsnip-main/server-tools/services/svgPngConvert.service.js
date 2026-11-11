import sharp from 'sharp';
import potrace from 'potrace';

export class SvgPngConversionError extends Error {
  constructor(message, code = 'SVG_PNG_CONVERSION_ERROR', statusCode = 500) {
    super(message);
    this.name = 'SvgPngConversionError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Converts vector SVG Buffer to raster PNG Buffer using Sharp with optional dimensions.
 * @param {Buffer} inputBuffer 
 * @param {number} [width] Optional output width in px
 * @param {number} [height] Optional output height in px
 * @returns {Promise<Buffer>} Converted PNG Buffer
 */
export async function convertSvgToPng(inputBuffer, width, height) {
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new SvgPngConversionError('Input SVG file is empty or invalid.', 'EMPTY_FILE', 400);
  }

  try {
    // 300 DPI density ensures crisp high-resolution rendering
    let pipeline = sharp(inputBuffer, { density: 300 });

    const w = parseInt(width, 10);
    const h = parseInt(height, 10);

    const hasWidth = !isNaN(w) && w > 0;
    const hasHeight = !isNaN(h) && h > 0;

    if (hasWidth || hasHeight) {
      // Clamp dimensions to sane limits (16px to 4096px)
      const targetW = hasWidth ? Math.max(16, Math.min(4096, w)) : null;
      const targetH = hasHeight ? Math.max(16, Math.min(4096, h)) : null;

      pipeline = pipeline.resize(targetW, targetH, {
        fit: 'inside',
        withoutEnlargement: false,
      });
    }

    const pngBuffer = await pipeline.png().toBuffer();

    if (!pngBuffer || pngBuffer.length === 0) {
      throw new SvgPngConversionError('Sharp produced an empty PNG buffer.', 'EMPTY_OUTPUT', 500);
    }

    return pngBuffer;
  } catch (err) {
    if (err instanceof SvgPngConversionError) {
      throw err;
    }
    console.error('[svgPngConvert.service ERROR] SVG to PNG failed:', err);
    throw new SvgPngConversionError(
      `Failed to render SVG to PNG: ${err.message || 'Invalid or malformed SVG document.'}`,
      'INVALID_SVG',
      400
    );
  }
}

/**
 * Traces a raster PNG Buffer into vector SVG markup using Potrace.
 * @param {Buffer} inputBuffer 
 * @param {Object} [options]
 * @param {number} [options.threshold] B/W luminance threshold (0 - 255)
 * @param {string} [options.color] Fill color (e.g. "#000000", "#FF5722")
 * @returns {Promise<string>} Generated SVG XML markup
 */
export async function convertPngToSvg(inputBuffer, options = {}) {
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new SvgPngConversionError('Input PNG file is empty or invalid.', 'EMPTY_FILE', 400);
  }

  // Pre-validate and normalize raster image with sharp to prevent Jimp crash
  let normalizedBuffer;
  try {
    const meta = await sharp(inputBuffer).metadata();
    if (!meta || !meta.width || !meta.height) {
      throw new Error('Invalid image dimensions');
    }
    // Convert to standardized PNG buffer with alpha channel
    normalizedBuffer = await sharp(inputBuffer).ensureAlpha().png().toBuffer();
  } catch (metaErr) {
    throw new SvgPngConversionError('Invalid or corrupted PNG image file.', 'INVALID_PNG', 400);
  }

  const potraceParams = {};

  const rawThreshold = parseInt(options.threshold, 10);
  if (!isNaN(rawThreshold)) {
    potraceParams.threshold = Math.max(0, Math.min(255, rawThreshold));
  }

  if (options.color && typeof options.color === 'string' && options.color.trim()) {
    potraceParams.color = options.color.trim();
  }

  return new Promise((resolve, reject) => {
    try {
      potrace.trace(normalizedBuffer, potraceParams, (err, svg) => {
        if (err) {
          console.error('[svgPngConvert.service ERROR] potrace.trace failed:', err);
          return reject(
            new SvgPngConversionError(
              `Failed to trace PNG to SVG: ${err.message || 'Vector tracing failed.'}`,
              'TRACE_FAILED',
              500
            )
          );
        }

        if (!svg || typeof svg !== 'string' || svg.trim().length === 0) {
          return reject(
            new SvgPngConversionError('Potrace produced empty SVG output.', 'EMPTY_OUTPUT', 500)
          );
        }

        resolve(svg);
      });
    } catch (traceErr) {
      reject(
        new SvgPngConversionError(
          `Vector tracing error: ${traceErr.message || 'Unknown tracing error'}`,
          'TRACE_FAILED',
          500
        )
      );
    }
  });
}
