/**
 * Client-side helper function to convert an SVG file to PNG via the SSR API.
 * @param {File} file SVG file
 * @param {number} [width] Optional target width in px
 * @param {number} [height] Optional target height in px
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
export async function svgToPng(file, width, height) {
  if (!file) {
    throw new Error('Please select an SVG file to convert.');
  }

  const formData = new FormData();
  formData.append('file', file);
  if (width && !isNaN(width)) formData.append('width', width.toString());
  if (height && !isNaN(height)) formData.append('height', height.toString());

  let response;
  try {
    response = await fetch('/api/image/svg-to-png', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error('[svgToPng Network Error]:', networkError);
    throw new Error(`Network connection error (${networkError?.message || 'Failed to fetch'}). Please check if the dev server is running.`);
  }

  if (!response.ok) {
    let errorMsg = `SVG to PNG conversion failed with status ${response.status}.`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON error response
    }
    console.error(`[svgToPng Error ${response.status}]:`, errorMsg);
    throw new Error(errorMsg);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  let filename = '';

  const match = disposition.match(/filename="?([^";]+)"?/);
  if (match && match[1]) {
    filename = match[1];
  } else {
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    filename = `${baseName}.png`;
  }

  return { blob, filename };
}

/**
 * Client-side helper function to trace a PNG image into an SVG vector via the SSR API.
 * @param {File} file PNG file
 * @param {number} [threshold] Optional luminance threshold (0 - 255)
 * @param {string} [color] Optional fill color (e.g. "#000000")
 * @returns {Promise<{ blob: Blob, svgText: string, filename: string }>}
 */
export async function pngToSvg(file, threshold, color) {
  if (!file) {
    throw new Error('Please select a PNG image to trace.');
  }

  const formData = new FormData();
  formData.append('file', file);
  if (typeof threshold === 'number' && !isNaN(threshold)) {
    formData.append('threshold', threshold.toString());
  }
  if (color && typeof color === 'string' && color.trim()) {
    formData.append('color', color.trim());
  }

  let response;
  try {
    response = await fetch('/api/image/png-to-svg', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error('[pngToSvg Network Error]:', networkError);
    throw new Error(`Network connection error (${networkError?.message || 'Failed to fetch'}). Please check if the dev server is running.`);
  }

  if (!response.ok) {
    let errorMsg = `PNG to SVG conversion failed with status ${response.status}.`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON error response
    }
    console.error(`[pngToSvg Error ${response.status}]:`, errorMsg);
    throw new Error(errorMsg);
  }

  const svgText = await response.text();
  const blob = new Blob([svgText], { type: 'image/svg+xml' });
  const disposition = response.headers.get('Content-Disposition') || '';
  let filename = '';

  const match = disposition.match(/filename="?([^";]+)"?/);
  if (match && match[1]) {
    filename = match[1];
  } else {
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    filename = `${baseName}.svg`;
  }

  return { blob, svgText, filename };
}
