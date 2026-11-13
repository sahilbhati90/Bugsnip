import { apiFetch, ApiError, getApiBaseUrl } from './api';
import {
  AUTH_HINT_STORAGE_KEY,
  AUTH_STATE_EVENT,
  clearAuthHint,
  clearOAuthPending,
  getOAuthPendingTimestamp,
  hasFreshOAuthPending,
  markOAuthPending,
  readAuthHint,
  sanitizeAuthHint,
  saveAuthHint,
  setDocumentAuthAttribute,
  toAuthHint,
  type AuthDisplayUser,
  type AuthStatus,
} from './authHint';
import { broadcastLogout } from './authSync';

export interface User {
  id?: string | number;
  name: string;
  email: string;
  avatarUrl?: string;
  role?: string;
  [key: string]: any;
}

export interface AuthResponse {
  user?: User;
  message?: string;
  [key: string]: any;
}

export interface AuthSnapshot {
  status: AuthStatus;
  user: AuthDisplayUser | null;
  verifiedUser: User | null;
  verified: boolean;
}

export type AuthListener = (snapshot: AuthSnapshot) => void;

const listeners = new Set<AuthListener>();
const AUTH_INSTANCE_ID = Math.random().toString(36).slice(2);
let inFlightMe: Promise<User | null> | null = null;
let currentSnapshot: AuthSnapshot | null = null;
let globalSyncAttached = false;

function computeInitialSnapshot(): AuthSnapshot {
  if (typeof window === 'undefined') {
    return { status: 'loading', user: null, verifiedUser: null, verified: false };
  }

  const domAuth = document.documentElement?.dataset?.auth;
  const hint = readAuthHint();

  if (domAuth === 'in') {
    return {
      status: 'authenticated',
      user: hint || { name: 'User', initial: 'U' },
      verifiedUser: null,
      verified: false,
    };
  }

  if (hint && domAuth !== 'out') {
    setDocumentAuthAttribute('in');
    return {
      status: 'authenticated',
      user: hint,
      verifiedUser: null,
      verified: false,
    };
  }

  if (domAuth === 'loading' || hasFreshOAuthPending()) {
    return { status: 'loading', user: null, verifiedUser: null, verified: false };
  }

  setDocumentAuthAttribute('out');
  return { status: 'anonymous', user: null, verifiedUser: null, verified: false };
}

function updateSnapshot(next: AuthSnapshot): AuthSnapshot {
  currentSnapshot = next;
  listeners.forEach((listener) => {
    try {
      listener(next);
    } catch {}
  });
  return next;
}

function attachGlobalAuthSync(): void {
  if (typeof window === 'undefined' || globalSyncAttached) return;
  globalSyncAttached = true;

  window.addEventListener(AUTH_STATE_EVENT, (event: Event) => {
    const detail = (event as CustomEvent)?.detail;
    if (detail?.source === AUTH_INSTANCE_ID) return;
    if (detail?.status === 'anonymous') {
      if (!currentSnapshot || currentSnapshot.status !== 'anonymous') {
        updateSnapshot({ status: 'anonymous', user: null, verifiedUser: null, verified: false });
      }
    } else if (detail?.status === 'authenticated' && detail.user) {
      updateSnapshot({
        status: 'authenticated',
        user: detail.user,
        verifiedUser: detail.verifiedUser ?? currentSnapshot?.verifiedUser ?? null,
        verified: Boolean(detail.verifiedUser ?? currentSnapshot?.verified),
      });
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== AUTH_HINT_STORAGE_KEY) return;
    if (!event.newValue) {
      window.__BUGSNIP_AUTH_HINT__ = null;
      setDocumentAuthAttribute('out');
      updateSnapshot({ status: 'anonymous', user: null, verifiedUser: null, verified: false });
      return;
    }

    try {
      const parsed = sanitizeAuthHint(JSON.parse(event.newValue));
      if (parsed) {
        window.__BUGSNIP_AUTH_HINT__ = parsed;
        setDocumentAuthAttribute('in');
        updateSnapshot({
          status: 'authenticated',
          user: parsed,
          verifiedUser: currentSnapshot?.verifiedUser ?? null,
          verified: currentSnapshot?.verified ?? false,
        });
      }
    } catch {}
  });

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      const snapshot = computeInitialSnapshot();
      updateSnapshot(snapshot);
      void resolveAuthState({ force: true });
    }
  });
}

export function getInitialAuthState(): AuthSnapshot {
  attachGlobalAuthSync();
  if (!currentSnapshot) {
    currentSnapshot = computeInitialSnapshot();
  }
  return currentSnapshot;
}

export function setAuthenticatedUser(user: User): AuthSnapshot {
  const hint = saveAuthHint(user);
  const next = updateSnapshot({
    status: 'authenticated',
    user: hint,
    verifiedUser: user,
    verified: true,
  });
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(
        new CustomEvent(AUTH_STATE_EVENT, {
          detail: {
            source: AUTH_INSTANCE_ID,
            status: 'authenticated',
            user: hint,
            verifiedUser: user,
          },
        })
      );
    } catch {}
  }
  return next;
}

