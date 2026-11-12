import { clearAuthHint } from './authHint';

export class ApiError extends Error {
  status: number;
  data?: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export function getApiBaseUrl(): string {
  const url = import.meta.env.PUBLIC_API_URL || import.meta.env.PUBLIC_API_BASE_URL || 'http://localhost:8080';
  return url.replace(/\/+$/, '');
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const fullUrl = `${baseUrl}${cleanPath}`;

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  const fetchOptions: RequestInit = {
    ...options,
    headers,
    credentials: 'include',
  };

  let response: Response;
  try {
    response = await fetch(fullUrl, fetchOptions);
  } catch (networkError: any) {
    throw new ApiError(
      0,
      'Unable to connect to the server. Please check your internet connection or try again later.',
      networkError
    );
  }

  if (!response.ok) {
    let errorData: any = null;
    let errorMessage = response.statusText || `Request failed with status ${response.status}`;

    try {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        errorData = await response.json();
        if (typeof errorData === 'string') {
          errorMessage = errorData;
        } else if (errorData && typeof errorData === 'object') {
          errorMessage = errorData.message || errorData.error || errorMessage;
        }
      } else {
        const text = await response.text();
        if (text && text.trim().length > 0) {
          errorMessage = text;
        }
      }
    } catch {
      // Fallback to initial errorMessage
    }

    if (response.status === 401 && typeof window !== 'undefined') {
      clearAuthHint(true, true);
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      // Ignore /api/me and /api/auth/login to allow normal login flow and check routines
      if (!cleanPath.startsWith('/api/me') && !cleanPath.startsWith('/api/auth/login')) {
        const currentPath = window.location.pathname;
        const isAuthPage = currentPath === '/login' || currentPath === '/signup' || currentPath === '/verify-email';
        if (!isAuthPage) {
          window.location.replace(`/login?next=${encodeURIComponent(currentPath + window.location.search)}`);
        }
      }
    }

    throw new ApiError(response.status, errorMessage, errorData);
  }

  if (response.status === 204) {
    return {} as T;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }

  return (await response.text()) as unknown as T;
}
