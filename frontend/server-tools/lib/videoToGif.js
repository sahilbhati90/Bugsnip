/**
 * Client-side helper function to fetch video duration from SSR API.
 * @param {File} file 
 * @returns {Promise<number>} Duration in seconds
 */
export async function getVideoDuration(file) {
  if (!file) {
    throw new Error('Please select a video file.');
  }

  const formData = new FormData();
  formData.append('file', file);

  let response;
  try {
    response = await fetch('/api/video/duration', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error('[getVideoDuration Network Error]:', networkError);
    throw new Error(`Network connection error (${networkError?.message || 'Failed to fetch'}). Please check if the dev server is running.`);
  }

  if (!response.ok) {
    let errorMsg = `Failed to get video duration (${response.status}).`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON response
    }
    console.error(`[getVideoDuration Error ${response.status}]:`, errorMsg);
    throw new Error(errorMsg);
  }

  const data = await response.json();
  if (typeof data.duration !== 'number') {
    throw new Error('Invalid response received from video duration endpoint.');
  }

  return data.duration;
}

/**
 * Client-side helper function to convert video clip to animated GIF via the SSR API.
 * @param {File} file Video file
 * @param {number} startTime Start time in seconds
 * @param {number} endTime End time in seconds
 * @param {number} [fps=12] Frame rate
 * @param {number} [width=480] Max width in px
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
export async function convertToGif(file, startTime, endTime, fps = 12, width = 480) {
  if (!file) {
    throw new Error('Please select a video file to convert.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('startTime', startTime.toString());
  formData.append('endTime', endTime.toString());
  formData.append('fps', fps.toString());
  formData.append('width', width.toString());

  let response;
  try {
    response = await fetch('/api/video/to-gif', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error('[convertToGif Network Error]:', networkError);
    throw new Error(`Network connection error (${networkError?.message || 'Failed to fetch'}). Please check if the dev server is running.`);
  }

  if (!response.ok) {
    let errorMsg = `Video to GIF conversion failed with status ${response.status}.`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON error response
    }
    console.error(`[convertToGif Error Response ${response.status}]:`, errorMsg);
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
    filename = `${baseName}.gif`;
  }

  return { blob, filename };
}