export function setAnonymousState(preservePendingAfterMs?: number): AuthSnapshot {
  const pendingTs = getOAuthPendingTimestamp();
  const shouldPreservePending =
    preservePendingAfterMs !== undefined && pendingTs !== null && pendingTs >= preservePendingAfterMs;

  clearAuthHint(true, shouldPreservePending);
  return updateSnapshot({
    status: 'anonymous',
    user: null,
    verifiedUser: null,
    verified: false,
  });
}

export function subscribeAuthState(listener: AuthListener, emitCurrent = true): () => void {
  const initial = getInitialAuthState();
  listeners.add(listener);
  if (emitCurrent) {
    listener(initial);
  }
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Resolve verified authentication state against GET /api/me.
 * Coalesces concurrent in-flight requests and keeps the non-sensitive hint synchronized.
 */
export async function resolveAuthState(options: { force?: boolean } = {}): Promise<User | null> {
  attachGlobalAuthSync();
  if (!currentSnapshot) {
    currentSnapshot = computeInitialSnapshot();
  }

  if (inFlightMe && !options.force) {
    return inFlightMe;
  }

  const requestStartedAt = Date.now();
  const request = (async () => {
    try {
      const data = await apiFetch<User>('/api/me', {
        method: 'GET',
      });
      if (data && typeof data === 'object' && (data.name || data.email || data.id !== undefined)) {
        setAuthenticatedUser(data);
        return data;
      }
      setAnonymousState(requestStartedAt);
      return null;
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        setAnonymousState(requestStartedAt);
        return null;
      }
      setAnonymousState(requestStartedAt);
      return null;
    } finally {
      if (inFlightMe === request) {
        inFlightMe = null;
      }
    }
  })();

  inFlightMe = request;
  return request;
}

/**
 * Log in with email and password via POST /api/auth/login
 * The backend sets an httpOnly JWT cookie upon success.
 */
export async function login(email: string, password: string): Promise<User | AuthResponse> {
  const result = await apiFetch<User | AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  const user = (result && typeof result === 'object' && 'user' in result && result.user
    ? result.user
    : result) as User | undefined;

  if (user && (user.name || user.email)) {
    setAuthenticatedUser(user);
  }

  return result;
}

/**
 * Register a new user via POST /api/auth/signup
 */
export async function signup(
  name: string,
  email: string,
  password: string
): Promise<User | AuthResponse> {
  return await apiFetch<User | AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

/**
 * Terminate the user session via POST /api/auth/logout
 * Clears the httpOnly JWT cookie on the backend and clears the local hint immediately.
 */
export async function logout(): Promise<void> {
  setAnonymousState();
  try {
    await apiFetch('/api/auth/logout', {
      method: 'POST',
    });
  } catch (error) {
    // Even if logout request fails on network, treat as logged out locally
    console.error('Logout error:', error);
  } finally {
    setAnonymousState();
    broadcastLogout();
  }
}

/**
 * Retrieve the currently authenticated user via GET /api/me
 * Returns null if unauthenticated (401/403) or if session is invalid.
 */
export async function getCurrentUser(): Promise<User | null> {
  return resolveAuthState();
}

export { ApiError } from './api';
export { clearOAuthPending, markOAuthPending, readAuthHint, toAuthHint, type AuthDisplayUser, type AuthStatus } from './authHint';

/**
 * Generates absolute OAuth authorization URL for Spring Boot OAuth2 flow
 */
export function getOAuthUrl(provider: 'google' | 'github', redirectUri?: string): string {
  const baseUrl = getApiBaseUrl();
  const url = new URL(`${baseUrl}/oauth2/authorization/${provider}`);
  if (redirectUri) {
    url.searchParams.set('redirect_uri', redirectUri);
  }
  return url.toString();
}

export interface VerificationResponse {
  message: string;
  email?: string;
  verified?: boolean;
}

/**
 * Verify 6-digit email verification code via POST /api/auth/verify-email
 */
export async function verifyEmail(email: string, code: string): Promise<VerificationResponse> {
  return await apiFetch<VerificationResponse>('/api/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim() }),
  });
}

/**
 * Resend 6-digit email verification code via POST /api/auth/resend-code
 */
export async function resendVerificationCode(email: string): Promise<VerificationResponse> {
  return await apiFetch<VerificationResponse>('/api/auth/resend-code', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

export interface VerifyResetCodeResult {
  message?: string;
  resetToken: string;
}

export interface PasswordResetResponse {
  message: string;
}

/**
 * Request a 6-digit password reset code via POST /api/auth/forgot-password
 */
export async function requestPasswordReset(email: string): Promise<PasswordResetResponse> {
  return await apiFetch<PasswordResetResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

/**
 * Verify 6-digit password reset code via POST /api/auth/verify-reset-code
 * Returns single-use resetToken
 */
export async function verifyResetCode(email: string, code: string): Promise<VerifyResetCodeResult> {
  return await apiFetch<VerifyResetCodeResult>('/api/auth/verify-reset-code', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim() }),
  });
}

/**
 * Reset password using single-use resetToken via POST /api/auth/reset-password
 */
export async function resetPassword(
  email: string,
  resetToken: string,
  newPassword: string
): Promise<PasswordResetResponse> {
  return await apiFetch<PasswordResetResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      resetToken: resetToken.trim(),
      newPassword,
    }),
  });
}
