/**
 * Client-side helper function to upload a document to the SSR Office conversion API.
 * @param {File} file 
 * @param {'pdf-to-word'|'word-to-pdf'} direction 
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
export async function convertOfficeClient(file, direction) {
  if (!file) {
    throw new Error('Please select a document to convert.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('direction', direction);

  let response;
  try {
    response = await fetch('/api/office/convert', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error('[convertOfficeClient Network Error]:', networkError);
    throw new Error(`Network connection error (${networkError?.message || 'Failed to fetch'}). Please check if the dev server is running.`);
  }

  if (!response.ok) {
    let errorMsg = `Document conversion failed with status ${response.status}.`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON error response
    }
    console.error(`[convertOfficeClient Error Response ${response.status}]:`, errorMsg);
    throw new Error(errorMsg);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  let filename = '';

  const match = disposition.match(/filename="?([^";]+)"?/);
  if (match && match[1]) {
    filename = match[1];
  } else {
    const ext = direction === 'pdf-to-word' ? 'docx' : 'pdf';
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    filename = `${baseName}-converted.${ext}`;
  }

  return { blob, filename };
}
