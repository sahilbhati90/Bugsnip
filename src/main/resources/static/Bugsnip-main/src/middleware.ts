import { defineMiddleware } from 'astro:middleware';

// Routes that require an active authenticated user session
const PROTECTED_PREFIXES = ['/submissions', '/profile', '/settings'];

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected) {
    const token = context.cookies.get('bugsnip_token')?.value;

    if (!token) {
      const redirectTarget = `/login?next=${encodeURIComponent(pathname + context.url.search)}`;
      return context.redirect(redirectTarget);
    }

    // Verify token validity against backend /api/me
    const apiUrl =
      import.meta.env.PUBLIC_API_URL ||
      import.meta.env.PUBLIC_API_BASE_URL ||
      'http://localhost:8080';

    try {
      const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/me`, {
        method: 'GET',
        headers: {
          Cookie: `bugsnip_token=${token}`,
          Accept: 'application/json',
        },
      });

      if (!res.ok) {
        // Token is invalid, expired, or invalidated server-side upon logout
        context.cookies.delete('bugsnip_token', { path: '/' });
        const redirectTarget = `/login?next=${encodeURIComponent(pathname + context.url.search)}`;
        return context.redirect(redirectTarget);
      }
    } catch {
      // Backend unreachable: fail-safe by redirecting to login
      const redirectTarget = `/login?next=${encodeURIComponent(pathname + context.url.search)}`;
      return context.redirect(redirectTarget);
    }
  }

  // Continue to page rendering
  const response = await next();

  // Enforce Cache-Control: no-store on protected routes and auth pages to eliminate bfcache leakage
  if (
    isProtected ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/verify-email' ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/forgot-password')
  ) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
  }

  return response;
});
