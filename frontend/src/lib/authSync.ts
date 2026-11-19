import { getCurrentUser } from './auth';
import { clearAuthHint } from './authHint';

const BROADCAST_CHANNEL_NAME = 'bugsnip_auth_channel';
const STORAGE_SYNC_KEY = 'bugsnip_logout_sync';

let authChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    authChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  } catch {
    authChannel = null;
  }
}

/**
 * Broadcasts a logout event across all open browser tabs
 */
export function broadcastLogout(): void {
  if (typeof window === 'undefined') return;

  // 1. BroadcastChannel
  try {
    authChannel?.postMessage({ type: 'LOGOUT', timestamp: Date.now() });
  } catch {}

  // 2. Storage event fallback for older browsers or cross-origin tabs
  try {
    localStorage.setItem(STORAGE_SYNC_KEY, String(Date.now()));
  } catch {}
}

/**
 * Listens for logout events triggered from other tabs
 */
export function setupMultiTabLogoutListener(): void {
  if (typeof window === 'undefined') return;

  const handleRemoteLogout = () => {
    clearAuthHint();
    const pathname = window.location.pathname;
    const isAuthPage =
      pathname === '/login' ||
      pathname === '/signup' ||
      pathname === '/verify-email' ||
      pathname.startsWith('/reset-password') ||
      pathname.startsWith('/forgot-password');

    if (!isAuthPage) {
      window.location.replace('/login');
    }
  };

  // BroadcastChannel listener
  if (authChannel) {
    authChannel.onmessage = (event) => {
      if (event.data?.type === 'LOGOUT') {
        handleRemoteLogout();
      }
    };
  }

  // Storage event listener
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_SYNC_KEY && event.newValue) {
      handleRemoteLogout();
    }
  });
}

/**
 * Back/Forward Cache (bfcache) protection:
 * Listens for pageshow with event.persisted and verifies active session.
 */
export function setupBfcacheProtection(isProtectedPage = false): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('pageshow', async (event) => {
    if (event.persisted) {
      // Page was restored from memory/bfcache
      const user = await getCurrentUser();
      if (!user && isProtectedPage) {
        window.location.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      }
    }
  });
}
