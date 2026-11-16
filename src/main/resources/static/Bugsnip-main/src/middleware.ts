import { defineMiddleware } from 'astro:middleware';
import { toAuthHint } from './lib/authHint';

// Routes that require an active authenticated user session
const PROTECTED_PREFIXES = ['/dashboard', '/submissions', '/profile', '/settings'];

const STATIC_OR_INTERNAL_PREFIXES = ['/_astro/', '/@', '/node_modules/', '/src/', '/api/'];
const STATIC_EXT_RE = /\.(css|js|mjs|ts|tsx|jsx|map|svg|png|jpe?g|webp|gif|ico|woff2?|ttf|eot|json|xml|txt)$/i;

function isAssetOrApiPath(pathname: string): boolean {
  if (STATIC_OR_INTERNAL_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  return STATIC_EXT_RE.test(pathname);
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  context.locals.authStatus = 'loading';
  context.locals.authUser = null;

  if (isAssetOrApiPath(pathname)) {
    return next();
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const token = context.cookies.get('bugsnip_token')?.value;

  if (isProtected && !token) {
    const redirectTarget = `/login?next=${encodeURIComponent(pathname + context.url.search)}`;
    return context.redirect(redirectTarget);
  }

  if (token) {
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
        signal: AbortSignal.timeout(isProtected ? 3000 : 1000),
      });

      if (res.ok) {
        const user = await res.json();
        if (user && typeof user === 'object') {
          context.locals.authStatus = 'authenticated';
          context.locals.authUser = toAuthHint(user);
        } else {
          context.locals.authStatus = 'anonymous';
        }
      } else if (res.status === 401 || res.status === 403) {
        // Token is invalid, expired, or invalidated server-side upon logout
        context.cookies.delete('bugsnip_token', { path: '/' });
        context.locals.authStatus = 'anonymous';
        context.locals.authUser = null;

        if (isProtected) {
          const redirectTarget = `/login?next=${encodeURIComponent(pathname + context.url.search)}`;
          return context.redirect(redirectTarget);
        }
      } else if (isProtected) {
        const redirectTarget = `/login?next=${encodeURIComponent(pathname + context.url.search)}`;
        return context.redirect(redirectTarget);
      }
    } catch {
      if (isProtected) {
        // Backend unreachable on protected routes: fail-safe by redirecting to login
        const redirectTarget = `/login?next=${encodeURIComponent(pathname + context.url.search)}`;
        return context.redirect(redirectTarget);
      }
      // On public routes, fall back to client head hint + client verification
      context.locals.authStatus = 'loading';
      context.locals.authUser = null;
    }
  }

  // Continue to page rendering
  const response = await next();

  // Enforce Cache-Control: no-store on protected routes, auth pages, and authenticated SSR responses
  if (
    isProtected ||
    context.locals.authStatus === 'authenticated' ||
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
