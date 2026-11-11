/**
 * Client-side helper function to get the duration of an audio file via the SSR API.
 * @param {File} file 
 * @returns {Promise<number>} Duration in seconds
 */
export async function getAudioDuration(file) {
  if (!file) {
    throw new Error('Please select an audio file.');
  }

  const formData = new FormData();
  formData.append('file', file);

  let response;
  try {
    response = await fetch('/api/audio/duration', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error('[getAudioDuration Network Error]:', networkError);
    throw new Error(`Network connection error (${networkError?.message || 'Failed to fetch'}). Please check if the dev server is running.`);
  }

  if (!response.ok) {
    let errorMsg = `Failed to get audio duration (${response.status}).`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON response
    }
    console.error(`[getAudioDuration Error ${response.status}]:`, errorMsg);
    throw new Error(errorMsg);
  }

  const data = await response.json();
  if (typeof data.duration !== 'number') {
    throw new Error('Invalid response received from audio duration endpoint.');
  }

  return data.duration;
}

/**
 * Client-side helper function to trim an audio file via the SSR API.
 * @param {File} file 
 * @param {number} startTime Start time in seconds
 * @param {number} endTime End time in seconds
 * @param {'mp3'|'wav'|'aac'} [format='mp3'] Output audio format
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
export async function trimAudio(file, startTime, endTime, format = 'mp3') {
  if (!file) {
    throw new Error('Please select an audio file to trim.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('startTime', startTime.toString());
  formData.append('endTime', endTime.toString());
  formData.append('format', format);

  let response;
  try {
    response = await fetch('/api/audio/trim', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error('[trimAudio Network Error]:', networkError);
    throw new Error(`Network connection error (${networkError?.message || 'Failed to fetch'}). Please check if the dev server is running.`);
  }

  if (!response.ok) {
    let errorMsg = `Audio trimming failed with status ${response.status}.`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON error response
    }
    console.error(`[trimAudio Error Response ${response.status}]:`, errorMsg);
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
    filename = `${baseName}-trimmed.${format}`;
  }

  return { blob, filename };
}
