/**
 * Formats errors into a standardized JSON response format for API endpoints.
 * @param {Error|string} error 
 * @param {number} [defaultStatus=500] 
 * @returns {Response}
 */
export function formatErrorResponse(error, defaultStatus = 500) {
  const statusCode = error?.statusCode || defaultStatus;
  const errorCode = error?.code || 'INTERNAL_SERVER_ERROR';
  const message = typeof error === 'string' ? error : error?.message || 'An unexpected server error occurred.';

  return new Response(
    JSON.stringify({
      error: message,
      code: errorCode,
      status: statusCode,
    }),
    {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );
}
