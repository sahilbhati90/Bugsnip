export const AUTH_HINT_STORAGE_KEY = 'bugsnip_auth_hint';
export const OAUTH_PENDING_STORAGE_KEY = 'bugsnip_oauth_pending';
export const OAUTH_PENDING_TTL_MS = 5 * 60 * 1000;
export const AUTH_STATE_EVENT = 'bugsnip:auth-state-change';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthDisplayUser {
  name: string;
  initial: string;
}

declare global {
  interface Window {
    __BUGSNIP_AUTH_HINT__?: AuthDisplayUser | null;
  }
}

/**
 * Derive a safe non-PII display label from a user-like object.
 * Never returns a raw email address containing '@'.
 */
export function deriveDisplayName(user: { name?: unknown; email?: unknown } | null | undefined): string {
  if (user && typeof user.name === 'string') {
    const trimmed = user.name.trim();
    if (trimmed) {
      if (trimmed.includes('@')) {
        const prefix = trimmed.split('@')[0].trim();
        if (prefix) return prefix;
      } else {
        return trimmed;
      }
    }
  }

  if (user && typeof user.email === 'string') {
    const emailPrefix = user.email.split('@')[0]?.trim();
    if (emailPrefix) return emailPrefix;
  }

  return 'User';
}

export function sanitizeAuthHint(raw: unknown): AuthDisplayUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as { name?: unknown; initial?: unknown };
  if (typeof candidate.name !== 'string' || !candidate.name.trim()) return null;

  const cleanName = deriveDisplayName({ name: candidate.name });
  if (!cleanName || cleanName.includes('@')) return null;

  const rawInitial =
    typeof candidate.initial === 'string' && candidate.initial.trim().length > 0
      ? candidate.initial.trim().charAt(0).toUpperCase()
      : cleanName.charAt(0).toUpperCase();

  return {
    name: cleanName,
    initial: rawInitial || 'U',
  };
}

export function toAuthHint(user: { name?: unknown; email?: unknown }): AuthDisplayUser {
  const name = deriveDisplayName(user);
  return {
    name,
    initial: (name.charAt(0) || 'U').toUpperCase(),
  };
}

export function readAuthHint(): AuthDisplayUser | null {
  if (typeof window === 'undefined') return null;

  if (window.__BUGSNIP_AUTH_HINT__) {
    const memHint = sanitizeAuthHint(window.__BUGSNIP_AUTH_HINT__);
    if (memHint) return memHint;
  }

  try {
    const stored = window.localStorage.getItem(AUTH_HINT_STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    const valid = sanitizeAuthHint(parsed);
    if (!valid) {
      try {
        window.localStorage.removeItem(AUTH_HINT_STORAGE_KEY);
      } catch {}
      return null;
    }
    window.__BUGSNIP_AUTH_HINT__ = valid;
    return valid;
  } catch {
    return null;
  }
}

export function setDocumentAuthAttribute(attr: 'loading' | 'in' | 'out'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.auth = attr;
}

export function saveAuthHint(user: { name?: unknown; email?: unknown }): AuthDisplayUser {
  const hint = toAuthHint(user);

  if (typeof window !== 'undefined') {
    window.__BUGSNIP_AUTH_HINT__ = hint;
    try {
      window.localStorage.setItem(AUTH_HINT_STORAGE_KEY, JSON.stringify(hint));
    } catch {}
    clearOAuthPending();
    setDocumentAuthAttribute('in');
  }

  return hint;
}

export function clearAuthHint(markAnonymous = true, preservePending = false): void {
  if (typeof window !== 'undefined') {
    window.__BUGSNIP_AUTH_HINT__ = null;
    try {
      window.localStorage.removeItem(AUTH_HINT_STORAGE_KEY);
    } catch {}
    if (!preservePending) {
      clearOAuthPending();
    }
    if (markAnonymous) {
      setDocumentAuthAttribute('out');
    }
    try {
      window.dispatchEvent(new CustomEvent(AUTH_STATE_EVENT, { detail: { status: 'anonymous' } }));
    } catch {}
  }
}

export function getOAuthPendingTimestamp(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(OAUTH_PENDING_STORAGE_KEY);
    if (!raw) return null;
    const ts = Number(raw);
    return Number.isFinite(ts) && ts > 0 ? ts : null;
  } catch {
    return null;
  }
}

export function markOAuthPending(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(OAUTH_PENDING_STORAGE_KEY, String(Date.now()));
  } catch {}
}

export function hasFreshOAuthPending(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(OAUTH_PENDING_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || Date.now() - ts > OAUTH_PENDING_TTL_MS) {
      window.sessionStorage.removeItem(OAUTH_PENDING_STORAGE_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function clearOAuthPending(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(OAUTH_PENDING_STORAGE_KEY);
  } catch {}
}

