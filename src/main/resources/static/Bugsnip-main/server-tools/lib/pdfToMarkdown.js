/**
 * Client-side helper function to upload a PDF file to the SSR API endpoint.
 * @param {File} file 
 * @returns {Promise<string>} Generated markdown string
 */
export async function convertPdfToMarkdownClient(file) {
  if (!file) {
    throw new Error('Please select a valid PDF file to convert.');
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/pdf/to-markdown', {
    method: 'POST',
    body: formData,
  });

  let data;
  try {
    data = await response.json();
  } catch (err) {
    throw new Error('Server returned an unparseable response.');
  }

  if (!response.ok) {
    throw new Error(data?.error || `Conversion failed with status ${response.status}.`);
  }

  if (typeof data.markdown !== 'string') {
    throw new Error('Invalid response format received from server.');
  }

  return data.markdown;
}
