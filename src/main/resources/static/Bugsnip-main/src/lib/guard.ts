import { getCurrentUser, type User } from './auth';

/**
 * Validates that a string is a safe relative path to prevent open-redirect vulnerabilities.
 * Ensures the target starts with a single '/' and does not contain protocol specifiers or '//'.
 */
export function sanitizeNextUrl(nextParam: string | null | undefined, fallback = '/dashboard'): string {
  if (!nextParam) return fallback;

  try {
    const decoded = decodeURIComponent(nextParam).trim();

    // Must start with '/' and not '//' or '/\'
    if (/^\/[^\/\\]/.test(decoded) || decoded === '/') {
      // Disallow javascript: or data: or any scheme
      if (!decoded.includes(':')) {
        return decoded;
      }
    }
  } catch {
    // Malformed URI encoding
  }

  return fallback;
}

/**
 * Client-side guard for protected pages.
 * Calls getCurrentUser() and redirects to /login?next=... if unauthenticated.
 */
export async function requireAuth(): Promise<User | null> {
  if (typeof window === 'undefined') return null;

  try {
    const user = await getCurrentUser();
    if (!user) {
      const currentPath = window.location.pathname + window.location.search;
      window.location.replace(`/login?next=${encodeURIComponent(currentPath)}`);
      return null;
    }
    return user;
  } catch {
    const currentPath = window.location.pathname + window.location.search;
    window.location.replace(`/login?next=${encodeURIComponent(currentPath)}`);
    return null;
  }
}

/**
 * Client-side guard for guest-only pages (/login, /signup).
 * If the user is already authenticated, redirects them away to ?next or /problems.
 */
export async function redirectIfAuthenticated(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const user = await getCurrentUser();
    if (user) {
      const params = new URLSearchParams(window.location.search);
      const target = sanitizeNextUrl(params.get('next'), '/dashboard');
      window.location.replace(target);
    }
  } catch {
    // Fail quietly and let user interact with form if network issue occurs
  }
}
